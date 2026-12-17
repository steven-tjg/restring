import { writable } from 'svelte/store';
import { racquetTitle, stringNames, stringTypeOf } from './catalog';
import { formatSkillRating, normalizeRatingSystem, normalizeSkillRating } from './profileOptions';
import { convertTension, formatGauge, formatTension, resolveGauges } from './restring';
import { typeShort } from './stringTypes';
import type {
  Profile,
  PublicPlayerProfile,
  PublicRacquetSetup,
  PublicStringSetup,
  Racquet,
  StringJob,
  StringType,
  Unit,
} from './types';

export type CommunityStringFilter = 'all' | StringType | 'hybrid';

export interface CommunityFilterOptions {
  query: string;
  stringFilter: CommunityStringFilter;
  brandFilter: string;
}

export interface PendingSetupPrefill {
  playerName: string;
  setup: PublicStringSetup;
}

/** Transient hand-off from the Players tab ("Try this setup") into StringJobForm (and across Cut). */
export const pendingSetupPrefill = writable<PendingSetupPrefill | null>(null);

function sanitizeStringJob(job: StringJob): PublicStringSetup {
  const names = stringNames(job);
  const gauges = resolveGauges(job);
  const gaugeSummary = formatGauge(job);
  return {
    setup: job.setup,
    mainsType: job.mainsType,
    crossesType: job.crossesType,
    mainsBrand: job.mainsBrand ?? '',
    mainsModel: job.mainsModel ?? '',
    crossesBrand: job.crossesBrand ?? '',
    crossesModel: job.crossesModel ?? '',
    mainsName: names.mains,
    crossesName: job.setup === 'hybrid' ? names.crosses : names.mains,
    gauge: gaugeSummary === '–' ? '' : gaugeSummary,
    gaugeMain: gauges.main,
    gaugeCross: gauges.cross,
    tensionMain: job.tensionMain ?? null,
    tensionCross: job.tensionCross ?? null,
    unit: job.unit,
    strungAt: job.strungAt,
    notes: job.notes?.trim() ?? '',
  };
}

/**
 * Builds a sanitized, Firestore-safe public snapshot (no undefined fields, no private data
 * such as email, cost, playtime sessions, or past string history).
 */
export function buildPublicProfile(
  uid: string,
  profile: Pick<Profile, 'name' | 'playStyle' | 'ratingSystem' | 'skillRating'>,
  racquets: Racquet[],
  stringJobs: StringJob[],
  now: number = Date.now(),
): PublicPlayerProfile {
  const displayName = profile.name.trim() || 'Player';
  const playStyle = profile.playStyle?.trim() ?? '';
  const rawSystem = normalizeRatingSystem(profile.ratingSystem);
  const skillRating = normalizeSkillRating(rawSystem, profile.skillRating);
  const ratingSystem = skillRating ? rawSystem : null;

  const publicRacquets: PublicRacquetSetup[] = racquets.map((r) => {
    const active = stringJobs.find((j) => j.id === r.activeStringJobId && j.status === 'active') ?? null;
    return {
      id: r.id,
      name: r.name ?? '',
      brand: r.brand ?? '',
      model: r.model ?? '',
      string: active ? sanitizeStringJob(active) : null,
    };
  });

  return {
    id: uid,
    displayName,
    playStyle,
    ratingSystem,
    skillRating,
    racquets: publicRacquets,
    updatedAt: now,
  };
}

/** Firestore document payload for `publicProfiles/{uid}` (omits `id`, which is the doc key). */
export function toPublicProfilePayload(p: PublicPlayerProfile): Omit<PublicPlayerProfile, 'id'> {
  return {
    displayName: p.displayName,
    playStyle: p.playStyle,
    ratingSystem: p.ratingSystem,
    skillRating: p.skillRating,
    racquets: p.racquets,
    updatedAt: p.updatedAt,
  };
}

/** Deterministic content signature ignoring `updatedAt` so identical snapshots skip redundant writes. */
export function publicProfileSignature(p: PublicPlayerProfile): string {
  return JSON.stringify({
    displayName: p.displayName,
    playStyle: p.playStyle,
    ratingSystem: p.ratingSystem,
    skillRating: p.skillRating,
    racquets: p.racquets,
  });
}

