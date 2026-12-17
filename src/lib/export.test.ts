import { describe, expect, it } from 'vitest';
import { buildJsonExport, buildSessionsCsv, buildStringJobsCsv } from './export';
import type { Profile, Racquet, Session, StringJob } from './types';

const profile: Profile = {
  name: 'Alex',
  email: 'alex@example.com',
  unit: 'lb',
  theme: 'dark',
  createdAt: 100,
};

const racquets: Racquet[] = [
  { id: 'r1', name: 'Match Stick', brand: 'Wilson', model: 'Blade 98 16x19', activeStringJobId: 'j1', createdAt: 100 },
];

const jobs: StringJob[] = [
  {
    id: 'j1',
    racquetId: 'r1',
    setup: 'hybrid',
    mainsType: 'poly',
    crossesType: 'multi',
    mainsBrand: 'Luxilon',
    mainsModel: 'ALU Power',
    crossesBrand: 'Wilson',
    crossesModel: 'NXT',
    mainsName: 'Luxilon ALU Power',
    crossesName: 'Wilson NXT',
    gauge: '1.25 / 1.30 mm',
    gaugeMain: '1.25 mm',
    gaugeCross: '1.30 mm',
    tensionMain: 52,
    tensionCross: 50,
    unit: 'lb',
    strungAt: '2026-06-01',
    cost: 30,
    stringer: 'Bandung Sports',
    notes: 'Pre-stretched, "crisp" feel',
    playedMinutes: 150,
    status: 'cut',
    endedAt: '2026-06-10',
    endReason: 'tension',
    createdAt: 200,
  },
];

const sessions: Session[] = [
  {
    id: 's1',
    stringJobId: 'j1',
    racquetId: 'r1',
    playedAt: '2026-06-05',
    minutes: 90,
    remark: 'Singles, hard court',
    createdAt: 300,
  },
];

describe('export builders', () => {
  it('buildJsonExport includes version, timestamp, and all collections', () => {
    const raw = buildJsonExport(profile, racquets, jobs, sessions, new Date('2026-06-15T00:00:00Z'));
    const parsed = JSON.parse(raw);
    expect(parsed.version).toBe(1);
    expect(parsed.exportedAt).toBe('2026-06-15T00:00:00.000Z');
    expect(parsed.profile.name).toBe('Alex');
    expect(parsed.racquets).toHaveLength(1);
    expect(parsed.stringJobs).toHaveLength(1);
    expect(parsed.sessions).toHaveLength(1);
  });

  it('buildStringJobsCsv escapes commas and quotes per RFC-4180', () => {
    const csv = buildStringJobsCsv(racquets, jobs);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Strung Date,Cut Date,Status,End Reason');
    expect(lines[0]).toContain('Gauge,Mains Gauge,Crosses Gauge');
    expect(lines[0]).toContain('Strung At,Notes');
    expect(lines[1]).toContain('Wilson Blade 98 16x19');
    expect(lines[1]).toContain('1.25 / 1.30 mm,1.25 mm,1.30 mm');
    expect(lines[1]).toContain('Bandung Sports');
    expect(lines[1]).toContain('Lost tension');
    expect(lines[1]).toContain('"Pre-stretched, ""crisp"" feel"');
  });

  it('buildSessionsCsv formats hours and escapes remarks', () => {
    const csv = buildSessionsCsv(racquets, jobs, sessions);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('Date,Racquet,String,Hours,Remark');
    expect(lines[1]).toBe('2026-06-05,Wilson Blade 98 16x19,Luxilon ALU Power / Wilson NXT,1.5,"Singles, hard court"');
  });
});
