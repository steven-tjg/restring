import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { derived, get, readable, writable } from 'svelte/store';
import { user } from './auth';
import {
  buildPublicProfile,
  publicProfileSignature,
  toPublicProfilePayload,
} from './community';
import { db } from './firebase';
import { normalizeRatingSystem, normalizeSkillRating } from './profileOptions';
import { mergeLimits, toDateStr } from './restring';
import { applyTheme } from './theme';
import type {
  CutReason,
  Profile,
  PublicPlayerProfile,
  Racquet,
  Session,
  StringJob,
  Theme,
  Unit,
} from './types';

export const racquets = writable<Racquet[]>([]);
export const stringJobs = writable<StringJob[]>([]);
export const sessions = writable<Session[]>([]);
export const profile = writable<Profile | null>(null);
/** True once the first snapshot of each collection arrived (cache or server). */
export const dataReady = writable(false);
export const limits = derived(profile, ($p) => mergeLimits($p?.customLimits));

/** Persistent message when Firestore listeners fail (not created, rules missing). */
export const syncError = writable('');

/** Community Players tab stores (hydrated lazily while Players tab is open). */
export const publicPlayers = writable<PublicPlayerProfile[]>([]);
export const playersReady = writable(false);
export const playersError = writable('');

export const online = readable(typeof navigator === 'undefined' ? true : navigator.onLine, (set) => {
  if (typeof window === 'undefined') return;
  const on = () => set(true);
  const off = () => set(false);
  window.addEventListener('online', on);
  window.addEventListener('offline', off);
  return () => {
    window.removeEventListener('online', on);
    window.removeEventListener('offline', off);
  };
});

/** Current time refreshed whenever the app returns to the foreground (handles midnight rollover). */
export const clock = readable(new Date(), (set) => {
  if (typeof document === 'undefined') return;
  const refresh = () => {
    if (document.visibilityState === 'visible') set(new Date());
  };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('focus', refresh);
  return () => {
    document.removeEventListener('visibilitychange', refresh);
    window.removeEventListener('focus', refresh);
  };
});

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface ToastMessage {
  text: string;
  action?: ToastAction;
}

export const toast = writable<ToastMessage | null>(null);
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function dismissToast(): void {
  clearTimeout(toastTimer);
  toast.set(null);
}

export function say(msg: string, action?: ToastAction, durationMs?: number): void {
  toast.set(action ? { text: msg, action } : { text: msg });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.set(null), durationMs ?? (action ? 5000 : 3000));
}

function fail(e: unknown): void {
  console.error(e);
  const code = (e as { code?: string })?.code;
  say(
    code === 'permission-denied'
      ? 'Save blocked: publish firestore.rules in the Firebase console.'
      : `Could not save${code ? ` (${code})` : ''}. Check your connection.`,
  );
}

function uid(): string {
  const u = get(user);
  if (!u) throw new Error('not signed in');
  return u.uid;
}

const col = (name: string) => collection(db, 'users', uid(), name);

let unsubs: Array<() => void> = [];
let playersUnsub: (() => void) | null = null;
let pendingPublicSync = false;
let lastPublishedSig: string | null = null;
let publicSyncTimer: ReturnType<typeof setTimeout> | undefined;

function clearPublicSyncTimer(): void {
  clearTimeout(publicSyncTimer);
  publicSyncTimer = undefined;
}

function publishPublicProfileNow(): void {
  const u = get(user);
  const p = get(profile);
  if (!u || !p?.shareSetup) return;
  const built = buildPublicProfile(u.uid, p, get(racquets), get(stringJobs));
  const sig = publicProfileSignature(built);
  if (sig === lastPublishedSig) return;
  lastPublishedSig = sig;
  setDoc(doc(db, 'publicProfiles', u.uid), toPublicProfilePayload(built)).catch(fail);
}

