import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OracleGlobe2D } from './components/OracleGlobe2D';
import { LandingPage } from './components/LandingPage';
import { PositivityDashboard } from './components/PositivityDashboard';
import {
  calculateAllTraditions,
  clampBirthInput,
  clampUserWeight,
  DEFAULT_USER_WEIGHTS,
} from './engine/astroCalc';
import {
  addUserJournalEntry,
  deleteAccount,
  deleteUserJournalEntry,
  emptyHabits,
  onSaveError,
  restoreSession,
  setUserCheckin,
  signOutUser,
  todayKey,
  toggleUserHabit,
  updateUserBirthInput,
  updateUserWeights,
  type DailyHabitState,
  type UserProfile,
} from './engine/auth';
import { clearGift, giftRoleFor, giftSeen, markGiftSeen, type GiftRole } from './gift/access';
import { rankThemes } from './engine/ranking';
import { parseRoute, routeHash, routeTitle, type DashTab, type Route } from './engine/route';
import { useToday } from './engine/useToday';
import type { Mood } from './engine/checkin';
import { decodePlace, encodePlace } from './data/places';
import type { BirthInput, ThemeKey, TraditionKey } from './engine/types';

// Lazy-split Three.js bundle so the hero & 2D fallback paint immediately
const OracleGlobe3D = React.lazy(() =>
  import('./components/OracleGlobe3D').then((m) => ({ default: m.OracleGlobe3D })),
);

// Private to two accounts, so nobody else downloads them
const GiftOpening = React.lazy(() => import('./gift/GiftOpening').then((m) => ({ default: m.GiftOpening })));
const Studio = React.lazy(() => import('./gift/Studio').then((m) => ({ default: m.Studio })));

const STORAGE_KEY = 'oracle-globe-local-v1';
const DEFAULT_BIRTH: BirthInput = { year: 1994, month: 5, day: 18 };
const WEIGHT_KEYS: TraditionKey[] = ['western', 'vedic', 'chinese', 'numerology', 'mayan', 'celtic'];

const PAGE_TITLE = document.title;

function parseHashState(): {
  birth?: BirthInput;
  weights?: Record<TraditionKey, number>;
} {
  try {
    const hash = window.location.hash.replace(/^#/, '');
    if (!hash || !hash.includes('d=')) return {};
    const params = new URLSearchParams(hash);
    const d = params.get('d');
    let birth: BirthInput | undefined;
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      const [y, m, day] = d.split('-').map(Number);
      const t = params.get('t');
      birth = clampBirthInput({
        year: y,
        month: m,
        day,
        time: t && /^\d{2}:\d{2}$/.test(t) ? t : undefined,
        place: decodePlace(params.get('p') ?? ''),
      });
    }
    let weights: Record<TraditionKey, number> | undefined;
    const w = params.get('w');
    if (w) {
      const parts = w.split(',').map(Number);
      if (parts.length === WEIGHT_KEYS.length && parts.every((n) => Number.isFinite(n))) {
        weights = { ...DEFAULT_USER_WEIGHTS };
        WEIGHT_KEYS.forEach((k, idx) => {
          weights![k] = clampUserWeight(parts[idx]);
        });
      }
    }
    return { birth, weights };
  } catch {
    return {};
  }
}

function hasStoredState(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/** This person's own details on this device, never a shared link's. */
function loadStoredState(): {
  birth: BirthInput;
  weights: Record<TraditionKey, number>;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { birth: DEFAULT_BIRTH, weights: { ...DEFAULT_USER_WEIGHTS } };
    const parsed = JSON.parse(raw) as Partial<{
      birth: BirthInput;
      weights: Record<TraditionKey, number>;
    }>;
    const birth = parsed.birth ? clampBirthInput(parsed.birth) : DEFAULT_BIRTH;
    if (parsed.birth?.time) birth.time = parsed.birth.time;
    const weights: Record<TraditionKey, number> = { ...DEFAULT_USER_WEIGHTS };
    if (parsed.weights) {
      WEIGHT_KEYS.forEach((k) => {
        if (typeof parsed.weights![k] === 'number') {
          weights[k] = clampUserWeight(parsed.weights![k]);
        }
      });
    }
    return { birth, weights };
  } catch {
    return { birth: DEFAULT_BIRTH, weights: { ...DEFAULT_USER_WEIGHTS } };
  }
}

