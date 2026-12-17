import { describe, expect, it } from 'vitest';
import { DEFAULT_LIMITS } from './stringTypes';
import {
  compareByUrgency,
  computeHistoryStats,
  convertTension,
  costPerHour,
  daysBetweenDates,
  endLabel,
  evaluate,
  evaluateHistoryJob,
  fmtHours,
  formatAltTension,
  formatGauge,
  formatRelativeDay,
  formatShortDate,
  formatTension,
  jobLimit,
  reasonTone,
  resolveGauges,
  shiftDateStr,
  statusFor,
  summarizeGauge,
  toDateStr,
  weeklyMinutesAll,
} from './restring';
import type { Session, StringJob } from './types';

const NOW = new Date(2026, 5, 15); // 15 Jun 2026

function job(over: Partial<StringJob> = {}): StringJob {
  return {
    id: 'j1',
    racquetId: 'r1',
    setup: 'full',
    mainsType: 'poly',
    crossesType: 'poly',
    mainsName: '',
    crossesName: '',
    gauge: '',
    tensionMain: null,
    tensionCross: null,
    unit: 'kg',
    strungAt: toDateStr(NOW),
    cost: null,
    playedMinutes: 0,
    status: 'active',
    endedAt: null,
    createdAt: 0,
    ...over,
  };
}

function ago(days: number): string {
  return toDateStr(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - days));
}

function session(daysAgo: number, minutes: number): Session {
  return {
    id: `s${daysAgo}`,
    stringJobId: 'j1',
    racquetId: 'r1',
    playedAt: ago(daysAgo),
    minutes,
    remark: '',
    createdAt: 0,
  };
}

describe('cut helpers', () => {
  it('endLabel uses the reason, then legacy status', () => {
    expect(endLabel({ status: 'cut', endReason: 'tension' })).toBe('Lost tension');
    expect(endLabel({ status: 'broken' })).toBe('Broke');
    expect(endLabel({ status: 'retired' })).toBe('Replaced');
    expect(endLabel({ status: 'cut' })).toBe('Cut');
  });
  it('daysBetweenDates', () => {
    expect(daysBetweenDates('2026-01-01', '2026-01-31')).toBe(30);
    expect(daysBetweenDates('2026-05-10', '2026-05-10')).toBe(0);
  });
  it('costPerHour', () => {
    expect(costPerHour(30, 600)).toBe(3);
    expect(costPerHour(null, 600)).toBeNull();
    expect(costPerHour(30, 0)).toBeNull();
  });
});

describe('fmtHours', () => {
  it('formats stored minutes as hours', () => {
    expect(fmtHours(0)).toBe('0 h');
    expect(fmtHours(45)).toBe('0.75 h');
    expect(fmtHours(120)).toBe('2 h');
    expect(fmtHours(750)).toBe('12.5 h');
    expect(fmtHours(100)).toBe('1.67 h');
  });
});

describe('statusFor', () => {
  it('thresholds', () => {
    expect(statusFor(0.79)).toBe('good');
    expect(statusFor(0.8)).toBe('soon');
    expect(statusFor(1)).toBe('now');
  });
});

describe('jobLimit', () => {
  it('full bed uses its own limit', () => {
    expect(jobLimit(job({ mainsType: 'natural' }), DEFAULT_LIMITS).limit.hours).toBe(40);
  });
  it('hybrid poly/gut uses poly', () => {
    const r = jobLimit(job({ setup: 'hybrid', mainsType: 'poly', crossesType: 'natural' }), DEFAULT_LIMITS);
    expect(r.limit).toEqual({ hours: 20, days: 60 });
    expect(r.governing).toBe('poly');
  });
  it('hybrid gut/poly also uses poly', () => {
    const r = jobLimit(job({ setup: 'hybrid', mainsType: 'natural', crossesType: 'poly' }), DEFAULT_LIMITS);
    expect(r.governing).toBe('poly');
  });
  it('hybrid breaks equal-hours tie using lower days limit', () => {
    const custom = {
      ...DEFAULT_LIMITS,
      syngut: { hours: 30, days: 120 },
      multi: { hours: 30, days: 90 },
    };
    const r = jobLimit(job({ setup: 'hybrid', mainsType: 'syngut', crossesType: 'multi' }), custom);
    expect(r.limit).toEqual({ hours: 30, days: 90 });
    expect(r.governing).toBe('multi');
  });
});