/** Coalesces multi-collection batch snapshots into a single publicProfiles write. */
function schedulePublicSync(): void {
  if (!pendingPublicSync || !get(dataReady)) return;
  const p = get(profile);
  if (!p?.shareSetup) {
    pendingPublicSync = false;
    return;
  }
  clearPublicSyncTimer();
  publicSyncTimer = setTimeout(() => {
    publicSyncTimer = undefined;
    pendingPublicSync = false;
    publishPublicProfileNow();
  }, 150);
}

function markPublicDirty(): void {
  if (get(profile)?.shareSetup) {
    pendingPublicSync = true;
    schedulePublicSync();
  }
}

export function stopPlayersSync(): void {
  playersUnsub?.();
  playersUnsub = null;
}

export function startPlayersSync(): void {
  if (playersUnsub) return;
  playersError.set('');
  const q = query(collection(db, 'publicProfiles'), orderBy('updatedAt', 'desc'), limit(100));
  playersUnsub = onSnapshot(
    q,
    (snap) => {
      publicPlayers.set(
        snap.docs.map((d) => {
          const data = d.data() as Partial<PublicPlayerProfile>;
          const rawSystem = normalizeRatingSystem(data.ratingSystem);
          const skillRating = normalizeSkillRating(rawSystem, data.skillRating);
          return {
            id: d.id,
            displayName: data.displayName ?? 'Player',
            playStyle: data.playStyle ?? '',
            ratingSystem: skillRating ? rawSystem : null,
            skillRating,
            racquets: Array.isArray(data.racquets) ? data.racquets : [],
            updatedAt: data.updatedAt ?? 0,
          };
        }),
      );
      playersReady.set(true);
    },
    (e: unknown) => {
      const code = (e as { code?: string })?.code ?? 'unknown';
      console.error('Firestore publicProfiles:', e);
      playersError.set(
        code === 'permission-denied'
          ? 'Player setups are blocked by database rules. Publish the updated firestore.rules in the Firebase console.'
          : `Cannot load player setups (${code}). Check your connection.`,
      );
      playersReady.set(true);
    },
  );
}

export function stopSync(): void {
  unsubs.forEach((u) => u());
  unsubs = [];
  stopPlayersSync();
  clearPublicSyncTimer();
  pendingPublicSync = false;
  lastPublishedSig = null;
  racquets.set([]);
  stringJobs.set([]);
  sessions.set([]);
  profile.set(null);
  dataReady.set(false);
  publicPlayers.set([]);
  playersReady.set(false);
  playersError.set('');
}

export function startSync(userId: string, fallbackName: string, email: string): void {
  stopSync();
  const pending = new Set(['profile', 'racquets', 'stringJobs', 'sessions']);
  const mark = (k: string) => {
    pending.delete(k);
    if (pending.size === 0) dataReady.set(true);
  };

  syncError.set('');
  // A failed listener must not leave the app stuck on "Loading": show the error instead.
  const onError = (k: string) => (e: unknown) => {
    const code = (e as { code?: string })?.code ?? 'unknown';
    console.error(`Firestore ${k}:`, e);
    syncError.set(
      code === 'permission-denied'
        ? 'Database access denied. Publish firestore.rules in the Firebase console.'
        : `Cannot load data (${code}). Check that Firestore is created in the Firebase console.`,
    );
    mark(k);
  };

  unsubs.push(
    onSnapshot(
      doc(db, 'users', userId),
      (snap) => {
        const d = snap.data() as Partial<Profile> | undefined;
        const rawSystem = normalizeRatingSystem(d?.ratingSystem);
        const skillRating = normalizeSkillRating(rawSystem, d?.skillRating);
        profile.set({
          name: d?.name ?? fallbackName,
          email: d?.email ?? email,
          unit: d?.unit ?? 'lb',
          theme: d?.theme,
          customLimits: d?.customLimits,
          shareSetup: Boolean(d?.shareSetup),
          playStyle: d?.playStyle ?? '',
          ratingSystem: skillRating ? rawSystem : null,
          skillRating,
          createdAt: d?.createdAt ?? 0,
        });
        mark('profile');
        schedulePublicSync();
      },
      onError('profile'),
    ),
  );

  const watch = <T extends { id: string }>(
    name: string,
    store: { set: (v: T[]) => void },
    sort: (a: T, b: T) => number,
    affectsPublic = false,
  ) =>
    unsubs.push(
      onSnapshot(
        collection(db, 'users', userId, name),
        (snap) => {
          store.set(snap.docs.map((d) => ({ ...(d.data() as object), id: d.id }) as T).sort(sort));
          mark(name);
          if (affectsPublic) schedulePublicSync();
        },
        onError(name),
      ),
    );

  watch<Racquet>('racquets', racquets, (a, b) => a.createdAt - b.createdAt, true);
  watch<StringJob>(
    'stringJobs',
    stringJobs,
    (a, b) => b.strungAt.localeCompare(a.strungAt) || b.createdAt - a.createdAt,
    true,
  );
  watch<Session>('sessions', sessions, (a, b) => b.playedAt.localeCompare(a.playedAt) || b.createdAt - a.createdAt);
}

