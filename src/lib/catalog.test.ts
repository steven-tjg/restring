import { describe, expect, it } from 'vitest';
import {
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
    expect(stringGauges('Toroline', 'O-Toro')).toEqual(['1.23 mm']);
    expect(stringGauges('Luxilon', 'Nope')).toEqual([]);
    expect(stringGauges('Nope', 'ALU Power')).toEqual([]);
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

  it('racquet title and nickname', () => {
    const r = { name: 'Match stick', brand: 'Wilson', model: 'Clash 100' };
    expect(racquetTitle(r)).toBe('Wilson Clash 100');
    expect(racquetNickname(r)).toBe('Match stick');
    expect(racquetNickname({ ...r, name: 'Wilson Clash 100' })).toBe('');
    expect(racquetTitle({ name: 'Old racquet', brand: '', model: '' })).toBe('Old racquet');
  });
});
