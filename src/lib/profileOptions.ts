import type { RatingSystem } from './types';

export const PLAY_STYLES = [
  'All-court',
  'Aggressive baseliner',
  'Counterpuncher',
  'Heavy topspin',
  'Flat hitter',
  'Serve & volley',
  'Big server',
  'Doubles specialist',
] as const;

export type PlayStyle = (typeof PLAY_STYLES)[number];

export interface RatingOption {
  value: string;
  label: string;
}

export const NTRP_RATINGS: readonly RatingOption[] = [
  { value: '1.5', label: '1.5 · New to tennis' },
  { value: '2.0', label: '2.0 · Beginner' },
  { value: '2.5', label: '2.5 · Advanced beginner' },
  { value: '3.0', label: '3.0 · Low intermediate' },
  { value: '3.5', label: '3.5 · Intermediate' },
  { value: '4.0', label: '4.0 · Upper intermediate' },
  { value: '4.5', label: '4.5 · Advanced' },
  { value: '5.0', label: '5.0 · High advanced' },
  { value: '5.5', label: '5.5 · Former college / Open' },
  { value: '6.0', label: '6.0 · National / ITF' },
  { value: '6.5', label: '6.5 · Pro circuit' },
  { value: '7.0', label: '7.0 · Touring pro' },
];

export const UTR_RATINGS: readonly RatingOption[] = [
  { value: '1.0', label: '1.0 · Beginner' },
  { value: '1.5', label: '1.5 · Beginner' },
  { value: '2.0', label: '2.0 · Beginner+' },
  { value: '2.5', label: '2.5 · Low intermediate' },
  { value: '3.0', label: '3.0 · Low intermediate' },
  { value: '3.5', label: '3.5 · Intermediate' },
  { value: '4.0', label: '4.0 · Intermediate' },
  { value: '4.5', label: '4.5 · Intermediate+' },
  { value: '5.0', label: '5.0 · Club competitive' },
  { value: '5.5', label: '5.5 · Club competitive' },
  { value: '6.0', label: '6.0 · Strong club' },
  { value: '6.5', label: '6.5 · Strong club' },
  { value: '7.0', label: '7.0 · Advanced' },
  { value: '7.5', label: '7.5 · Advanced' },
  { value: '8.0', label: '8.0 · High advanced' },
  { value: '8.5', label: '8.5 · High advanced' },
  { value: '9.0', label: '9.0 · National / Collegiate' },
  { value: '9.5', label: '9.5 · National / Collegiate' },
  { value: '10.0', label: '10.0 · National / Collegiate' },
  { value: '11.0', label: '11.0 · ITF / Pro' },
  { value: '12.0', label: '12.0 · ITF / Pro' },
  { value: '13.0', label: '13.0 · Pro circuit' },
  { value: '14.0', label: '14.0 · Top 500' },
  { value: '15.0', label: '15.0 · Top 100' },
  { value: '16.0', label: '16.0 · World elite' },
];

export function ratingOptionsFor(system: RatingSystem): readonly RatingOption[] {
  return system === 'utr' ? UTR_RATINGS : NTRP_RATINGS;
}

export function isValidPlayStyle(value: string): value is PlayStyle {
  return (PLAY_STYLES as readonly string[]).includes(value);
}

/** Returns the play style if it matches the fixed dropdown list, otherwise empty string. */
export function normalizePlayStyle(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? '';
  return isValidPlayStyle(trimmed) ? trimmed : '';
}

export function normalizeRatingSystem(value: unknown): RatingSystem | null {
  return value === 'ntrp' || value === 'utr' ? value : null;
}

/** Returns the rating value only when it belongs to the selected system's dropdown list. */
export function normalizeSkillRating(
  system: RatingSystem | null | undefined,
  value: string | null | undefined,
): string {
  const sys = normalizeRatingSystem(system);
  if (!sys) return '';
  const trimmed = value?.trim() ?? '';
  return ratingOptionsFor(sys).some((opt) => opt.value === trimmed) ? trimmed : '';
}

/** Formats a valid skill rating for display (e.g. "NTRP 3.5" or "UTR 5.0"). */
export function formatSkillRating(
  system: RatingSystem | null | undefined,
  rating: string | null | undefined,
): string {
  const sys = normalizeRatingSystem(system);
  const val = normalizeSkillRating(sys, rating);
  if (!sys || !val) return '';
  return `${sys.toUpperCase()} ${val}`;
}