// Writes are fire-and-forget: Firestore applies them to the local cache at once and
// syncs when online, so awaiting would hang the UI offline.

export function saveProfile(patch: Partial<Profile>): void {
  const data: DocumentData = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) data[k] = v;
  }
  // Show the change at once; the listener restores the stored value if the write is rejected.
  profile.update((p) => (p ? { ...p, ...patch } : p));
  setDoc(doc(db, 'users', uid()), data, { merge: true }).catch(fail);
  if ('name' in patch || 'playStyle' in patch || 'ratingSystem' in patch || 'skillRating' in patch) {
    markPublicDirty();
  }
}

export function setShareSetup(enabled: boolean): void {
  const userId = uid();
  clearPublicSyncTimer();
  pendingPublicSync = false;
  profile.update((p) => (p ? { ...p, shareSetup: enabled } : p));
  setDoc(doc(db, 'users', userId), { shareSetup: enabled }, { merge: true }).catch(fail);
  if (enabled) {
    lastPublishedSig = null;
    publishPublicProfileNow();
  } else {
    lastPublishedSig = null;
    deleteDoc(doc(db, 'publicProfiles', userId)).catch(fail);
  }
}

export function setUnit(unit: Unit): void {
  saveProfile({ unit });
}

export function setTheme(theme: Theme): void {
  applyTheme(theme);
  saveProfile({ theme });
}

function commitDeletes(
  refs: Array<ReturnType<typeof doc>>,
  onFirstBatch?: (batch: ReturnType<typeof writeBatch>) => void,
): void {
  const LIMIT = 450;
  let i = 0;
  let first = true;
  do {
    const batch = writeBatch(db);
    if (first && onFirstBatch) onFirstBatch(batch);
    for (const ref of refs.slice(i, i + LIMIT)) batch.delete(ref);
    batch.commit().catch(fail);
    i += LIMIT;
    first = false;
  } while (i < refs.length);
}

export function addRacquet(data: Pick<Racquet, 'name' | 'brand' | 'model'>): string {
  const ref = doc(col('racquets'));
  setDoc(ref, { ...data, activeStringJobId: null, createdAt: Date.now() }).catch(fail);
  markPublicDirty();
  return ref.id;
}

export function updateRacquet(id: string, data: Pick<Racquet, 'name' | 'brand' | 'model'>): void {
  updateDoc(doc(col('racquets'), id), data).catch(fail);
  markPublicDirty();
}

export function deleteRacquet(id: string): void {
  const refs = [doc(col('racquets'), id)];
  for (const j of get(stringJobs)) if (j.racquetId === id) refs.push(doc(col('stringJobs'), j.id));
  for (const s of get(sessions)) if (s.racquetId === id) refs.push(doc(col('sessions'), s.id));
  commitDeletes(refs);
  markPublicDirty();
}

export type NewStringJob = Omit<StringJob, 'id' | 'playedMinutes' | 'status' | 'endedAt' | 'createdAt'>;

