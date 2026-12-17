import { describe, expect, it } from 'vitest';
import {
  buildPublicProfile,
  canPrefillSetup,
  collectRacquetBrands,
  filterPlayers,
  formatTensionInUnit,
  playerInitials,
  publicProfileSignature,
  publicStringLabel,
  toPublicProfilePayload,
} from './community';
import type { PublicPlayerProfile, PublicStringSetup, Racquet, StringJob } from './types';

function makeRacquet(over: Partial<Racquet> = {}): Racquet {
  return {
    id: 'r1',
    name: 'Wilson Blade 98 16x19',
    brand: 'Wilson',
    model: 'Blade 98 16x19',
    activeStringJobId: 'j1',
    createdAt: 1000,
    ...over,
  };
}

function makeJob(over: Partial<StringJob> = {}): StringJob {
  return {
    id: 'j1',
    racquetId: 'r1',
    setup: 'full',
    mainsType: 'poly',
    crossesType: 'poly',
    mainsBrand: 'Luxilon',
    mainsModel: 'ALU Power',
    crossesBrand: 'Luxilon',
    crossesModel: 'ALU Power',
    mainsName: 'Luxilon ALU Power',
    crossesName: 'Luxilon ALU Power',
    gauge: '1.25 mm',
    tensionMain: 52,
    tensionCross: 50,
    unit: 'lb',
    strungAt: '2026-06-10',
    cost: 35,
    notes: 'Pre-stretched 10%',
    playedMinutes: 420,
    status: 'active',
    endedAt: null,
    createdAt: 2000,
    ...over,
  };
}

function makePublicString(over: Partial<PublicStringSetup> = {}): PublicStringSetup {
  return {
    setup: 'full',
    mainsType: 'poly',
    crossesType: 'poly',
    mainsBrand: 'Luxilon',
    mainsModel: 'ALU Power',
    crossesBrand: 'Luxilon',
    crossesModel: 'ALU Power',
    mainsName: 'Luxilon ALU Power',
    crossesName: 'Luxilon ALU Power',
    gauge: '1.25 mm',
    tensionMain: 52,
    tensionCross: 50,
    unit: 'lb',
    strungAt: '2026-06-10',
    notes: '',
    ...over,
  };
}

describe('buildPublicProfile', () => {
  it('sanitizes private fields and keeps only active string jobs', () => {
    const r1 = makeRacquet({ id: 'r1', activeStringJobId: 'j1' });
    const r2 = makeRacquet({
      id: 'r2',
      name: 'Backup',
      brand: 'Yonex',
      model: 'EZONE 98',
      activeStringJobId: null,
    });
    const activeJob = makeJob({
      id: 'j1',
      racquetId: 'r1',
      setup: 'hybrid',
      crossesBrand: 'Toroline',
      crossesModel: 'Wasabi X',
      crossesName: 'Toroline Wasabi X',
      gauge: '1.25 / 1.23 mm',
      gaugeMain: '1.25 mm',
      gaugeCross: '1.23 mm',
      cost: 40,
      stringer: 'Bandung Sports',
      playedMinutes: 600,
    });
    const pastJob = makeJob({
      id: 'j2',
      racquetId: 'r2',
      status: 'cut',
      endedAt: '2026-06-01',
      endReason: 'worn',
    });

    const pub = buildPublicProfile(
      'uid-1',
      { name: '  Alex Chen ', playStyle: ' All-court ', ratingSystem: 'ntrp', skillRating: '4.0' },
      [r1, r2],
      [activeJob, pastJob],
      123456,
    );

    expect(pub.id).toBe('uid-1');
    expect(pub.displayName).toBe('Alex Chen');
    expect(pub.playStyle).toBe('All-court');
    expect(pub.ratingSystem).toBe('ntrp');
    expect(pub.skillRating).toBe('4.0');
    expect(pub.updatedAt).toBe(123456);
    expect(pub.racquets).toHaveLength(2);
    expect(pub.racquets[0].string?.mainsName).toBe('Luxilon ALU Power');
    expect(pub.racquets[0].string?.gauge).toBe('1.25 / 1.23 mm');
    expect(pub.racquets[0].string?.gaugeMain).toBe('1.25 mm');
    expect(pub.racquets[0].string?.gaugeCross).toBe('1.23 mm');
    expect(pub.racquets[0].string?.notes).toBe('Pre-stretched 10%');
    expect(pub.racquets[1].string).toBeNull();

    // Ensure private fields and undefined are never present in payload
    const payload = toPublicProfilePayload(pub);
    const json = JSON.stringify(payload);
    expect(json).not.toContain('cost');
    expect(json).not.toContain('playedMinutes');
    expect(json).not.toContain('email');
    expect(json).not.toContain('stringer');
    expect(json).not.toContain('Bandung Sports');
    expect('id' in payload).toBe(false);
    expect(pub.racquets[0].string?.mainsBrand).toBe('Luxilon');
  });

  it('produces an identical signature regardless of updatedAt', () => {
    const a = buildPublicProfile('u1', { name: 'Sam' }, [makeRacquet()], [makeJob()], 1000);
    const b = buildPublicProfile('u1', { name: 'Sam' }, [makeRacquet()], [makeJob()], 9999);
    expect(publicProfileSignature(a)).toBe(publicProfileSignature(b));
    expect(a.ratingSystem).toBeNull();
    expect(a.skillRating).toBe('');
  });

  it('clears mismatched or incomplete skill ratings when building public profiles', () => {
    const invalid = buildPublicProfile(
      'u2',
      { name: 'Rina', ratingSystem: 'ntrp', skillRating: '12.0' },
      [],
      [],
      5000,
    );
    expect(invalid.ratingSystem).toBeNull();
    expect(invalid.skillRating).toBe('');
  });
});