export default function App() {
  const [initial] = useState(() => {
    const shared = parseHashState();
    const own = loadStoredState();
    return {
      birth: shared.birth ?? own.birth,
      weights: shared.birth ? (shared.weights ?? { ...DEFAULT_USER_WEIGHTS }) : own.weights,
      sharedHash: shared.birth ? window.location.hash : null,
      // Read before anything is written, so a first visit counts as having none
      hasOwn: hasStoredState(),
    };
  });
  const hasExplicitHash = initial.sharedHash !== null;

  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash) ?? { view: 'landing' });
  const { view } = route;
  const dashTab: DashTab = route.view === 'dashboard' ? route.tab : 'today';
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  // While a shared #d= link is open, nothing may be written over the person's own details
  const [isSharedView, setIsSharedView] = useState(hasExplicitHash);
  const [guestHabits, setGuestHabits] = useState<DailyHabitState>(() => emptyHabits());

  const [birthInput, setBirthInput] = useState<BirthInput>(initial.birth);
  const [userWeights, setUserWeights] = useState<Record<TraditionKey, number>>(initial.weights);
  const [selectedTheme, setSelectedTheme] = useState<ThemeKey | null>(null);
  const [weekdayIdx, setWeekdayIdx] = useState<number>(() => new Date().getDay());

  // A new day starts with a clean list and its own planet
  const today = useToday();
  const [shownDay, setShownDay] = useState(today);
  if (shownDay !== today) {
    setShownDay(today);
    setGuestHabits(emptyHabits());
    setWeekdayIdx(new Date().getDay());
  }

  const [use2D, setUse2D] = useState(false);
  const [webglReason, setWebglReason] = useState<string | undefined>(undefined);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (isSharedView) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ birth: birthInput, weights: userWeights }),
      );
    } catch {
      // Ignore storage quota or private mode failures
    }
  }, [birthInput, userWeights, isSharedView]);

  /** Opens a screen and gives it a place in the browser's history. */
  const navigate = useCallback((next: Route, replace = false) => {
    setRoute(next);
    const hash = routeHash(next);
    if (hash !== window.location.hash) {
      window.history[replace ? 'replaceState' : 'pushState'](null, '', `${window.location.pathname}${hash}`);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const endSharedView = useCallback(() => {
    setIsSharedView(false);
    if (parseHashState().birth) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  // Back, Forward, or an address typed into the same tab
  useEffect(() => {
    const onMove = () => {
      const { hash } = window.location;
      if (parseHashState().birth && !(isSharedView && hash === initial.sharedHash)) {
        // Another shared link: start again with it
        window.location.reload();
        return;
      }
      setRoute(parseRoute(hash) ?? { view: 'landing' });
    };
    window.addEventListener('popstate', onMove);
    return () => window.removeEventListener('popstate', onMove);
  }, [isSharedView, initial]);

  const handleChangeBirth = useCallback((next: BirthInput) => {
    setBirthInput(next);
    // With nothing of their own saved, typing a date makes it theirs
    if (isSharedView && !currentUser && !initial.hasOwn) endSharedView();
    if (currentUser && !isSharedView) {
      const updated = updateUserBirthInput(currentUser.id, next);
      if (updated) setCurrentUser(updated);
    }
  }, [currentUser, isSharedView, initial, endSharedView]);

  const matches = useMemo(
    () => calculateAllTraditions(birthInput, userWeights),
    [birthInput, userWeights],
  );

  const rankedThemes = useMemo(
    () => rankThemes(matches, birthInput),
    [matches, birthInput],
  );

  const activeThemeKey = selectedTheme ?? rankedThemes[0].theme.key;

  const handleAdjustWeight = useCallback((key: TraditionKey, delta: number) => {
    setUserWeights((prev) => {
      const next = {
        ...prev,
        [key]: clampUserWeight(prev[key] + delta),
      };
      if (currentUser && !isSharedView) {
        const updated = updateUserWeights(currentUser.id, next);
        if (updated) setCurrentUser(updated);
      }
      return next;
    });
  }, [currentUser, isSharedView]);

  const handleResetWeights = useCallback(() => {
    const reset = { ...DEFAULT_USER_WEIGHTS };
    setUserWeights(reset);
    if (currentUser && !isSharedView) {
      const updated = updateUserWeights(currentUser.id, reset);
      if (updated) setCurrentUser(updated);
    }
  }, [currentUser, isSharedView]);

  const handleClearLocal = useCallback(() => {
    setBirthInput(DEFAULT_BIRTH);
    setUserWeights({ ...DEFAULT_USER_WEIGHTS });
    setSelectedTheme(null);
    if (currentUser && !isSharedView) {
      const u1 = updateUserBirthInput(currentUser.id, DEFAULT_BIRTH);
      const u2 = updateUserWeights(currentUser.id, DEFAULT_USER_WEIGHTS);
      if (u2) setCurrentUser(u2);
      else if (u1) setCurrentUser(u1);
    }
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [currentUser, isSharedView]);

  const handleWebGLUnavailable = useCallback(() => {
    setUse2D(true);
    setWebglReason('This browser can’t show the 3D globe, so here is the flat chart.');
  }, []);

  const shareUrlBuilder = useCallback(() => {
    const d = `${birthInput.year}-${String(birthInput.month).padStart(2, '0')}-${String(birthInput.day).padStart(2, '0')}`;
    const params = new URLSearchParams();
    params.set('d', d);
    if (birthInput.time) params.set('t', birthInput.time);
    if (birthInput.place) params.set('p', encodePlace(birthInput.place));
    params.set('w', WEIGHT_KEYS.map((k) => userWeights[k]).join(','));
    return `${window.location.origin}${window.location.pathname}#${params.toString()}`;
  }, [birthInput, userWeights]);

  const openAuth = useCallback((mode: 'signin' | 'signup') => {
    navigate({ view: 'auth', mode });
  }, [navigate]);

  const restoreOwnProfile = useCallback((user: UserProfile) => {
    endSharedView();
    setBirthInput(clampBirthInput(user.birthInput));
    setUserWeights(user.weights ? { ...DEFAULT_USER_WEIGHTS, ...user.weights } : { ...DEFAULT_USER_WEIGHTS });
    setSelectedTheme(null);
  }, [endSharedView]);

  const restoreOwn = useCallback(() => {
    if (currentUser) {
      restoreOwnProfile(currentUser);
      return;
    }
    const own = loadStoredState();
    endSharedView();
    setBirthInput(own.birth);
    setUserWeights(own.weights);
    setSelectedTheme(null);
  }, [currentUser, restoreOwnProfile, endSharedView]);

  // The dashboard is personal, so people with details of their own always see those there
  const openDashboard = useCallback((tab: DashTab = 'today') => {
    if (isSharedView && (currentUser || initial.hasOwn)) restoreOwn();
    navigate({ view: 'dashboard', tab });
  }, [currentUser, isSharedView, initial, restoreOwn, navigate]);

  // problem 2: nothing personal may survive sign-out or account deletion
  const resetToAnonymous = useCallback(() => {
    endSharedView();
    setCurrentUser(null);
    setGuestHabits(emptyHabits());
    setSelectedTheme(null);
    setBirthInput(DEFAULT_BIRTH);
    setUserWeights({ ...DEFAULT_USER_WEIGHTS });
    navigate({ view: 'landing' }, true);
  }, [endSharedView, navigate]);

  const handleAuthSuccess = useCallback((user: UserProfile) => {
    setCurrentUser(user);
    restoreOwnProfile(user);
    // Replaces the sign-in page, so Back does not return to it
    navigate({ view: 'dashboard', tab: 'today' }, true);
  }, [restoreOwnProfile, navigate]);

  const handleSignOut = useCallback(() => {
    resetToAnonymous();
    signOutUser().catch(() => setAccountNotice('Could not sign out. Please try again.'));
  }, [resetToAnonymous]);

  // Returning signed-in users go to their dashboard, unless they opened a shared link
  useEffect(() => {
    onSaveError(setAccountNotice);
    let cancelled = false;
    restoreSession().then((user) => {
      if (cancelled || !user) return;
      setCurrentUser(user);
      if (hasExplicitHash) return;
      restoreOwnProfile(user);
      const here = parseRoute(window.location.hash);
      if (!here || here.view === 'auth') navigate({ view: 'dashboard', tab: 'today' }, true);
    });
    return () => {
      cancelled = true;
    };
  }, [hasExplicitHash, restoreOwnProfile, navigate]);

  const [giftRole, setGiftRole] = useState<GiftRole | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);

  // Without a studio, that address shows Today
  const pageTitle = routeTitle(view === 'studio' && !giftRole ? { view: 'dashboard', tab: 'today' } : route);
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · Oracle Globe` : PAGE_TITLE;
  }, [pageTitle]);

  const userId = currentUser?.id;
  const userEmail = currentUser?.email;
  useEffect(() => {
    setGiftRole(null);
    setGiftOpen(false);
    if (!userId || !userEmail) return;
    let cancelled = false;
    void giftRoleFor(userEmail).then((role) => {
      if (cancelled || !role) return;
      setGiftRole(role);
      setGiftOpen(!giftSeen(userId));
    });
    return () => {
      cancelled = true;
    };
  }, [userId, userEmail]);

  const closeGift = useCallback(() => {
    if (userId) markGiftSeen(userId);
    setGiftOpen(false);
  }, [userId]);

  const openStudio = useCallback(() => {
    closeGift();
    navigate({ view: 'studio' });
  }, [closeGift, navigate]);

  const handleSaveCheckin = useCallback((dateKey: string, mood: Mood) => {
    if (!currentUser) return;
    const updated = setUserCheckin(currentUser.id, dateKey, mood);
    if (updated) setCurrentUser(updated);
  }, [currentUser]);

  const handleDeleteJournal = useCallback((entryId: string) => {
    if (!currentUser) return;
    const updated = deleteUserJournalEntry(currentUser.id, entryId);
    if (updated) setCurrentUser(updated);
  }, [currentUser]);

  const handleDeleteAccount = useCallback(async () => {
    if (!currentUser) return;
    const result = await deleteAccount();
    if (result.ok) {
      clearGift(currentUser.id);
      resetToAnonymous();
    } else setAccountNotice(result.error);
  }, [currentUser, resetToAnonymous]);

  const handleToggleUserHabit = useCallback((key: keyof DailyHabitState) => {
    if (!currentUser) return;
    const updated = toggleUserHabit(currentUser.id, todayKey(), key);
    if (updated) setCurrentUser(updated);
  }, [currentUser]);

  const handleAddJournal = useCallback((thought: string, reframe: string, themeLabel: string) => {
    if (!currentUser) return;
    const updated = addUserJournalEntry(currentUser.id, { thought, reframe, themeLabel });
    if (updated) setCurrentUser(updated);
  }, [currentUser]);

  const globeFallback2D = (
    <OracleGlobe2D
      rankedThemes={rankedThemes}
      matches={matches}
      selectedTheme={activeThemeKey}
      onSelectTheme={setSelectedTheme}
      reason={webglReason}
    />
  );

  const globeNode = use2D ? (
    globeFallback2D
  ) : (
    <ErrorBoundary fallback={globeFallback2D}>
      <Suspense fallback={globeFallback2D}>
        <OracleGlobe3D
          rankedThemes={rankedThemes}
          matches={matches}
          selectedTheme={activeThemeKey}
          onSelectTheme={setSelectedTheme}
          reducedMotion={reducedMotion}
          onWebGLUnavailable={handleWebGLUnavailable}
        />
      </Suspense>
    </ErrorBoundary>
  );

  // Route 1: Sign In / Sign Up screen
  if (route.view === 'auth') {
    return (
      <div className={`monopo-shell${reducedMotion ? ' reduced-motion' : ''}`}>
        <AuthScreen
          key={route.mode}
          initialMode={route.mode}
          // Never offer a friend's shared date as this person's own
          defaultBirth={isSharedView ? loadStoredState().birth : birthInput}
          onSuccess={handleAuthSuccess}
          onGuestContinue={() => openDashboard()}
          onBackToLanding={() => navigate({ view: 'landing' })}
        />
      </div>
    );
  }

  // Private gift: shown on its own, in place of the page
  if (giftRole && giftOpen && (view === 'dashboard' || view === 'studio')) {
    return (
      <div className={`monopo-shell${reducedMotion ? ' reduced-motion' : ''}`}>
        <Suspense fallback={<div className="gift-wait" />}>
          <GiftOpening
            birthInput={birthInput}
            isPreview={giftRole === 'preview'}
            reducedMotion={reducedMotion}
            // A preview must not change the giver's own birth details
            onBirth={giftRole === 'recipient' ? handleChangeBirth : undefined}
            onOpenStudio={openStudio}
            onClose={closeGift}
          />
        </Suspense>
      </div>
    );
  }

  if (view === 'studio' && giftRole && currentUser) {
    return (
      <div className={`monopo-shell${reducedMotion ? ' reduced-motion' : ''}`}>
        <Suspense fallback={<div className="gift-wait" />}>
          <Studio
            userId={currentUser.id}
            onReplay={() => setGiftOpen(true)}
            onBack={() => openDashboard()}
          />
        </Suspense>
      </div>
    );
  }

  // Route 2: Authenticated / Guest Positivity Dashboard
  if (view === 'dashboard' || view === 'studio') {
    return (
      <div className={`monopo-shell${reducedMotion ? ' reduced-motion' : ''}`}>
        {accountNotice && (
          <div className="account-notice" role="alert">
            <span>{accountNotice}</span>
            <button type="button" className="solo-clear-btn" onClick={() => setAccountNotice(null)}>
              Dismiss
            </button>
          </div>
        )}
        <PositivityDashboard
          tab={dashTab}
          onChangeTab={(tab) => navigate({ view: 'dashboard', tab })}
          user={currentUser}
          onOpenStudio={giftRole ? openStudio : undefined}
          guestHabits={guestHabits}
          onToggleGuestHabit={(k) => setGuestHabits((prev) => ({ ...prev, [k]: !prev[k] }))}
          onToggleUserHabit={handleToggleUserHabit}
          onSaveCheckin={handleSaveCheckin}
          onAddJournal={handleAddJournal}
          onDeleteJournal={handleDeleteJournal}
          onDeleteAccount={handleDeleteAccount}
          birthInput={birthInput}
          onChangeBirth={handleChangeBirth}
          onClearLocal={handleClearLocal}
          matches={matches}
          rankedThemes={rankedThemes}
          selectedTheme={activeThemeKey}
          onSelectTheme={setSelectedTheme}
          userWeights={userWeights}
          onAdjustWeight={handleAdjustWeight}
          onResetWeights={handleResetWeights}
          weekdayIdx={weekdayIdx}
          onChangeWeekday={setWeekdayIdx}
          reducedMotion={reducedMotion}
          onToggleMotion={() => setReducedMotion((v) => !v)}
          shareUrlBuilder={shareUrlBuilder}
          onOpenAuth={openAuth}
          onSignOut={handleSignOut}
          onViewLanding={() => navigate({ view: 'landing' })}
          globeNode={globeNode}
        />
      </div>
    );
  }

  // Route 3: Public landing page
  return (
    <div className={`monopo-shell${reducedMotion ? ' reduced-motion' : ''}`}>
      <LandingPage
        userName={currentUser?.name ?? null}
        isSharedView={isSharedView}
        hasOwn={Boolean(currentUser) || initial.hasOwn}
        onLeaveSharedView={restoreOwn}
        birthInput={birthInput}
        onChangeBirth={handleChangeBirth}
        rankedThemes={rankedThemes}
        selectedTheme={activeThemeKey}
        onSelectTheme={setSelectedTheme}
        use2D={use2D}
        onUse2D={(flat) => {
          setWebglReason(undefined);
          setUse2D(flat);
        }}
        reducedMotion={reducedMotion}
        onToggleMotion={() => setReducedMotion((v) => !v)}
        globeNode={globeNode}
        onOpenApp={() => openDashboard()}
        onOpenEvidence={() => {
          openDashboard('research');
          // The section exists only once the dashboard has been drawn
          window.setTimeout(() => {
            const evidence = document.getElementById('evidence') as HTMLDetailsElement | null;
            if (!evidence) return;
            evidence.open = true;
            evidence.scrollIntoView();
          }, 100);
        }}
        onOpenAuth={openAuth}
      />
    </div>
  );
}