/** Creates a new active string job and retires the previous one on that racquet. */
export function addStringJob(data: NewStringJob): string {
  const batch = writeBatch(db);
  const ref = doc(col('stringJobs'));
  const today = toDateStr(new Date());
  for (const j of get(stringJobs)) {
    if (j.racquetId === data.racquetId && j.status === 'active') {
      batch.update(doc(col('stringJobs'), j.id), { status: 'cut', endedAt: today, endReason: 'change' });
    }
  }
  batch.set(ref, { ...data, playedMinutes: 0, status: 'active', endedAt: null, createdAt: Date.now() });
  batch.update(doc(col('racquets'), data.racquetId), { activeStringJobId: ref.id });
  batch.commit().catch(fail);
  markPublicDirty();
  return ref.id;
}

export type StringJobEdit = Pick<
  StringJob,
  | 'setup' | 'mainsType' | 'crossesType' | 'mainsBrand' | 'mainsModel' | 'crossesBrand' | 'crossesModel'
  | 'mainsName' | 'crossesName' | 'gauge' | 'gaugeMain' | 'gaugeCross' | 'tensionMain' | 'tensionCross'
  | 'strungAt' | 'cost' | 'stringer'
> & {
  notes: string;
  endedAt?: string | null;
  endReason?: CutReason;
};

/** Edits the details of a string (active or past). Playtime and status are untouched. */
export function updateStringJob(id: string, data: StringJobEdit): void {
  const payload: DocumentData = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) payload[k] = v;
  }
  updateDoc(doc(col('stringJobs'), id), payload).catch(fail);
  markPublicDirty();
}

/** Ends the active string. The racquet is then unstrung until a new string is added. */
export function cutStringJob(job: StringJob, endedAt: string, reason: CutReason): void {
  const batch = writeBatch(db);
  batch.update(doc(col('stringJobs'), job.id), { status: 'cut', endedAt, endReason: reason });
  batch.update(doc(col('racquets'), job.racquetId), { activeStringJobId: null });
  batch.commit().catch(fail);
  markPublicDirty();
}

export function logSession(
  data: Pick<Session, 'stringJobId' | 'racquetId' | 'playedAt' | 'minutes'> & { remark: string },
): void {
  const batch = writeBatch(db);
  batch.set(doc(col('sessions')), { ...data, createdAt: Date.now() });
  batch.update(doc(col('stringJobs'), data.stringJobId), { playedMinutes: increment(data.minutes) });
  batch.commit().catch(fail);
}

export function updateSession(old: Session, data: Pick<Session, 'playedAt' | 'minutes'> & { remark: string }): void {
  const batch = writeBatch(db);
  batch.update(doc(col('sessions'), old.id), data);
  batch.update(doc(col('stringJobs'), old.stringJobId), { playedMinutes: increment(data.minutes - old.minutes) });
  batch.commit().catch(fail);
}

export function deleteSession(s: Session): void {
  const batch = writeBatch(db);
  batch.delete(doc(col('sessions'), s.id));
  batch.update(doc(col('stringJobs'), s.stringJobId), { playedMinutes: increment(-s.minutes) });
  batch.commit().catch(fail);
}

/** Atomically restores a previously deleted session and its playedMinutes delta. */
export function restoreSession(s: Session): void {
  const batch = writeBatch(db);
  const data: DocumentData = {
    stringJobId: s.stringJobId,
    racquetId: s.racquetId,
    playedAt: s.playedAt,
    minutes: s.minutes,
    remark: s.remark ?? '',
    createdAt: s.createdAt,
  };
  if (s.kind) data.kind = s.kind;
  batch.set(doc(col('sessions'), s.id), data);
  batch.update(doc(col('stringJobs'), s.stringJobId), { playedMinutes: increment(s.minutes) });
  batch.commit().catch(fail);
}

export function deleteStringJob(job: StringJob): void {
  const refs = [doc(col('stringJobs'), job.id)];
  for (const s of get(sessions)) if (s.stringJobId === job.id) refs.push(doc(col('sessions'), s.id));
  commitDeletes(
    refs,
    job.status === 'active'
      ? (batch) => batch.update(doc(col('racquets'), job.racquetId), { activeStringJobId: null })
      : undefined,
  );
  if (job.status === 'active') markPublicDirty();
}