describe('formatTensionInUnit', () => {
  it('keeps tension when units match and converts cleanly when they differ', () => {
    const setup = makePublicString({ tensionMain: 52, tensionCross: 50, unit: 'lb' });
    expect(formatTensionInUnit(setup, 'lb')).toBe('52 / 50 lb');
    expect(formatTensionInUnit(setup, 'kg')).toBe('23.5 / 22.5 kg');

    const kgSetup = makePublicString({ tensionMain: 24, tensionCross: 24, unit: 'kg' });
    expect(formatTensionInUnit(kgSetup, 'kg')).toBe('24 kg');
    expect(formatTensionInUnit(kgSetup, 'lb')).toBe('53 lb');

    const empty = makePublicString({ tensionMain: null, tensionCross: null, unit: 'lb' });
    expect(formatTensionInUnit(empty, 'kg')).toBe('–');
  });
});

describe('canPrefillSetup & publicStringLabel', () => {
  it('validates catalog-backed setups and rejects legacy free-text ones', () => {
    expect(canPrefillSetup(makePublicString())).toBe(true);
    expect(
      canPrefillSetup(
        makePublicString({
          setup: 'hybrid',
          mainsBrand: 'Babolat',
          mainsModel: 'RPM Blast',
          mainsType: 'poly',
          crossesBrand: 'Babolat',
          crossesModel: 'VS Touch',
          crossesType: 'natural',
        }),
      ),
    ).toBe(true);
    expect(canPrefillSetup(makePublicString({ mainsBrand: '', mainsModel: '' }))).toBe(false);
    expect(
      canPrefillSetup(
        makePublicString({
          setup: 'hybrid',
          crossesBrand: 'UnknownBrand',
          crossesModel: 'Mystery',
        }),
      ),
    ).toBe(false);
  });

  it('formats full and hybrid type labels', () => {
    expect(publicStringLabel(makePublicString({ setup: 'full', mainsType: 'poly' }))).toBe('Poly');
    expect(
      publicStringLabel(
        makePublicString({ setup: 'hybrid', mainsType: 'poly', crossesType: 'natural' }),
      ),
    ).toBe('Poly / Gut');
  });
});

