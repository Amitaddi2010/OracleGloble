import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  auth: { currentUser: null as unknown, authStateReady: async () => {} },
  db: {},
  doc: (_db: unknown, collection: string, id: string) => `${collection}/${id}`,
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  deleteUser: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  GoogleAuthProvider: class {},
  sendPasswordResetEmail: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock('./firebase', () => api);

import * as auth from './auth';

const account = (signedInMsAgo = 0) => ({
  uid: 'u1',
  email: 'a@example.com',
  metadata: { lastSignInTime: new Date(Date.now() - signedInMsAgo).toUTCString() },
});
const details = {
  name: 'Asha',
  email: 'A@Example.com ',
  password: 'test-password',
  birthInput: { year: 1990, month: 1, day: 2 },
};

beforeEach(() => {
  vi.clearAllMocks();
  api.createUserWithEmailAndPassword.mockResolvedValue({ user: account() });
  api.setDoc.mockResolvedValue(undefined);
  api.updateDoc.mockResolvedValue(undefined);
  api.deleteDoc.mockResolvedValue(undefined);
  api.deleteUser.mockResolvedValue(undefined);
});

describe('accounts', () => {
  it('saves a new profile without the password or email', async () => {
    const result = await auth.signUp(details);
    expect(result.ok).toBe(true);
    const [path, data] = api.setDoc.mock.calls[0];
    expect(path).toBe('oracleGlobeUsers/u1');
    expect(Object.keys(data).sort()).toEqual(
      ['birthInput', 'checkins', 'createdAt', 'habitHistory', 'journal', 'name', 'weights'],
    );
    expect(JSON.stringify(data)).not.toMatch(/test-password|example\.com/i);
  });

  it('removes the sign-in again if the profile cannot be saved', async () => {
    api.setDoc.mockRejectedValue({ code: 'permission-denied' });
    const result = await auth.signUp(details);
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('security rules') });
    expect(api.deleteUser).toHaveBeenCalled();
  });

  it('updates one day at a time and reports a failed save', async () => {
    await auth.signUp(details);
    const failed = vi.fn();
    auth.onSaveError(failed);
    api.updateDoc.mockRejectedValue({ code: 'unavailable' });
    const next = auth.toggleUserHabit('u1', '2027-01-01', 'food');
    expect(next?.habitHistory['2027-01-01'].food).toBe(true);
    expect(Object.keys(api.updateDoc.mock.calls[0][1])).toEqual(['habitHistory.2027-01-01']);
    await vi.waitFor(() => expect(failed).toHaveBeenCalled());
  });

  it('will not delete anything without a recent sign-in', async () => {
    api.auth.currentUser = account(60 * 60_000);
    expect((await auth.deleteAccount()).ok).toBe(false);
    expect(api.deleteDoc).not.toHaveBeenCalled();
    api.auth.currentUser = account();
    expect((await auth.deleteAccount()).ok).toBe(true);
    expect(api.deleteDoc).toHaveBeenCalledWith('oracleGlobeUsers/u1');
  });

  it('creates a first Google profile with the entered birth details', async () => {
    api.signInWithPopup.mockResolvedValue({ user: { ...account(), displayName: 'Asha G' } });
    api.getDoc.mockResolvedValue({ exists: () => false });
    const result = await auth.signInWithGoogle(details.birthInput);
    expect(result).toMatchObject({ ok: true, user: { name: 'Asha G', birthInput: details.birthInput } });
  });

  it('says when the Google window closed early', async () => {
    api.signInWithPopup.mockRejectedValue({ code: 'auth/popup-closed-by-user' });
    const result = await auth.signInWithGoogle(details.birthInput);
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('closed') });
  });

  it('says when sign-in worked but the database refused', async () => {
    api.signInWithPopup.mockResolvedValue({ user: account() });
    api.getDoc.mockRejectedValue({ code: 'permission-denied' });
    const result = await auth.signInWithGoogle(details.birthInput);
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('(permission-denied)') });
  });

  it('does not reveal whether an email has an account', async () => {
    api.sendPasswordResetEmail.mockRejectedValue({ code: 'auth/user-not-found' });
    expect(await auth.sendPasswordReset('nobody@example.com')).toMatch(/^If an account exists/);
  });
});
