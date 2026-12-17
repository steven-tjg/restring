import { DEFAULT_LIMITS, typeInfo, typeShort } from './stringTypes';
import type { CutReason, Limit, Limits, Session, StringJob, StringType, Unit } from './types';

export type Status = 'good' | 'soon' | 'now';

export interface Evaluation {
  playedHours: number;
  daysSince: number;
  limit: Limit;
  governing: StringType;
  hoursPct: number;
  daysPct: number;
  pct: number;
  status: Status;
  reason: 'hours' | 'days';
  weeklyHours: number;
  daysLeft: number;
  restringOn: Date;
  tips: string[];
}

export function toDateStr(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Timezone-safe compact date label: "2026-06-15" -> "15 Jun '26". */
export function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const mon = MONTHS[m - 1];
  if (!mon) return dateStr;
  return `${d} ${mon} '${String(y).slice(-2)}`;
}

/** Formatted tension string, e.g. "52 lb" or "52 / 50 lb". */
export function formatTension(job: Pick<StringJob, 'tensionMain' | 'tensionCross' | 'unit'>): string {
  if (!job.tensionMain && !job.tensionCross) return '–';
  if (job.tensionMain === job.tensionCross) return `${job.tensionMain} ${job.unit}`;
  return `${job.tensionMain ?? '–'} / ${job.tensionCross ?? '–'} ${job.unit}`;
}

export type GaugeSource = Pick<StringJob, 'setup' | 'gauge' | 'gaugeMain' | 'gaugeCross'>;

/** Resolves effective mains/crosses gauge values, falling back to legacy `gauge`. */
export function resolveGauges(job: GaugeSource): { main: string; cross: string } {
  const main = (job.gaugeMain ?? job.gauge ?? '').trim();
  const cross = job.setup === 'hybrid' ? (job.gaugeCross ?? job.gauge ?? '').trim() : main;
  return { main, cross };
}

/** Summarizes mains/crosses gauges into a compact string, or empty string when unset. */
export function summarizeGauge(setup: StringJob['setup'], gaugeMain: string, gaugeCross: string): string {
  const main = gaugeMain.trim();
  const cross = setup === 'hybrid' ? gaugeCross.trim() : main;
  if (!main && !cross) return '';
  if (setup === 'full' || main === cross) return main || cross;
  if (main && cross) {
    if (main.endsWith(' mm') && cross.endsWith(' mm')) {
      return `${main.slice(0, -3)} / ${cross}`;
    }
    return `${main} / ${cross}`;
  }
  return main ? `${main} / –` : `– / ${cross}`;
}

/** Formatted gauge string, e.g. "1.25 mm", "1.25 / 1.20 mm", or "–" when unset. */
export function formatGauge(job: GaugeSource): string {
  if (job.gaugeMain !== undefined || job.gaugeCross !== undefined) {
    const { main, cross } = resolveGauges(job);
    return summarizeGauge(job.setup, main, cross) || '–';
  }
  return job.gauge?.trim() || '–';
}

const LB_PER_KG = 2.2046226218;

/** Convert tension between lb and kg, rounded to the nearest 0.5. */
export function convertTension(value: number, from: Unit, to: Unit): number {
  if (from === to) return value;
  const raw = from === 'lb' ? value / LB_PER_KG : value * LB_PER_KG;
  return Math.round(raw * 2) / 2;
}

/** Live secondary-unit tension hint, e.g. "≈ 23.5 kg" or "≈ 52 / 50 lb". */
export function formatAltTension(main: number | null, cross: number | null, unit: Unit): string | null {
  if (!main && !cross) return null;
  const other: Unit = unit === 'lb' ? 'kg' : 'lb';
  const m = main && main > 0 ? convertTension(main, unit, other) : null;
  const c = cross && cross > 0 ? convertTension(cross, unit, other) : null;
  if (!m && !c) return null;
  if (m === c) return `≈ ${m} ${other}`;
  return `≈ ${m ?? '–'} / ${c ?? '–'} ${other}`;
}

function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Shift a YYYY-MM-DD date string by deltaDays in local time. */
export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const d = parseDate(dateStr);
  return toDateStr(new Date(d.getFullYear(), d.getMonth(), d.getDate() + deltaDays));
}

export function daysBetween(dateStr: string, now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - parseDate(dateStr).getTime()) / 86_400_000);
}

