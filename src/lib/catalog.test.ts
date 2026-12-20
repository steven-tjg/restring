import { describe, expect, it } from 'vitest';
import {
  HYBRID_PACKS,
  RACQUET_CATALOG,
  STRING_CATALOG,
  racquetModels,
  racquetNickname,
  racquetTitle,
  stringBrandsForType,
  stringGauges,
  stringModelsByType,
  stringModelsForType,
  stringTypeOf,
  withCurrent,
} from './catalog';

const TYPES = ['poly', 'syngut', 'multi', 'natural'];

describe('catalog', () => {
  it('every racquet brand has models, no duplicates', () => {
    for (const [brand, models] of Object.entries(RACQUET_CATALOG)) {
      expect(models.length, brand).toBeGreaterThan(0);
      expect(new Set(models).size, brand).toBe(models.length);
    }
  });

  it('every string model has a valid type and non-empty gauges, no duplicates', () => {
    for (const [brand, models] of Object.entries(STRING_CATALOG)) {
      expect(models.length, brand).toBeGreaterThan(0);
      expect(new Set(models.map((m) => m.model)).size, brand).toBe(models.length);
      for (const m of models) {
        expect(TYPES, `${brand} ${m.model}`).toContain(m.type);
        expect(m.gauges.length, `${brand} ${m.model} gauges`).toBeGreaterThan(0);
        expect(new Set(m.gauges).size, `${brand} ${m.model} duplicate gauge`).toBe(m.gauges.length);
      }
    }
  });

  it('stringGauges resolves gauges for known models, or empty when unknown', () => {
    expect(stringGauges('Restring', 'Zero')).toEqual(['1.23 mm', '1.28 mm']);
    expect(stringGauges('Solinco', 'Confidential Soft')).toEqual([
      '1.15 mm',
      '1.20 mm',
      '1.25 mm',
      '1.30 mm',
    ]);
    expect(stringGauges('Solinco', 'Hyper-G Diamond Rough')).toEqual(['1.20 mm']);
    expect(stringGauges('Toroline', 'O-Toro')).toEqual(['1.23 mm']);
    expect(stringGauges('Luxilon', 'Nope')).toEqual([]);
    expect(stringGauges('Nope', 'ALU Power')).toEqual([]);
  });

  it('excludes non-strings and stray racquet generation suffixes', () => {
    const babolatStrings = stringModelsForType('Babolat').map((m) => m.model);
    expect(babolatStrings).not.toContain('Syntec Pro');
    expect(babolatStrings).not.toContain('Syntec Team');
    expect(babolatStrings).not.toContain('Tonic + Ball Feel');

    const dunlopPoly = stringModelsForType('Dunlop', 'poly').map((m) => m.model);
    expect(dunlopPoly).toContain('Explosive Spin');
    expect(stringModelsForType('Dunlop', 'multi').map((m) => m.model)).not.toContain('Explosive');

    const wilson = racquetModels('Wilson');
    expect(wilson).toContain('Clash 100');
    expect(wilson).not.toContain('Clash 100 v2');
    expect(wilson).not.toContain('Pro Staff 97 v14');
    expect(wilson).not.toContain('Blade 98 v9');
    expect(wilson).toContain('Tour Yayuk Basuki');
    expect(wilson).toContain('Profile Tour');
  });

  it('stringTypeOf resolves the type, or null when unknown', () => {
    expect(stringTypeOf('Luxilon', 'ALU Power')).toBe('poly');
    expect(stringTypeOf('Wilson', 'Natural Gut')).toBe('natural');
    expect(stringTypeOf('Luxilon', 'Nope')).toBeNull();
    expect(stringTypeOf('Nope', 'ALU Power')).toBeNull();
  });

  it('racquetModels is empty for unknown brand and sorted alphabetically', () => {
    expect(racquetModels('Nope')).toEqual([]);
    const wilson = racquetModels('Wilson');
    expect(wilson).toContain('Clash 100');
    expect(wilson).toEqual([...wilson].sort((a, b) => a.localeCompare(b)));
  });

  it('stringModelsByType groups models by type and sorts within each group', () => {
    expect(stringModelsByType('Nope')).toEqual([]);
    const groups = stringModelsByType('Babolat');
    expect(groups.map((g) => g.type)).toEqual(['poly', 'syngut', 'multi', 'natural']);
    for (const g of groups) {
      const names = g.models.map((m) => m.model);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    }
  });

  it('stringBrandsForType and stringModelsForType filter by category', () => {
    const natBrands = stringBrandsForType('natural');
    expect(natBrands).toEqual(['Luxilon', 'Babolat', 'Wilson', 'Tecnifibre']);

    const babolatNat = stringModelsForType('Babolat', 'natural').map((m) => m.model);
    expect(babolatNat).toEqual(['Touch Tonic', 'VS Touch']);
    expect(stringModelsForType('Toroline', 'natural')).toEqual([]);
  });

  it('withCurrent keeps a saved value that is not in the catalog', () => {
    expect(withCurrent(['A', 'B'], 'C')).toEqual(['C', 'A', 'B']);
    expect(withCurrent(['A', 'B'], 'A')).toEqual(['A', 'B']);
    expect(withCurrent(['A'], '')).toEqual(['A']);
  });

  it('every hybrid pack has a unique id and references valid catalog models and gauges', () => {
    const ids = new Set<string>();
    for (const pack of HYBRID_PACKS) {
      expect(ids.has(pack.id), `duplicate pack id ${pack.id}`).toBe(false);
      ids.add(pack.id);
      for (const side of [pack.mains, pack.crosses]) {
        expect(stringTypeOf(side.brand, side.model), `${pack.id}: ${side.brand} ${side.model}`).not.toBeNull();
        if (side.gauge) {
          expect(stringGauges(side.brand, side.model), `${pack.id}: ${side.model} gauge`).toContain(side.gauge);
        }
      }
    }
  });

  it('racquet title and nickname', () => {
    const r = { name: 'Match stick', brand: 'Wilson', model: 'Clash 100' };
    expect(racquetTitle(r)).toBe('Wilson Clash 100');
    expect(racquetNickname(r)).toBe('Match stick');
    expect(racquetNickname({ ...r, name: 'Wilson Clash 100' })).toBe('');
    expect(racquetTitle({ name: 'Old racquet', brand: '', model: '' })).toBe('Old racquet');
  });
});
