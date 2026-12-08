import { describe, expect, it } from 'vitest';
import pkg from '../../package.json' with { type: 'json' };
import { APP_VERSION } from './version';

describe('app version', () => {
  it('matches package.json and uses semantic versioning', () => {
    expect(APP_VERSION).toBe(pkg.version);
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
