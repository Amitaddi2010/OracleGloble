import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AboutUs } from './components/AboutUs';
import { AuthScreen } from './components/AuthScreen';
import { BirthDateForm } from './components/BirthDateForm';
import { CompareDates } from './components/CompareDates';
import { GlobeErrorBoundary } from './components/GlobeErrorBoundary';
import { IridescentBackdrop } from './components/IridescentBackdrop';
import { OracleGlobe2D } from './components/OracleGlobe2D';
import { OracleLogo } from './components/OracleLogo';
import { PlanetaryAtlas } from './components/PlanetaryAtlas';
import { PositivityDashboard } from './components/PositivityDashboard';
import { PosterExport } from './components/PosterExport';
import { ResearchEvidence } from './components/ResearchEvidence';
import { ScrollIndicator } from './components/ScrollIndicator';
import { SourceLedger } from './components/SourceLedger';
import { ThemePanel } from './components/ThemePanel';
import { TodayReadingCard } from './components/TodayReadingCard';
import { YourSigns, ZodiacStrip } from './components/Zodiac';
import { TraditionWeightsBar } from './components/TraditionWeightsBar';
import { CLASSICAL_PLANETS, getPlanetByWeekday } from './data/planets';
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
import { rankThemes } from './engine/ranking';
import type { Mood } from './engine/checkin';
import { birthTimeLabel } from './engine/birthTime';
import { decodePlace, encodePlace } from './data/places';
import type { BirthInput, ThemeKey, TraditionKey } from './engine/types';

// Lazy-split Three.js bundle so the hero & 2D fallback paint immediately
const OracleGlobe3D = React.lazy(() =>
  import('./components/OracleGlobe3D').then((m) => ({ default: m.OracleGlobe3D })),
);

const STORAGE_KEY = 'oracle-globe-local-v1';
const DEFAULT_BIRTH: BirthInput = { year: 1994, month: 5, day: 18 };
const WEIGHT_KEYS: TraditionKey[] = ['western', 'vedic', 'chinese', 'numerology', 'mayan', 'celtic'];
const NAV_SECTIONS = ['ephemeris', 'ranking', 'traditions', 'ritual', 'about', 'evidence', 'sources'] as const;

type AppView = 'landing' | 'auth' | 'dashboard';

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