/** Friendly relative date label ("Today", "Yesterday", "3d ago", or compact date). */
export function formatRelativeDay(dateStr: string, now: Date = new Date()): string {
  const diff = daysBetween(dateStr, now);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1 && diff <= 14) return `${diff}d ago`;
  return formatShortDate(dateStr);
}

/** Durations are always shown in hours: 750 -> "12.5 h", 45 -> "0.75 h", 120 -> "2 h". */
export function fmtHours(totalMinutes: number): string {
  return `${+(Math.max(0, totalMinutes) / 60).toFixed(2)} h`;
}

export const CUT_REASONS: Array<{ value: CutReason; label: string }> = [
  { value: 'worn', label: 'Worn out' },
  { value: 'tension', label: 'Lost tension' },
  { value: 'broke', label: 'Broke' },
  { value: 'change', label: 'Changing setup' },
];

/** Why a past string ended. Falls back for strings saved before the Cut flow. */
export function endLabel(job: Pick<StringJob, 'status' | 'endReason'>): string {
  if (job.endReason) return CUT_REASONS.find((r) => r.value === job.endReason)?.label ?? 'Cut';
  if (job.status === 'broken') return 'Broke';
  if (job.status === 'retired') return 'Replaced';
  return 'Cut';
}

/** Whole days between two YYYY-MM-DD dates (b minus a). */
export function daysBetweenDates(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

/** Cost per hour played, or null when there is no cost or no playtime. */
export function costPerHour(cost: number | null, playedMinutes: number): number | null {
  return cost && playedMinutes > 0 ? cost / (playedMinutes / 60) : null;
}

export function mergeLimits(custom?: Partial<Limits>): Limits {
  const out = { ...DEFAULT_LIMITS };
  if (custom) {
    for (const k of Object.keys(custom) as StringType[]) {
      if (custom[k]) out[k] = custom[k]!;
    }
  }
  return out;
}

/** Hybrid uses the stricter (lower) limit of mains and crosses. */
export function jobLimit(job: StringJob, limits: Limits): { limit: Limit; governing: StringType } {
  const mains = limits[job.mainsType];
  if (job.setup === 'full') return { limit: mains, governing: job.mainsType };
  const crosses = limits[job.crossesType];
  const governing =
    crosses.hours < mains.hours || (crosses.hours === mains.hours && crosses.days < mains.days)
      ? job.crossesType
      : job.mainsType;
  return {
    limit: { hours: Math.min(mains.hours, crosses.hours), days: Math.min(mains.days, crosses.days) },
    governing,
  };
}

export function statusFor(pct: number): Status {
  if (pct >= 1) return 'now';
  if (pct >= 0.8) return 'soon';
  return 'good';
}

export function jobLabel(job: StringJob): string {
  return job.setup === 'full'
    ? typeShort(job.mainsType)
    : `${typeShort(job.mainsType)} / ${typeShort(job.crossesType)}`;
}

export function evaluate(
  job: StringJob,
  sessions: Session[],
  limits: Limits = DEFAULT_LIMITS,
  now: Date = new Date(),
): Evaluation {
  const { limit, governing } = jobLimit(job, limits);
  const playedHours = job.playedMinutes / 60;
  const daysSince = Math.max(0, daysBetween(job.strungAt, now));
  const hoursPct = playedHours / limit.hours;
  const daysPct = daysSince / limit.days;
  const pct = Math.max(hoursPct, daysPct);
  const status = statusFor(pct);

  const window = Math.min(28, Math.max(7, daysSince));
  const recentMinutes = sessions
    .filter((s) => s.stringJobId === job.id)
    .filter((s) => {
      const age = daysBetween(s.playedAt, now);
      return age >= 0 && age < window;
    })
    .reduce((sum, s) => sum + s.minutes, 0);
  const weeklyHours = recentMinutes / 60 / (window / 7);

  const byDays = limit.days - daysSince;
  const byHours = weeklyHours > 0 ? ((limit.hours - playedHours) / weeklyHours) * 7 : Infinity;
  const daysLeft = status === 'now' ? 0 : Math.max(0, Math.ceil(Math.min(byDays, byHours)));
  const restringOn = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysLeft);

  const tips: string[] = [typeInfo(governing).tip];
  if (job.setup === 'hybrid') {
    tips.unshift(
      `Hybrid ${jobLabel(job)}: restring timing follows ${typeShort(governing)} (the shorter-lived string).`,
    );
  }
  if (status === 'now') {
    tips.push(`Limit reached: ${limit.hours} h played or ${limit.days} days since stringing. Restring now.`);
  } else if (status === 'soon') {
    tips.push('Getting close. Book your stringer now.');
  }

  return {
    playedHours,
    daysSince,
    limit,
    governing,
    hoursPct,
    daysPct,
    pct,
    status,
    reason: hoursPct >= daysPct ? 'hours' : 'days',
    weeklyHours,
    daysLeft,
    restringOn,
    tips,
  };
}

