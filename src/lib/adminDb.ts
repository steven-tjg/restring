import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { get } from 'svelte/store';
import { isAdmin } from './admin';
import { user } from './auth';
import { buildPublicProfile, toPublicProfilePayload } from './community';
import { say } from './db';
import { db } from './firebase';
import { normalizeRatingSystem, normalizeSkillRating } from './profileOptions';
import { toDateStr } from './restring';
import type { CutReason, Profile, Racquet, StringJob } from './types';

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  unit: 'kg' | 'lb';
  shareSetup: boolean;
  playStyle: string;
  ratingSystem: 'ntrp' | 'utr' | null;
  skillRating: string;
  createdAt: number;
}

export interface TargetUserData {
  profile: Profile | null;
  racquets: Racquet[];
  stringJobs: StringJob[];
  ready: boolean;
}

function assertAdmin(): void {
  if (!isAdmin(get(user)?.uid)) {
    throw new Error('admin-only');
  }
}

function fail(e: unknown): void {
  console.error('Admin write:', e);
  const code = (e as { code?: string })?.code;
  say(
    code === 'permission-denied'
      ? 'Admin action blocked: publish updated firestore.rules in the Firebase console.'
      : `Could not save${code ? ` (${code})` : ''}. Check your connection.`,
  );
}

function parseProfile(d: Partial<Profile> | undefined): Profile {
  const rawSystem = normalizeRatingSystem(d?.ratingSystem);
  const skillRating = normalizeSkillRating(rawSystem, d?.skillRating);
  return {
    name: d?.name ?? '',
    email: d?.email ?? '',
    unit: d?.unit ?? 'lb',
    theme: d?.theme,
    customLimits: d?.customLimits,
    shareSetup: Boolean(d?.shareSetup),
    playStyle: d?.playStyle ?? '',
    ratingSystem: skillRating ? rawSystem : null,
    skillRating,
    createdAt: d?.createdAt ?? 0,
  };
}

function syncPublicProfile(
  targetUid: string,
  profile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): void {
  if (!profile.shareSetup) return;
  const built = buildPublicProfile(targetUid, profile, racquets, stringJobs);
  setDoc(doc(db, 'publicProfiles', targetUid), toPublicProfilePayload(built)).catch(fail);
}

export function subscribeAllUsers(
  onData: (users: AdminUserSummary[]) => void,
  onError: (message: string) => void,
): () => void {
  assertAdmin();
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const list: AdminUserSummary[] = snap.docs
        .map((d) => {
          const p = parseProfile(d.data() as Partial<Profile>);
          return {
            id: d.id,
            name: p.name || 'Unnamed player',
            email: p.email,
            unit: p.unit,
            shareSetup: Boolean(p.shareSetup),
            playStyle: p.playStyle ?? '',
            ratingSystem: p.ratingSystem ?? null,
            skillRating: p.skillRating ?? '',
            createdAt: p.createdAt,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email));
      onData(list);
    },
    (e: unknown) => {
      const code = (e as { code?: string })?.code ?? 'unknown';
      console.error('Admin users list:', e);
      onError(
        code === 'permission-denied'
          ? 'Admin access denied. Publish the updated firestore.rules in the Firebase console.'
          : `Cannot load users (${code}). Check your connection.`,
      );
    },
  );
}