function loadStoredState(): {
  birth: BirthInput;
  weights: Record<TraditionKey, number>;
} {
  const fromHash = parseHashState();
  if (fromHash.birth) {
    return {
      birth: fromHash.birth,
      weights: fromHash.weights ?? { ...DEFAULT_USER_WEIGHTS },
    };
  }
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
  const initial = useMemo(() => loadStoredState(), []);
  const hasExplicitHash = useMemo(() => typeof window !== 'undefined' && Boolean(parseHashState().birth), []);

  const [view, setView] = useState<AppView>('landing');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  // While a shared #d= link is open, edits must not be written to the signed-in profile
  const [isSharedView, setIsSharedView] = useState(hasExplicitHash);
  const [guestHabits, setGuestHabits] = useState<DailyHabitState>(() => emptyHabits());

  const [birthInput, setBirthInput] = useState<BirthInput>(initial.birth);
  const [userWeights, setUserWeights] = useState<Record<TraditionKey, number>>(initial.weights);
  const [selectedTheme, setSelectedTheme] = useState<ThemeKey | null>(null);
  const [weekdayIdx, setWeekdayIdx] = useState<number>(() => new Date().getDay());
  const [use2D, setUse2D] = useState(false);
  const [webglReason, setWebglReason] = useState<string | undefined>(undefined);
  const [activeNav, setActiveNav] = useState<string>('ephemeris');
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

  // Scroll-spy active section highlighter on Landing page
  useEffect(() => {
    if (view !== 'landing' || typeof IntersectionObserver === 'undefined') return;
    const els = NAV_SECTIONS.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveNav(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [view]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ birth: birthInput, weights: userWeights }),
      );
    } catch {
      // Ignore storage quota or private mode failures
    }
  }, [birthInput, userWeights]);

  const handleChangeBirth = useCallback((next: BirthInput) => {
    setBirthInput(next);
    if (currentUser && !isSharedView) {
      const updated = updateUserBirthInput(currentUser.id, next);
      if (updated) setCurrentUser(updated);
    }
  }, [currentUser, isSharedView]);

  const matches = useMemo(
    () => calculateAllTraditions(birthInput, userWeights),
    [birthInput, userWeights],
  );

  const rankedThemes = useMemo(
    () => rankThemes(matches, birthInput),
    [matches, birthInput],
  );

  const activeThemeKey = selectedTheme ?? rankedThemes[0].theme.key;
  const activePlanet = getPlanetByWeekday(weekdayIdx);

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
    setWebglReason('WebGL unavailable — showing the 2D celestial planisphere.');
  }, []);

  const scrollToSection = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);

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
    setAuthMode(mode);
    setView('auth');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const endSharedView = useCallback(() => {
    setIsSharedView(false);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const restoreOwnProfile = useCallback((user: UserProfile) => {
    endSharedView();
    setBirthInput(clampBirthInput(user.birthInput));
    setUserWeights(user.weights ? { ...DEFAULT_USER_WEIGHTS, ...user.weights } : { ...DEFAULT_USER_WEIGHTS });
    setSelectedTheme(null);
  }, [endSharedView]);

  // The dashboard is personal, so a signed-in user always sees their own data there
  const openDashboard = useCallback(() => {
    if (currentUser && isSharedView) restoreOwnProfile(currentUser);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentUser, isSharedView, restoreOwnProfile]);

  // problem 2: nothing personal may survive sign-out or account deletion
  const resetToAnonymous = useCallback(() => {
    endSharedView();
    setCurrentUser(null);
    setGuestHabits(emptyHabits());
    setSelectedTheme(null);
    setBirthInput(DEFAULT_BIRTH);
    setUserWeights({ ...DEFAULT_USER_WEIGHTS });
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [endSharedView]);

  const handleAuthSuccess = useCallback((user: UserProfile) => {
    setCurrentUser(user);
    restoreOwnProfile(user);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [restoreOwnProfile]);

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
      setView((v) => (v === 'landing' ? 'dashboard' : v));
    });
    return () => {
      cancelled = true;
    };
  }, [hasExplicitHash, restoreOwnProfile]);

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
    if (result.ok) resetToAnonymous();
    else setAccountNotice(result.error);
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

  const formattedBirthDate = new Date(
    Date.UTC(birthInput.year, birthInput.month - 1, birthInput.day),
  ).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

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
    <GlobeErrorBoundary fallback={globeFallback2D}>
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
    </GlobeErrorBoundary>
  );

  // Route 1: Sign In / Sign Up screen
  if (view === 'auth') {
    return (
      <div className={`monopo-shell${reducedMotion ? ' reduced-motion' : ''}`}>
        <AuthScreen
          initialMode={authMode}
          defaultBirth={birthInput}
          reducedMotion={reducedMotion}
          onSuccess={handleAuthSuccess}
          onGuestContinue={() => {
            setView('dashboard');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          onBackToLanding={() => {
            setView('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      </div>
    );
  }

  // Route 2: Authenticated / Guest Positivity Dashboard
  if (view === 'dashboard') {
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
          user={currentUser}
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
          onViewLanding={() => {
            setView('landing');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          globeNode={globeNode}
        />
      </div>
    );
  }

  // Route 3: Public Landing Page
  return (
    <div className={`monopo-shell${reducedMotion ? ' reduced-motion' : ''}`}>
      <a className="skip-link" href="#main-content">
        Skip to Oracle Globe content
      </a>

      <div className="sr-only" aria-live="polite">
        {`Top agreement theme for ${formattedBirthDate}: ${rankedThemes[0].theme.label} with index ${rankedThemes[0].score}.`}
      </div>

      {/* Full-bleed iridescent hero band with monochrome transparent top navigation */}
      <section className="hero-band" aria-label="Oracle Globe hero and 3D celestial sphere">
        <IridescentBackdrop reducedMotion={reducedMotion} />

        <header className="top-nav">
          <a href="#top" className="brand-mark" aria-label="Oracle Globe home">
            <OracleLogo size={22} showWordmark />
          </a>

          <div className="nav-modes" role="group" aria-label="Display mode">
            <button
              type="button"
              className={`nav-mode-link${!use2D ? ' is-active' : ''}`}
              aria-pressed={!use2D}
              onClick={() => {
                setWebglReason(undefined);
                setUse2D(false);
              }}
            >
              3D Globe
            </button>
            <button
              type="button"
              className={`nav-mode-link${use2D ? ' is-active' : ''}`}
              aria-pressed={use2D}
              onClick={() => setUse2D(true)}
            >
              2D Chart
            </button>
            <button
              type="button"
              className={`nav-mode-link${reducedMotion ? ' is-active' : ''}`}
              aria-pressed={reducedMotion}
              onClick={() => setReducedMotion((v) => !v)}
            >
              {reducedMotion ? 'Motion: Reduced' : 'Motion: On'}
            </button>
          </div>

          <nav className="nav-links" aria-label="Section navigation">
            {(['ephemeris', 'ranking', 'traditions', 'about', 'evidence'] as const).map((id) => (
              <a
                key={id}
                href={`#${id}`}
                className={`nav-link${activeNav === id ? ' is-current' : ''}`}
              >
                {id === 'ephemeris' ? 'DATE' : id.toUpperCase()}
              </a>
            ))}
            {currentUser ? (
              <button
                type="button"
                className="ghost-pill ghost-pill-dark nav-cta-pill"
                onClick={openDashboard}
              >
                Dashboard
              </button>
            ) : (
              <button
                type="button"
                className="ghost-pill ghost-pill-dark nav-cta-pill"
                onClick={() => openAuth('signin')}
              >
                Sign In
              </button>
            )}
          </nav>
        </header>

        <div id="top" className="hero-content">
          <div className="hero-meta-row">
            <span className="pill-tag pill-tag-dark">Fantasy Entertainment · Positive Reframing</span>
            <span className="hero-date-note">
              {formattedBirthDate}
              {birthInput.time ? ` · ${birthTimeLabel(birthInput)}` : ''}{currentUser ? '' : ' · Local on device'}
            </span>
          </div>

          {currentUser && isSharedView && (
            <p className="hero-date-note" role="status">
              Viewing a shared date. Changes here are not saved to your profile.{' '}
              <button type="button" className="solo-clear-btn" onClick={() => restoreOwnProfile(currentUser)}>
                Back to my date
              </button>
            </p>
          )}

          <div className="hero-stage-grid">
            <div className="hero-headline-col">
              <h1 className="hero-display">
                Oracle
                <br />
                Globe
              </h1>
              <p className="hero-whisper">
                Six traditions turned toward light — daily meditation, kindness, wholesome care, and positive perspective.
              </p>

              {/* Clear Landing -> Sign Up / Dashboard CTA flow */}
              <YourSigns birthInput={birthInput} />
              <div className="hero-cta-row">
                <button
                  type="button"
                  className="ghost-pill ghost-pill-dark is-active hero-primary-cta"
                  onClick={() => {
                    if (currentUser) {
                      openDashboard();
                    } else {
                      openAuth('signup');
                    }
                  }}
                >
                  {currentUser ? `Open Dashboard (${currentUser.name})` : 'Start Free · Sign Up'}
                </button>
                <button
                  type="button"
                  className="ghost-pill ghost-pill-dark hero-secondary-cta"
                  onClick={openDashboard}
                >
                  {currentUser ? 'View Daily Positivity' : 'Try Dashboard as Guest'}
                </button>
              </div>

              <div className="pillar-jump-bar" role="group" aria-label="Fly to theme pillar">
                {rankedThemes.map((rt) => (
                  <button
                    key={rt.theme.key}
                    type="button"
                    className={`ghost-pill ghost-pill-dark${activeThemeKey === rt.theme.key ? ' is-active' : ''}`}
                    onClick={() => setSelectedTheme(rt.theme.key)}
                  >
                    <span>#{rt.rank} {rt.theme.label}</span>
                    <span className="pill-score">{rt.score}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="hero-globe-col">{globeNode}</div>
          </div>

          <div className="hero-bottom-bar">
            <ScrollIndicator
              reducedMotion={reducedMotion}
              onClick={() => scrollToSection('ephemeris')}
            />
            <div className="hero-planet-rail" role="group" aria-label="Jump to classical planet ritual">
              {CLASSICAL_PLANETS.map((planet) => (
                <button
                  key={planet.id}
                  type="button"
                  className={`hero-planet-orb${weekdayIdx === planet.weekdayIndex ? ' is-active' : ''}`}
                  onClick={() => {
                    setWeekdayIdx(planet.weekdayIndex);
                    scrollToSection('ritual');
                  }}
                  title={`${planet.name} (${planet.sanskrit}) — ${planet.weekdayLabel}`}
                  aria-label={`${planet.name} (${planet.sanskrit}) ritual`}
                >
                  <img src={planet.image} alt="" aria-hidden="true" />
                </button>
              ))}
            </div>
            <span className="hero-focus-note">
              Focus — <strong>{rankedThemes.find((r) => r.theme.key === activeThemeKey)?.theme.label}</strong>
            </span>
          </div>
        </div>
      </section>

      <main id="main-content">
        {/* White paper band: Ephemeris Input + Compare + Export + Agreement Ranking */}
        <div className="band band-paper">
          <div className="container">
            <div id="ephemeris" className="band-block">
              <ZodiacStrip birthInput={birthInput} />
              <BirthDateForm
                value={birthInput}
                onChange={handleChangeBirth}
                onClearLocal={handleClearLocal}
                onApplyPreset={handleChangeBirth}
              />
              <PosterExport
                birthInput={birthInput}
                rankedThemes={rankedThemes}
                planet={activePlanet}
                shareUrlBuilder={shareUrlBuilder}
              />
              <CompareDates
                primaryInput={birthInput}
                primaryRanked={rankedThemes}
                userWeights={userWeights}
              />
            </div>

            <div id="ranking" className="band-block below-fold">
              <TodayReadingCard birthInput={birthInput} rankedBlueprint={rankedThemes} compact />
              <div className="ranking-spacer" />
              <ThemePanel
                rankedThemes={rankedThemes}
                selectedTheme={activeThemeKey}
                onSelectTheme={setSelectedTheme}
                reducedMotion={reducedMotion}
                showRitual={false}
                weekdayIdx={weekdayIdx}
                onChangeWeekday={setWeekdayIdx}
              />
            </div>
          </div>
        </div>

        {/* Inverted obsidian band: Six Traditions & Weight Controls + Seven Classical Planets */}
        <div id="traditions" className="band band-obsidian below-fold">
          <div className="container">
            <TraditionWeightsBar
              matches={matches}
              onAdjustWeight={handleAdjustWeight}
              onResetWeights={handleResetWeights}
            />
            <div id="planets" className="band-block-dark">
              <PlanetaryAtlas
                activeWeekday={weekdayIdx}
                onSelectWeekday={(idx) => {
                  setWeekdayIdx(idx);
                  scrollToSection('ritual');
                }}
              />
            </div>
          </div>
        </div>

        {/* White paper band: Daily Ritual + About Us + Empirical Notes + Source Ledger */}
        <div className="band band-paper below-fold">
          <div className="container">
            <div id="ritual" className="band-block">
              <ThemePanel
                rankedThemes={rankedThemes}
                selectedTheme={activeThemeKey}
                onSelectTheme={setSelectedTheme}
                reducedMotion={reducedMotion}
                showRanking={false}
                weekdayIdx={weekdayIdx}
                onChangeWeekday={setWeekdayIdx}
              />
            </div>

            <div id="about" className="band-block">
              <AboutUs />
            </div>

            <div id="evidence" className="band-block">
              <ResearchEvidence birthInput={birthInput} />
            </div>

            <div id="sources" className="band-block">
              <SourceLedger />
            </div>
          </div>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-col">
            <div className="footer-brand">
              <OracleLogo size={18} showWordmark />
            </div>
            <p>
              Fantasy entertainment &amp; positive reflection only. Never makes health,
              money, or death predictions. Scores measure weighted agreement, never accuracy.
            </p>
          </div>
          <div className="footer-col">
            <div className="footer-heading">Privacy</div>
            <p>
              Calculations run in your browser. Guest data stays on your device; if you create an
            account, your birth details, progress and journal are saved online.
            </p>
            <p>
              <a href="/privacy.html">Privacy policy</a> · <a href="/terms.html">Terms of use</a>
            </p>
          </div>
          <div className="footer-col">
            <div className="footer-heading">Typography &amp; System</div>
            <p>
              Set in Inter (Roobert substitute) &amp; Raleway accent. WebP-optimized imagery,
              offline PWA support, true ephemeris via astronomy-engine.
            </p>
          </div>
        </div>
        <div className="container footer-credit-bar">
          <span>Designed and developed by <strong>Amit Raj Saraswat</strong></span>
          <span>Oracle Globe · Fantasy Entertainment</span>
        </div>
      </footer>
    </div>
  );
}
