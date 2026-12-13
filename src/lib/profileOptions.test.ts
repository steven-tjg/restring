import { describe, expect, it } from 'vitest';
import {
  NTRP_RATINGS,
  PLAY_STYLES,
  UTR_RATINGS,
  formatSkillRating,
  isValidPlayStyle,
  normalizePlayStyle,
  normalizeRatingSystem,
  normalizeSkillRating,
  ratingOptionsFor,
} from './profileOptions';

describe('profileOptions', () => {
  it('validates and normalizes play styles strictly against the dropdown list', () => {
    for (const style of PLAY_STYLES) {
      expect(isValidPlayStyle(style)).toBe(true);
      expect(normalizePlayStyle(` ${style} `)).toBe(style);
    }
    expect(isValidPlayStyle('Custom free text')).toBe(false);
    expect(normalizePlayStyle('All-court · 4.0 NTRP')).toBe('');
    expect(normalizePlayStyle(undefined)).toBe('');
    expect(normalizePlayStyle(null)).toBe('');
  });

  it('normalizes rating system and validates rating values per system', () => {
    expect(normalizeRatingSystem('ntrp')).toBe('ntrp');
    expect(normalizeRatingSystem('utr')).toBe('utr');
    expect(normalizeRatingSystem('itn')).toBeNull();
    expect(normalizeRatingSystem(null)).toBeNull();
    expect(normalizeRatingSystem(undefined)).toBeNull();

    expect(ratingOptionsFor('ntrp')).toBe(NTRP_RATINGS);
    expect(ratingOptionsFor('utr')).toBe(UTR_RATINGS);

    expect(normalizeSkillRating('ntrp', '3.5')).toBe('3.5');
    expect(normalizeSkillRating('ntrp', '10.0')).toBe('');
    expect(normalizeSkillRating('utr', '10.0')).toBe('10.0');
    expect(normalizeSkillRating('utr', '17.0')).toBe('');
    expect(normalizeSkillRating(null, '3.5')).toBe('');
  });

  it('formats valid skill ratings and returns empty string for incomplete or invalid inputs', () => {
    expect(formatSkillRating('ntrp', '4.0')).toBe('NTRP 4.0');
    expect(formatSkillRating('utr', '6.5')).toBe('UTR 6.5');
    expect(formatSkillRating('ntrp', '')).toBe('');
    expect(formatSkillRating('ntrp', '12.0')).toBe('');
    expect(formatSkillRating(null, '4.0')).toBe('');
    expect(formatSkillRating(undefined, undefined)).toBe('');
  });
});