describe('evaluate', () => {
  it('fresh string is good', () => {
    expect(evaluate(job(), [], DEFAULT_LIMITS, NOW).status).toBe('good');
  });
  it('16h poly is soon (80%)', () => {
    const e = evaluate(job({ playedMinutes: 960 }), [], DEFAULT_LIMITS, NOW);
    expect(e.status).toBe('soon');
    expect(e.reason).toBe('hours');
  });
  it('20h poly is now', () => {
    expect(evaluate(job({ playedMinutes: 1200 }), [], DEFAULT_LIMITS, NOW).status).toBe('now');
  });
  it('65 days old with no play is now by days', () => {
    const e = evaluate(job({ strungAt: ago(65) }), [], DEFAULT_LIMITS, NOW);
    expect(e.status).toBe('now');
    expect(e.reason).toBe('days');
  });
  it('projects restring date from weekly pace', () => {
    // 4h over 14 day window = 2h/week
    const sessions = [session(10, 120), session(3, 120)];
    const e = evaluate(job({ strungAt: ago(14), playedMinutes: 240 }), sessions, DEFAULT_LIMITS, NOW);
    expect(e.weeklyHours).toBeCloseTo(2, 5);
    // by hours: (20-4)/2*7 = 56d; by days: 60-14 = 46d -> 46
    expect(e.daysLeft).toBe(46);
  });
});

describe('history analytics & formatting', () => {
  it('formatShortDate formats YYYY-MM-DD safely', () => {
    expect(formatShortDate('2026-06-15')).toBe("15 Jun '26");
    expect(formatShortDate('2025-01-04')).toBe("4 Jan '25");
  });

  it('formatTension handles equal, split, and empty tensions', () => {
    expect(formatTension({ tensionMain: 52, tensionCross: 52, unit: 'lb' })).toBe('52 lb');
    expect(formatTension({ tensionMain: 52, tensionCross: 50, unit: 'lb' })).toBe('52 / 50 lb');
    expect(formatTension({ tensionMain: null, tensionCross: null, unit: 'kg' })).toBe('–');
  });

  it('reasonTone maps end reasons to visual tones', () => {
    expect(reasonTone({ status: 'cut', endReason: 'broke' })).toBe('danger');
    expect(reasonTone({ status: 'broken' })).toBe('danger');
    expect(reasonTone({ status: 'cut', endReason: 'tension' })).toBe('warn');
    expect(reasonTone({ status: 'cut', endReason: 'worn' })).toBe('warn');
    expect(reasonTone({ status: 'cut', endReason: 'change' })).toBe('neutral');
  });

  it('evaluateHistoryJob calculates wear ratios, pace, and cost per hour', () => {
    const past = job({
      status: 'cut',
      strungAt: '2026-05-01',
      endedAt: '2026-05-29',
      endReason: 'tension',
      playedMinutes: 960, // 16h of 20h poly limit = 0.8
      cost: 32,
    });
    const summary = evaluateHistoryJob(past, DEFAULT_LIMITS);
    expect(summary.playedHours).toBe(16);
    expect(summary.usedDays).toBe(28);
    expect(summary.hoursPct).toBeCloseTo(0.8, 5);
    expect(summary.daysPct).toBeCloseTo(28 / 60, 5);
    expect(summary.paceWeekly).toBeCloseTo(4, 5);
    expect(summary.costPerHr).toBeCloseTo(2, 5);
    expect(summary.reasonLabel).toBe('Lost tension');
    expect(summary.reasonTone).toBe('warn');
  });

  it('computeHistoryStats aggregates past jobs cleanly', () => {
    expect(computeHistoryStats([])).toEqual({
      count: 0,
      totalMinutes: 0,
      avgHours: null,
      avgDays: null,
      totalCost: null,
      avgCostPerHour: null,
    });

    const j1 = job({
      id: 'a',
      status: 'cut',
      strungAt: '2026-01-01',
      endedAt: '2026-01-31',
      playedMinutes: 600, // 10h
      cost: 20,
    });
    const j2 = job({
      id: 'b',
      status: 'cut',
      strungAt: '2026-02-01',
      endedAt: '2026-02-21',
      playedMinutes: 1200, // 20h
      cost: 40,
    });
    const stats = computeHistoryStats([j1, j2]);
    expect(stats.count).toBe(2);
    expect(stats.totalMinutes).toBe(1800);
    expect(stats.avgHours).toBeCloseTo(15, 5);
    expect(stats.avgDays).toBeCloseTo(25, 5);
    expect(stats.totalCost).toBe(60);
    expect(stats.avgCostPerHour).toBeCloseTo(2, 5);
  });
});

