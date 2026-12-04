import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockSignInWithPopup,
  mockGetAdditionalUserInfo,
  mockSetDoc,
  mockDoc,
  mockSetCustomParameters,
} = vi.hoisted(() => ({
  mockSignInWithPopup: vi.fn(),
  mockGetAdditionalUserInfo: vi.fn(),
  mockSetDoc: vi.fn(() => Promise.resolve()),
  mockDoc: vi.fn((_db: unknown, col: string, id: string) => ({ col, id })),
  mockSetCustomParameters: vi.fn(),
}));

vi.mock('./firebase', () => ({
  auth: { currentUser: null },
  db: {},
}));

vi.mock('firebase/auth', () => {
  class GoogleAuthProvider {
    setCustomParameters = mockSetCustomParameters;
  }
  return {
    GoogleAuthProvider,
    createUserWithEmailAndPassword: vi.fn(),
    getAdditionalUserInfo: mockGetAdditionalUserInfo,
    onAuthStateChanged: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    signInWithEmailAndPassword: vi.fn(),
    signInWithPopup: mockSignInWithPopup,
    signOut: vi.fn(),
    updateProfile: vi.fn(),
  };
});

vi.mock('firebase/firestore', () => ({
  doc: mockDoc,
  setDoc: mockSetDoc,
}));

import { friendlyError, logInWithGoogle, user } from './auth';

describe('logInWithGoogle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    user.set(null);
  });

  it('creates initial profile for new Google users and sets user store', async () => {
    const fakeUser = { uid: 'u1', displayName: 'Steven', email: 'steven.tjg@gmail.com' };
    mockSignInWithPopup.mockResolvedValue({ user: fakeUser });
    mockGetAdditionalUserInfo.mockReturnValue({ isNewUser: true });

    await logInWithGoogle();

    expect(mockSetCustomParameters).toHaveBeenCalledWith({ prompt: 'select_account' });
    expect(mockSignInWithPopup).toHaveBeenCalledTimes(1);
    expect(mockDoc).toHaveBeenCalledWith({}, 'users', 'u1');
    expect(mockSetDoc).toHaveBeenCalledWith(
      { col: 'users', id: 'u1' },
      expect.objectContaining({
        name: 'Steven',
        email: 'steven.tjg@gmail.com',
        unit: 'lb',
      }),
      { merge: true },
    );
  });

  it('does not overwrite profile for returning Google users', async () => {
    const fakeUser = { uid: 'u2', displayName: 'Steven', email: 'steven.tjg@gmail.com' };
    mockSignInWithPopup.mockResolvedValue({ user: fakeUser });
    mockGetAdditionalUserInfo.mockReturnValue({ isNewUser: false });

    await logInWithGoogle();

    expect(mockSetDoc).not.toHaveBeenCalled();
  });
});

describe('friendlyError', () => {
  it('maps Google popup and provider configuration errors', () => {
    expect(friendlyError({ code: 'auth/popup-closed-by-user' })).toBe('Sign-in was cancelled.');
    expect(friendlyError({ code: 'auth/popup-blocked' })).toContain('Pop-up was blocked');
    expect(friendlyError({ code: 'auth/account-exists-with-different-credential' })).toContain('different sign-in method');
    expect(friendlyError({ code: 'auth/operation-not-allowed' })).toContain('Authentication > Sign-in method');
    expect(friendlyError({ code: 'auth/unauthorized-domain' })).toContain('Authorized domains');
  });
});