export function subscribeTargetUser(
  targetUid: string,
  onData: (data: TargetUserData) => void,
  onError: (message: string) => void,
): () => void {
  assertAdmin();
  let currentProfile: Profile | null = null;
  let currentRacquets: Racquet[] = [];
  let currentJobs: StringJob[] = [];
  const pending = new Set(['profile', 'racquets', 'stringJobs']);

  const emit = () => {
    onData({
      profile: currentProfile,
      racquets: currentRacquets,
      stringJobs: currentJobs,
      ready: pending.size === 0,
    });
  };

  const handleErr = (scope: string) => (e: unknown) => {
    const code = (e as { code?: string })?.code ?? 'unknown';
    console.error(`Admin target ${scope}:`, e);
    onError(
      code === 'permission-denied'
        ? 'Admin access denied. Publish the updated firestore.rules in the Firebase console.'
        : `Cannot load user data (${code}). Check your connection.`,
    );
    pending.delete(scope);
    emit();
  };

  const u1 = onSnapshot(
    doc(db, 'users', targetUid),
    (snap) => {
      currentProfile = snap.exists() ? parseProfile(snap.data() as Partial<Profile>) : null;
      pending.delete('profile');
      emit();
    },
    handleErr('profile'),
  );

  const u2 = onSnapshot(
    collection(db, 'users', targetUid, 'racquets'),
    (snap) => {
      currentRacquets = snap.docs
        .map((d) => ({ ...(d.data() as object), id: d.id }) as Racquet)
        .sort((a, b) => a.createdAt - b.createdAt);
      pending.delete('racquets');
      emit();
    },
    handleErr('racquets'),
  );

  const u3 = onSnapshot(
    collection(db, 'users', targetUid, 'stringJobs'),
    (snap) => {
      currentJobs = snap.docs
        .map((d) => ({ ...(d.data() as object), id: d.id }) as StringJob)
        .sort((a, b) => b.strungAt.localeCompare(a.strungAt) || b.createdAt - a.createdAt);
      pending.delete('stringJobs');
      emit();
    },
    handleErr('stringJobs'),
  );

  return () => {
    u1();
    u2();
    u3();
  };
}

export function adminSaveProfile(
  targetUid: string,
  patch: Partial<Profile>,
  currentProfile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): void {
  assertAdmin();
  const data: DocumentData = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) data[k] = v;
  }
  const merged: Profile = { ...currentProfile, ...patch };
  setDoc(doc(db, 'users', targetUid), data, { merge: true }).catch(fail);

  if ('shareSetup' in patch) {
    if (merged.shareSetup) {
      syncPublicProfile(targetUid, merged, racquets, stringJobs);
    } else {
      deleteDoc(doc(db, 'publicProfiles', targetUid)).catch(fail);
    }
  } else if (
    merged.shareSetup &&
    ('name' in patch || 'playStyle' in patch || 'ratingSystem' in patch || 'skillRating' in patch)
  ) {
    syncPublicProfile(targetUid, merged, racquets, stringJobs);
  }
}

export function adminAddRacquet(
  targetUid: string,
  data: Pick<Racquet, 'name' | 'brand' | 'model'>,
  profile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): string {
  assertAdmin();
  const ref = doc(collection(db, 'users', targetUid, 'racquets'));
  const newRacquet: Racquet = { ...data, id: ref.id, activeStringJobId: null, createdAt: Date.now() };
  setDoc(ref, { ...data, activeStringJobId: null, createdAt: newRacquet.createdAt }).catch(fail);
  syncPublicProfile(targetUid, profile, [...racquets, newRacquet], stringJobs);
  return ref.id;
}

export function adminUpdateRacquet(
  targetUid: string,
  racquetId: string,
  data: Pick<Racquet, 'name' | 'brand' | 'model'>,
  profile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): void {
  assertAdmin();
  updateDoc(doc(db, 'users', targetUid, 'racquets', racquetId), data).catch(fail);
  const nextRacquets = racquets.map((r) => (r.id === racquetId ? { ...r, ...data } : r));
  syncPublicProfile(targetUid, profile, nextRacquets, stringJobs);
}

export function adminDeleteRacquet(
  targetUid: string,
  racquetId: string,
  profile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): void {
  assertAdmin();
  const nextRacquets = racquets.filter((r) => r.id !== racquetId);
  const nextJobs = stringJobs.filter((j) => j.racquetId !== racquetId);
  const refs = [doc(db, 'users', targetUid, 'racquets', racquetId)];
  for (const j of stringJobs) {
    if (j.racquetId === racquetId) refs.push(doc(db, 'users', targetUid, 'stringJobs', j.id));
  }

  const batch = writeBatch(db);
  for (const ref of refs) batch.delete(ref);
  batch.commit().catch(fail);
  syncPublicProfile(targetUid, profile, nextRacquets, nextJobs);

  // Best-effort cleanup of playtime sessions for this racquet.
  getDocs(query(collection(db, 'users', targetUid, 'sessions'), where('racquetId', '==', racquetId)))
    .then((snap) => {
      if (snap.empty) return;
      const b = writeBatch(db);
      for (const d of snap.docs) b.delete(d.ref);
      return b.commit();
    })
    .catch(fail);
}

