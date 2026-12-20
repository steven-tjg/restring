import { describe, expect, it } from 'vitest';
import { ADMIN_UID, isAdmin } from './admin';

describe('isAdmin', () => {
  it('returns true only for the configured admin UID', () => {
    expect(isAdmin(ADMIN_UID)).toBe(true);
    expect(isAdmin('EEYzpGZKpgPO7RdKJDJICPDlTeB3')).toBe(true);
    expect(isAdmin('someone-else')).toBe(false);
    expect(isAdmin('')).toBe(false);
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin(undefined)).toBe(false);
  });
});