describe('QoL helpers', () => {
  it('convertTension converts between lb and kg rounded to 0.5', () => {
    expect(convertTension(52, 'lb', 'lb')).toBe(52);
    expect(convertTension(52, 'lb', 'kg')).toBe(23.5);
    expect(convertTension(24, 'kg', 'lb')).toBe(53);
  });

  it('formatAltTension formats equivalent tension in the opposite unit', () => {
    expect(formatAltTension(null, null, 'lb')).toBeNull();
    expect(formatAltTension(52, 52, 'lb')).toBe('≈ 23.5 kg');
    expect(formatAltTension(52, 50, 'lb')).toBe('≈ 23.5 / 22.5 kg');
    expect(formatAltTension(24, null, 'kg')).toBe('≈ 53 / – lb');
  });

  it('shiftDateStr shifts local dates safely across month boundaries', () => {
    expect(shiftDateStr('2026-06-01', -1)).toBe('2026-05-31');
    expect(shiftDateStr('2026-06-15', -1)).toBe('2026-06-14');
    expect(shiftDateStr('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('formatRelativeDay returns friendly labels', () => {
    expect(formatRelativeDay(ago(0), NOW)).toBe('Today');
    expect(formatRelativeDay(ago(1), NOW)).toBe('Yesterday');
    expect(formatRelativeDay(ago(5), NOW)).toBe('5d ago');
    expect(formatRelativeDay(ago(20), NOW)).toBe("26 May '26");
  });

  it('compareByUrgency orders now -> soon -> good (highest wear first) -> unstrung', () => {
    const goodLow = evaluate(job({ playedMinutes: 120 }), [], DEFAULT_LIMITS, NOW);
    const goodHigh = evaluate(job({ playedMinutes: 600 }), [], DEFAULT_LIMITS, NOW);
    const soon = evaluate(job({ playedMinutes: 1020 }), [], DEFAULT_LIMITS, NOW);
    const now = evaluate(job({ playedMinutes: 1320 }), [], DEFAULT_LIMITS, NOW);
    const ordered = [null, goodLow, soon, goodHigh, now].sort(compareByUrgency);
    expect(ordered).toEqual([now, soon, goodHigh, goodLow, null]);
  });

  it('weeklyMinutesAll sums sessions within the last 7 days only', () => {
    const list = [session(0, 90), session(6, 60), session(7, 120), session(20, 60)];
    expect(weeklyMinutesAll(list, NOW)).toBe(150);
  });
});

describe('gauge helpers', () => {
  it('resolveGauges falls back to legacy gauge when per-side fields are absent', () => {
    expect(resolveGauges({ setup: 'full', gauge: '1.25 mm' })).toEqual({
      main: '1.25 mm',
      cross: '1.25 mm',
    });
    expect(resolveGauges({ setup: 'hybrid', gauge: '1.25 mm' })).toEqual({
      main: '1.25 mm',
      cross: '1.25 mm',
    });
    expect(
      resolveGauges({ setup: 'hybrid', gauge: '1.25 / 1.20 mm', gaugeMain: '1.25 mm', gaugeCross: '1.20 mm' }),
    ).toEqual({ main: '1.25 mm', cross: '1.20 mm' });
  });

  it('summarizeGauge and formatGauge handle full, hybrid, partial, and legacy values', () => {
    expect(summarizeGauge('full', '1.25 mm', '1.20 mm')).toBe('1.25 mm');
    expect(summarizeGauge('hybrid', '1.25 mm', '1.25 mm')).toBe('1.25 mm');
    expect(summarizeGauge('hybrid', '1.25 mm', '1.20 mm')).toBe('1.25 / 1.20 mm');
    expect(summarizeGauge('hybrid', '1.25 mm', '16L')).toBe('1.25 mm / 16L');
    expect(summarizeGauge('hybrid', '1.25 mm', '')).toBe('1.25 mm / –');
    expect(summarizeGauge('full', '', '')).toBe('');

    expect(formatGauge({ setup: 'full', gauge: '' })).toBe('–');
    expect(formatGauge({ setup: 'full', gauge: '16L' })).toBe('16L');
    expect(
      formatGauge({ setup: 'hybrid', gauge: '', gaugeMain: '1.25 mm', gaugeCross: '1.23 mm' }),
    ).toBe('1.25 / 1.23 mm');
    expect(
      formatGauge({ setup: 'hybrid', gauge: '1.25 mm', gaugeMain: '', gaugeCross: '' }),
    ).toBe('–');
  });
});