export function publicStringNames(s: PublicStringSetup): { mains: string; crosses: string } {
  const side = (brand: string, model: string, name: string) =>
    brand && model ? `${brand} ${model}` : name;
  return {
    mains: side(s.mainsBrand, s.mainsModel, s.mainsName),
    crosses: side(s.crossesBrand, s.crossesModel, s.crossesName),
  };
}

export function publicStringLabel(s: Pick<PublicStringSetup, 'setup' | 'mainsType' | 'crossesType'>): string {
  return s.setup === 'full'
    ? typeShort(s.mainsType)
    : `${typeShort(s.mainsType)} / ${typeShort(s.crossesType)}`;
}

/** Formats tension converted into the viewer's preferred unit (`kg` or `lb`). */
export function formatTensionInUnit(
  s: Pick<PublicStringSetup, 'tensionMain' | 'tensionCross' | 'unit'>,
  targetUnit: Unit,
): string {
  if (!s.tensionMain && !s.tensionCross) return '–';
  const main = s.tensionMain !== null ? convertTension(s.tensionMain, s.unit, targetUnit) : null;
  const cross = s.tensionCross !== null ? convertTension(s.tensionCross, s.unit, targetUnit) : null;
  return formatTension({ tensionMain: main, tensionCross: cross, unit: targetUnit });
}

/** True when the shared string setup resolves to catalog entries that StringJobForm can prefill. */
export function canPrefillSetup(s: PublicStringSetup): boolean {
  if (!s.mainsBrand || !s.mainsModel) return false;
  if (!stringTypeOf(s.mainsBrand, s.mainsModel)) return false;
  if (s.setup === 'hybrid') {
    if (!s.crossesBrand || !s.crossesModel) return false;
    if (!stringTypeOf(s.crossesBrand, s.crossesModel)) return false;
  }
  return true;
}

function matchesStringFilter(s: PublicStringSetup | null, filter: CommunityStringFilter): boolean {
  if (filter === 'all') return true;
  if (!s) return false;
  if (filter === 'hybrid') return s.setup === 'hybrid';
  return s.mainsType === filter || (s.setup === 'hybrid' && s.crossesType === filter);
}

function racquetMatchesQuery(r: PublicRacquetSetup, q: string): boolean {
  const haystack = [
    r.brand,
    r.model,
    r.name,
    racquetTitle(r),
    r.string ? publicStringNames(r.string).mains : '',
    r.string && r.string.setup === 'hybrid' ? publicStringNames(r.string).crosses : '',
    r.string?.gauge ?? '',
    r.string?.gaugeMain ?? '',
    r.string?.gaugeCross ?? '',
    r.string?.notes ?? '',
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

/**
 * Filters public player profiles by search text, string type/hybrid, and racquet brand.
 * When racquet/string filters are active, each returned player keeps only their matching racquets.
 */
export function filterPlayers(
  players: PublicPlayerProfile[],
  opts: CommunityFilterOptions,
): PublicPlayerProfile[] {
  const q = opts.query.trim().toLowerCase();
  const hasBrand = Boolean(opts.brandFilter);
  const hasString = opts.stringFilter !== 'all';

  const out: PublicPlayerProfile[] = [];
  for (const player of players) {
    const ratingText = formatSkillRating(player.ratingSystem, player.skillRating).toLowerCase();
    const playerTextMatch =
      !q ||
      player.displayName.toLowerCase().includes(q) ||
      player.playStyle.toLowerCase().includes(q) ||
      ratingText.includes(q);

    const matchingRacquets = player.racquets.filter((r) => {
      if (hasBrand && r.brand !== opts.brandFilter) return false;
      if (!matchesStringFilter(r.string, opts.stringFilter)) return false;
      if (q && !playerTextMatch) return racquetMatchesQuery(r, q);
      return true;
    });

    if (matchingRacquets.length > 0) {
      out.push({ ...player, racquets: matchingRacquets });
    } else if (!hasBrand && !hasString && q && playerTextMatch && player.racquets.length === 0) {
      out.push(player);
    }
  }
  return out;
}

/** Sorted list of unique non-empty racquet brands present in the community feed. */
export function collectRacquetBrands(players: PublicPlayerProfile[]): string[] {
  const set = new Set<string>();
  for (const p of players) {
    for (const r of p.racquets) {
      if (r.brand) set.add(r.brand);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

/** 1–2 uppercase initials for a player avatar badge. */
export function playerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