export type AdminNewStringJob = Omit<StringJob, 'id' | 'playedMinutes' | 'status' | 'endedAt' | 'createdAt'>;

export function adminAddStringJob(
  targetUid: string,
  data: AdminNewStringJob,
  profile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): string {
  assertAdmin();
  const batch = writeBatch(db);
  const ref = doc(collection(db, 'users', targetUid, 'stringJobs'));
  const today = toDateStr(new Date());
  const createdAt = Date.now();

  const updatedJobs = stringJobs.map((j) => {
    if (j.racquetId === data.racquetId && j.status === 'active') {
      batch.update(doc(db, 'users', targetUid, 'stringJobs', j.id), {
        status: 'cut',
        endedAt: today,
        endReason: 'change',
      });
      return { ...j, status: 'cut' as const, endedAt: today, endReason: 'change' as const };
    }
    return j;
  });

  const newJob: StringJob = {
    ...data,
    id: ref.id,
    playedMinutes: 0,
    status: 'active',
    endedAt: null,
    createdAt,
  };
  batch.set(ref, {
    ...data,
    playedMinutes: 0,
    status: 'active',
    endedAt: null,
    createdAt,
  });
  batch.update(doc(db, 'users', targetUid, 'racquets', data.racquetId), {
    activeStringJobId: ref.id,
  });
  batch.commit().catch(fail);

  const nextRacquets = racquets.map((r) =>
    r.id === data.racquetId ? { ...r, activeStringJobId: ref.id } : r,
  );
  syncPublicProfile(targetUid, profile, nextRacquets, [newJob, ...updatedJobs]);
  return ref.id;
}

export type AdminStringJobEdit = Pick<
  StringJob,
  | 'setup'
  | 'mainsType'
  | 'crossesType'
  | 'mainsBrand'
  | 'mainsModel'
  | 'crossesBrand'
  | 'crossesModel'
  | 'mainsName'
  | 'crossesName'
  | 'gauge'
  | 'gaugeMain'
  | 'gaugeCross'
  | 'tensionMain'
  | 'tensionCross'
  | 'unit'
  | 'strungAt'
  | 'cost'
  | 'stringer'
> & {
  notes: string;
};

export function adminUpdateStringJob(
  targetUid: string,
  jobId: string,
  data: AdminStringJobEdit,
  profile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): void {
  assertAdmin();
  const payload: DocumentData = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) payload[k] = v;
  }
  updateDoc(doc(db, 'users', targetUid, 'stringJobs', jobId), payload).catch(fail);
  const nextJobs = stringJobs.map((j) => (j.id === jobId ? { ...j, ...data } : j));
  syncPublicProfile(targetUid, profile, racquets, nextJobs);
}

export function adminCutStringJob(
  targetUid: string,
  job: StringJob,
  endedAt: string,
  reason: CutReason,
  profile: Profile,
  racquets: Racquet[],
  stringJobs: StringJob[],
): void {
  assertAdmin();
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid, 'stringJobs', job.id), {
    status: 'cut',
    endedAt,
    endReason: reason,
  });
  batch.update(doc(db, 'users', targetUid, 'racquets', job.racquetId), {
    activeStringJobId: null,
  });
  batch.commit().catch(fail);

  const nextRacquets = racquets.map((r) =>
    r.id === job.racquetId ? { ...r, activeStringJobId: null } : r,
  );
  const nextJobs = stringJobs.map((j) =>
    j.id === job.id ? { ...j, status: 'cut' as const, endedAt, endReason: reason } : j,
  );
  syncPublicProfile(targetUid, profile, nextRacquets, nextJobs);
}