export type ReasonTone = 'danger' | 'warn' | 'neutral';

export interface HistoryJobSummary {
  playedHours: number;
  usedDays: number | null;
  limit: Limit;
  hoursPct: number;
  daysPct: number | null;
  paceWeekly: number | null;
  costPerHr: number | null;
  reasonLabel: string;
  reasonTone: ReasonTone;
}

export function reasonTone(job: Pick<StringJob, 'status' | 'endReason'>): ReasonTone {
  if (job.endReason === 'broke' || job.status === 'broken') return 'danger';
  if (job.endReason === 'tension' || job.endReason === 'worn') return 'warn';
  return 'neutral';
}

export function evaluateHistoryJob(job: StringJob, limits: Limits = DEFAULT_LIMITS): HistoryJobSummary {
  const { limit } = jobLimit(job, limits);
  const playedHours = Math.max(0, job.playedMinutes) / 60;
  const usedDays = job.endedAt ? Math.max(0, daysBetweenDates(job.strungAt, job.endedAt)) : null;
  const hoursPct = limit.hours > 0 ? playedHours / limit.hours : 0;
  const daysPct = usedDays !== null && limit.days > 0 ? usedDays / limit.days : null;
  const paceWeekly = usedDays && usedDays > 0 ? playedHours / (usedDays / 7) : null;
  const costPerHr = costPerHour(job.cost, job.playedMinutes);
  return {
    playedHours,
    usedDays,
    limit,
    hoursPct,
    daysPct,
    paceWeekly,
    costPerHr,
    reasonLabel: endLabel(job),
    reasonTone: reasonTone(job),
  };
}

export interface HistoryStats {
  count: number;
  totalMinutes: number;
  avgHours: number | null;
  avgDays: number | null;
  totalCost: number | null;
  avgCostPerHour: number | null;
}

/** Aggregate metrics across completed (past) string jobs for a racquet. */
export function computeHistoryStats(pastJobs: StringJob[]): HistoryStats {
  const count = pastJobs.length;
  const totalMinutes = pastJobs.reduce((sum, j) => sum + Math.max(0, j.playedMinutes), 0);
  if (count === 0) {
    return {
      count: 0,
      totalMinutes: 0,
      avgHours: null,
      avgDays: null,
      totalCost: null,
      avgCostPerHour: null,
    };
  }

  const avgHours = totalMinutes / 60 / count;

  const daysList = pastJobs
    .filter((j) => Boolean(j.endedAt))
    .map((j) => Math.max(0, daysBetweenDates(j.strungAt, j.endedAt!)));
  const avgDays = daysList.length > 0 ? daysList.reduce((a, b) => a + b, 0) / daysList.length : null;

  const costJobs = pastJobs.filter((j) => j.cost !== null && j.cost > 0);
  const totalCost = costJobs.length > 0 ? costJobs.reduce((sum, j) => sum + j.cost!, 0) : null;

  const costAndPlay = costJobs.filter((j) => j.playedMinutes > 0);
  const weightedHours = costAndPlay.reduce((sum, j) => sum + j.playedMinutes / 60, 0);
  const weightedCost = costAndPlay.reduce((sum, j) => sum + j.cost!, 0);
  const avgCostPerHour = weightedHours > 0 ? weightedCost / weightedHours : null;

  return { count, totalMinutes, avgHours, avgDays, totalCost, avgCostPerHour };
}

const STATUS_RANK: Record<Status, number> = { now: 0, soon: 1, good: 2 };

/** Sort comparator putting due/soon racquets first, highest wear first, and unstrung last. */
export function compareByUrgency(a: Evaluation | null, b: Evaluation | null): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
  if (rankDiff !== 0) return rankDiff;
  return b.pct - a.pct;
}

/** Total minutes played across all racquets within the last 7 days (inclusive of today). */
export function weeklyMinutesAll(sessions: Session[], now: Date = new Date()): number {
  return sessions.reduce((sum, s) => {
    const age = daysBetween(s.playedAt, now);
    return age >= 0 && age < 7 ? sum + Math.max(0, s.minutes) : sum;
  }, 0);
}
