import { DEFAULT_USER_WEIGHTS } from './astroCalc';
import type { Mood } from './checkin';
import type { BirthInput, TraditionKey } from './types';

export interface JournalEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  createdAt: string;
  thought: string;
  reframe: string;
  themeLabel: string;
}

export interface DailyHabitState {
  meditation: boolean;
  food: boolean;
  helpOthers: boolean;
  animals: boolean;
  mindset: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  birthInput: BirthInput;
  weights?: Record<TraditionKey, number>;
  createdAt: string;
  /** Date key (YYYY-MM-DD) -> completed habit booleans */
  habitHistory: Record<string, DailyHabitState>;
  checkins: Record<string, Mood>;
  journal: JournalEntry[];
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function emptyHabits(): DailyHabitState {
  return { meditation: false, food: false, helpOthers: false, animals: false, mindset: false };
}

type Backend = typeof import('./firebase');
type AuthResult = { ok: true; user: UserProfile } | { ok: false; error: string };

const COLLECTION = 'oracleGlobeUsers';
const TIMEOUT_MS = 12_000;
/** Firebase asks for a fresh sign-in before an account can be deleted */
const RECENT_SIGN_IN_MS = 5 * 60_000;

let backend: Backend | null = null;
let current: UserProfile | null = null;
let reportSaveError: (message: string) => void = () => {};

async function load(): Promise<Backend> {
  backend ??= await import('./firebase');
  return backend;
}

/** Register where to show a message when a change could not be saved. */
export function onSaveError(handler: (message: string) => void): void {
  reportSaveError = handler;
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject({ code: 'timeout' }), TIMEOUT_MS);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function explain(error: unknown): string {
  switch ((error as { code?: string })?.code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect.';
    case 'auth/weak-password':
      return 'Please choose a longer password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not switched on for this app yet.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'The Google window closed before sign-in finished. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'Google sign-in is not allowed from this web address yet.';
    case 'auth/account-exists-with-different-credential':
      return 'This email already has an account. Sign in with your password.';
    case 'auth/network-request-failed':
    case 'unavailable':
    case 'timeout':
      return 'Could not reach the server. Check your connection and try again.';
    case 'permission-denied':
      return 'The database refused the request. Its security rules may not be published yet.';
    default:
      return `Something went wrong (${(error as { code?: string })?.code ?? 'unknown'}). Please try again.`;
  }
}

function toProfile(id: string, email: string, data: Partial<UserProfile>): UserProfile {
  return {
    id,
    email,
    name: data.name ?? (email.split('@')[0] || 'Friend'),
    birthInput: data.birthInput ?? { year: 1994, month: 5, day: 18 },
    weights: data.weights ?? { ...DEFAULT_USER_WEIGHTS },
    createdAt: data.createdAt ?? new Date().toISOString(),
    habitHistory: data.habitHistory ?? {},
    checkins: data.checkins ?? {},
    journal: data.journal ?? [],
  };
}

/** What is stored: never the password, and the email stays with the sign-in service. */
function toDocument(user: UserProfile) {
  const { id: _id, email: _email, ...data } = user;
  return data;
}

async function fetchProfile(
  api: Backend,
  uid: string,
  email: string,
  /** Used only when this person has no saved profile yet */
  defaults: Partial<UserProfile> = {},
): Promise<UserProfile> {
  const ref = api.doc(api.db, COLLECTION, uid);
  const snapshot = await withTimeout(api.getDoc(ref));
  if (snapshot.exists()) return toProfile(uid, email, snapshot.data() as Partial<UserProfile>);
  const fresh = toProfile(uid, email, defaults);
  await withTimeout(api.setDoc(ref, toDocument(fresh)));
  return fresh;
}

/** The person already signed in on this browser, if any. */
export async function restoreSession(): Promise<UserProfile | null> {
  try {
    const api = await load();
    await api.auth.authStateReady();
    const account = api.auth.currentUser;
    if (!account) return null;
    current = await fetchProfile(api, account.uid, account.email ?? '');
    return current;
  } catch (error) {
    reportSaveError(explain(error));
    return null;
  }
}

export async function signUp(params: {
  name: string;
  email: string;
  password: string;
  birthInput: BirthInput;
}): Promise<AuthResult> {
  const name = params.name.trim().slice(0, 80);
  const email = params.email.trim().toLowerCase();
  if (name.length < 2) return { ok: false, error: 'Please enter your name (at least 2 characters).' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (params.password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };

  try {
    const api = await load();
    const { user: account } = await api.createUserWithEmailAndPassword(api.auth, email, params.password);
    const profile = toProfile(account.uid, email, { name, birthInput: params.birthInput });
    try {
      await withTimeout(api.setDoc(api.doc(api.db, COLLECTION, account.uid), toDocument(profile)));
    } catch (error) {
      // Do not leave a sign-in with no saved profile behind
      await api.deleteUser(account).catch(() => {});
      return { ok: false, error: explain(error) };
    }
    current = profile;
    return { ok: true, user: profile };
  } catch (error) {
    return { ok: false, error: explain(error) };
  }
}

export async function signIn(params: { email: string; password: string }): Promise<AuthResult> {
  try {
    const api = await load();
    const { user: account } = await api.signInWithEmailAndPassword(
      api.auth, params.email.trim().toLowerCase(), params.password,
    );
    current = await fetchProfile(api, account.uid, account.email ?? '');
    return { ok: true, user: current };
  } catch (error) {
    return { ok: false, error: explain(error) };
  }
}

/** The sign-in worked but the database did not: say so, with the reason code. */
function profileError(error: unknown): string {
  console.error('Profile could not be loaded or saved', error);
  const code = (error as { code?: string })?.code ?? 'unknown';
  return `You are signed in, but your profile could not be opened (${code}). Check that the Firestore database exists and its security rules are published.`;
}

/** Signs in or signs up. */
export async function signInWithGoogle(birthInput: BirthInput): Promise<AuthResult> {
  try {
    const api = await load();
    const { user: account } = await api.signInWithPopup(api.auth, new api.GoogleAuthProvider());
    try {
      current = await fetchProfile(api, account.uid, account.email ?? '', {
        name: account.displayName?.slice(0, 80) || undefined,
        birthInput,
      });
    } catch (error) {
      return { ok: false, error: profileError(error) };
    }
    return { ok: true, user: current };
  } catch (error) {
    console.error('Google sign-in failed', error);
    return { ok: false, error: explain(error) };
  }
}

/** Returns the message to show. It never says whether the address has an account. */
export async function sendPasswordReset(email: string): Promise<string> {
  const address = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return 'Enter your email address first.';
  try {
    const api = await load();
    await api.sendPasswordResetEmail(api.auth, address);
  } catch (error) {
    if ((error as { code?: string })?.code !== 'auth/user-not-found') return explain(error);
  }
  return 'If an account exists for that email, a reset link is on its way.';
}

export async function signOutUser(): Promise<void> {
  current = null;
  const api = await load();
  await api.signOut(api.auth);
}

/** Show the change at once and save it in the background. */
function apply(
  userId: string,
  change: (user: UserProfile) => { next: UserProfile; fields: Record<string, unknown> },
): UserProfile | null {
  const api = backend;
  if (!api || !current || current.id !== userId) return null;
  const { next, fields } = change(current);
  current = next;
  api
    .updateDoc(api.doc(api.db, COLLECTION, userId), fields as never)
    .catch((error: unknown) => reportSaveError(explain(error)));
  return next;
}

export function toggleUserHabit(userId: string, dateKey: string, habitKey: keyof DailyHabitState) {
  return apply(userId, (user) => {
    const day = { ...(user.habitHistory[dateKey] ?? emptyHabits()) };
    day[habitKey] = !day[habitKey];
    return {
      next: { ...user, habitHistory: { ...user.habitHistory, [dateKey]: day } },
      fields: { [`habitHistory.${dateKey}`]: day },
    };
  });
}

export function setUserCheckin(userId: string, dateKey: string, mood: Mood) {
  return apply(userId, (user) => ({
    next: { ...user, checkins: { ...user.checkins, [dateKey]: mood } },
    fields: { [`checkins.${dateKey}`]: mood },
  }));
}

export function addUserJournalEntry(
  userId: string,
  entry: Omit<JournalEntry, 'id' | 'createdAt' | 'dateKey'>,
) {
  return apply(userId, (user) => {
    const journal = [
      {
        ...entry,
        thought: entry.thought.slice(0, 4000),
        id: `j-${Date.now()}`,
        dateKey: todayKey(),
        createdAt: new Date().toISOString(),
      },
      ...user.journal,
    ].slice(0, 40);
    return { next: { ...user, journal }, fields: { journal } };
  });
}

export function deleteUserJournalEntry(userId: string, entryId: string) {
  return apply(userId, (user) => {
    const journal = user.journal.filter((j) => j.id !== entryId);
    return { next: { ...user, journal }, fields: { journal } };
  });
}

export function updateUserBirthInput(userId: string, birthInput: BirthInput) {
  return apply(userId, (user) => ({ next: { ...user, birthInput }, fields: { birthInput } }));
}

export function updateUserWeights(userId: string, weights: Record<TraditionKey, number>) {
  return apply(userId, (user) => ({
    next: { ...user, weights: { ...weights } },
    fields: { weights: { ...weights } },
  }));
}

/** Removes the saved data and then the sign-in. */
export async function deleteAccount(): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const api = await load();
    const account = api.auth.currentUser;
    if (!account) return { ok: false, error: 'Please sign in again to delete your account.' };
    const signedInAt = Date.parse(account.metadata.lastSignInTime ?? '');
    if (!(Date.now() - signedInAt < RECENT_SIGN_IN_MS)) {
      return { ok: false, error: 'For your safety, sign out, sign in again, then delete the account.' };
    }
    await withTimeout(api.deleteDoc(api.doc(api.db, COLLECTION, account.uid)));
    await api.deleteUser(account);
    current = null;
    return { ok: true };
  } catch (error) {
    return { ok: false, error: explain(error) };
  }
}

/** Count days in the last 30 days with at least one kindness/mindset star lit (anti-streak!). */
export function getRecentConstellation(user: UserProfile, days = 30): Array<{
  dateKey: string;
  count: number;
  label: string;
}> {
  const result: Array<{ dateKey: string; count: number; label: string }> = [];
  const base = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const state = user.habitHistory[key];
    const count = state ? Object.values(state).filter(Boolean).length : 0;
    result.push({
      dateKey: key,
      count,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    });
  }
  return result;
}