describe('filterPlayers & collectRacquetBrands', () => {
  const players: PublicPlayerProfile[] = [
    {
      id: 'p1',
      displayName: 'Maya Lin',
      playStyle: 'Heavy topspin',
      ratingSystem: 'ntrp',
      skillRating: '4.0',
      updatedAt: 200,
      racquets: [
        {
          id: 'r1',
          name: 'Babolat Pure Aero 98',
          brand: 'Babolat',
          model: 'Pure Aero 98',
          string: makePublicString({
            mainsBrand: 'Babolat',
            mainsModel: 'RPM Blast',
            mainsName: 'Babolat RPM Blast',
            mainsType: 'poly',
          }),
        },
        {
          id: 'r2',
          name: 'Yonex EZONE 98',
          brand: 'Yonex',
          model: 'EZONE 98',
          string: makePublicString({
            setup: 'hybrid',
            mainsBrand: 'Yonex',
            mainsModel: 'Poly Tour Pro',
            mainsName: 'Yonex Poly Tour Pro',
            mainsType: 'poly',
            crossesBrand: 'Wilson',
            crossesModel: 'NXT',
            crossesName: 'Wilson NXT',
            crossesType: 'multi',
          }),
        },
      ],
    },
    {
      id: 'p2',
      displayName: 'David Park',
      playStyle: 'Serve & volley',
      ratingSystem: 'utr',
      skillRating: '6.5',
      updatedAt: 100,
      racquets: [
        {
          id: 'r3',
          name: 'Wilson Pro Staff 97',
          brand: 'Wilson',
          model: 'Pro Staff 97',
          string: makePublicString({
            mainsBrand: 'Tecnifibre',
            mainsModel: 'X-One Biphase',
            mainsName: 'Tecnifibre X-One Biphase',
            mainsType: 'multi',
            crossesType: 'multi',
          }),
        },
      ],
    },
  ];

  it('collects unique sorted racquet brands', () => {
    expect(collectRacquetBrands(players)).toEqual(['Babolat', 'Wilson', 'Yonex']);
  });

  it('filters by query across player name, play style, skill rating, racquet, and string', () => {
    expect(filterPlayers(players, { query: 'maya', stringFilter: 'all', brandFilter: '' })).toHaveLength(1);
    expect(filterPlayers(players, { query: 'volley', stringFilter: 'all', brandFilter: '' })[0].id).toBe('p2');
    expect(filterPlayers(players, { query: 'ntrp 4.0', stringFilter: 'all', brandFilter: '' })[0].id).toBe('p1');
    expect(filterPlayers(players, { query: 'utr 6.5', stringFilter: 'all', brandFilter: '' })[0].id).toBe('p2');

    const byString = filterPlayers(players, { query: 'rpm blast', stringFilter: 'all', brandFilter: '' });
    expect(byString).toHaveLength(1);
    expect(byString[0].racquets).toHaveLength(1);
    expect(byString[0].racquets[0].id).toBe('r1');
  });

  it('filters by string type, hybrid, and racquet brand', () => {
    const hybrids = filterPlayers(players, { query: '', stringFilter: 'hybrid', brandFilter: '' });
    expect(hybrids).toHaveLength(1);
    expect(hybrids[0].racquets.map((r) => r.id)).toEqual(['r2']);

    const multis = filterPlayers(players, { query: '', stringFilter: 'multi', brandFilter: '' });
    expect(multis).toHaveLength(2);
    expect(multis[0].racquets.map((r) => r.id)).toEqual(['r2']);
    expect(multis[1].racquets.map((r) => r.id)).toEqual(['r3']);

    const wilsonOnly = filterPlayers(players, { query: '', stringFilter: 'all', brandFilter: 'Wilson' });
    expect(wilsonOnly).toHaveLength(1);
    expect(wilsonOnly[0].id).toBe('p2');
  });
});

describe('playerInitials', () => {
  it('computes clean 1-2 character initials', () => {
    expect(playerInitials('Maya Lin')).toBe('ML');
    expect(playerInitials('Rafael Nadal Parera')).toBe('RP');
    expect(playerInitials('Carlos')).toBe('CA');
    expect(playerInitials('   ')).toBe('?');
  });
});
