import React, { useMemo, useState } from 'react';
import positivityRaw from '../data/positivity.json';
import { getPlanetByWeekday } from '../data/planets';
import {
  emptyHabits,
  getRecentConstellation,
  type DailyHabitState,
  type UserProfile,
} from '../engine/auth';
import { CRISIS_SUPPORT_MESSAGE, isCrisisMessage } from '../engine/crisis';
import type { BirthInput, MatchedTraditionResult, RankedThemeResult, ThemeKey, TraditionKey } from '../engine/types';
import type { DashTab } from '../engine/route';
import { useToday } from '../engine/useToday';
import { BirthDateForm } from './BirthDateForm';
import { birthTimeLabel } from '../engine/birthTime';
import { CompareDates } from './CompareDates';
import { CrashScreen } from './CrashScreen';
import { Dasha } from './Dasha';
import { ErrorBoundary } from './ErrorBoundary';
import { computeDailyReading } from '../engine/dailyGuidance';
import { Kundli } from './Kundli';
import { MoonDisc } from './MoonDisc';
import { OracleLogo } from './OracleLogo';
import { PlanetaryAtlas } from './PlanetaryAtlas';
import { PosterExport } from './PosterExport';
import { ResearchEvidence } from './ResearchEvidence';
import { SuryaLagnaWheel } from './SuryaLagnaWheel';
import { SkyBackdrop } from './SkyBackdrop';
import { SourceLedger } from './SourceLedger';
import { ThemePanel } from './ThemePanel';
import { TodayScreen } from './TodayScreen';
import { YourSigns, ZodiacStrip } from './Zodiac';
import type { Mood } from '../engine/checkin';
import { TraditionWeightsBar } from './TraditionWeightsBar';

interface PositivityData {
  disclaimer: string;
  animalSafetyNote: string;
  themeReframes: Record<ThemeKey, {
    quietMotif: string;
    positiveLens: string;
    mindsetTweak: string;
    encouragement: string;
  }>;
  weekdayCare: Array<{
    weekdayIndex: number;
    dayName: string;
    foodTip: string;
    helpOthers: string;
    animalCare: string;
    mindsetTip: string;
    meditationTip: string;
  }>;
  reframerResponses: string[];
}

const POSITIVITY = positivityRaw as PositivityData;

interface PositivityDashboardProps {
  tab: DashTab;
  onChangeTab: (tab: DashTab) => void;
  user: UserProfile | null; // null = Guest session
  onOpenStudio?: () => void;
  guestHabits: DailyHabitState;
  onToggleGuestHabit: (key: keyof DailyHabitState) => void;
  onToggleUserHabit: (key: keyof DailyHabitState) => void;
  onSaveCheckin: (dateKey: string, mood: Mood) => void;
  onAddJournal: (thought: string, reframe: string, themeLabel: string) => void;
  onDeleteJournal: (entryId: string) => void;
  onDeleteAccount: () => void;
  birthInput: BirthInput;
  onChangeBirth: (next: BirthInput) => void;
  onClearLocal: () => void;
  matches: MatchedTraditionResult[];
  rankedThemes: RankedThemeResult[];
  selectedTheme: ThemeKey;
  onSelectTheme: (key: ThemeKey) => void;
  userWeights: Record<TraditionKey, number>;
  onAdjustWeight: (key: TraditionKey, delta: number) => void;
  onResetWeights: () => void;
  weekdayIdx: number;
  onChangeWeekday: (idx: number) => void;
  reducedMotion: boolean;
  onToggleMotion: () => void;
  shareUrlBuilder: () => string;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
  onViewLanding: () => void;
  globeNode: React.ReactNode;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const TABS: Array<{ id: DashTab; label: string; title: string; icon: string }> = [
  { id: 'today', label: 'Today', title: 'Today', icon: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M4.5 9.5l2 2M19.5 9.5l-2 2' },
  { id: 'atlas', label: 'Globe', title: 'Your globe', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18' },
  { id: 'traditions', label: 'Signs', title: 'Your six signs', icon: 'M12 3l7.800 4.500v9L12 21l-7.800-4.500v-9ZM12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9' },
  { id: 'research', label: 'Chart', title: 'Your birth chart', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 3v6M12 15v6M3 12h6M15 12h6' },
  { id: 'tools', label: 'You', title: 'Your details', icon: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c0-4 3.500-6 8-6s8 2 8 6' },
];

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const PositivityDashboard: React.FC<PositivityDashboardProps> = ({
  user,
  guestHabits,
  onToggleGuestHabit,
  onToggleUserHabit,
  onSaveCheckin,
  onAddJournal,
  onDeleteJournal,
  onDeleteAccount,
  birthInput,
  onChangeBirth,
  onClearLocal,
  matches,
  rankedThemes,
  selectedTheme,
  onSelectTheme,
  userWeights,
  onAdjustWeight,
  onResetWeights,
  weekdayIdx,
  onChangeWeekday,
  reducedMotion,
  onToggleMotion,
  shareUrlBuilder,
  onOpenAuth,
  onSignOut,
  onViewLanding,
  globeNode,
  tab,
  onChangeTab,
  onOpenStudio,
}) => {
  const [thought, setThought] = useState('');
  const [lastReframe, setLastReframe] = useState<string | null>(null);
  const [selectedStarIdx, setSelectedStarIdx] = useState<number>(29);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const today = useToday();
  // Always pin "Today & Positivity" checklist to the actual calendar day (never drifts when browsing other planets!)
  const realTodayWeekday = new Date().getDay();
  const todayPlanet = getPlanetByWeekday(realTodayWeekday);
  const topTheme = rankedThemes[0];
  const quietestTheme = rankedThemes[rankedThemes.length - 1];
  const positiveReframe = POSITIVITY.themeReframes[quietestTheme.theme.key];

  const todayHabits: DailyHabitState = user
    ? (user.habitHistory[today] ?? emptyHabits())
    : guestHabits;

  const toggleHabit = (key: keyof DailyHabitState) => {
    if (user) onToggleUserHabit(key);
    else onToggleGuestHabit(key);
  };

  const completedCount = Object.values(todayHabits).filter(Boolean).length;

  const constellation = useMemo(() => {
    if (user) return getRecentConstellation(user, 30);
    // Guest preview shows today lit gently
    const arr = Array.from({ length: 30 }, (_, i) => ({
      dateKey: `g-${i}`,
      count: i === 29 ? completedCount : 0,
      label: i === 29 ? 'Today' : `Day ${i + 1}`,
    }));
    return arr;
  }, [user, completedCount, today]);

  const starsLit = constellation.filter((d) => d.count > 0).length;

  const selectedStar = constellation[selectedStarIdx] ?? constellation[constellation.length - 1];

  const handleReframeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = thought.trim();
    if (!cleaned) return;
    if (isCrisisMessage(cleaned)) {
      // No reframing or theme "lens" here: show where to get real help
      setLastReframe(CRISIS_SUPPORT_MESSAGE);
      if (user) onAddJournal(cleaned, CRISIS_SUPPORT_MESSAGE, 'Support');
      setThought('');
      return;
    }
    const lower = cleaned.toLowerCase();
    let contextual = POSITIVITY.reframerResponses[0];
    if (/(work|job|boss|career|office|exam|study|deadline)/.test(lower)) {
      contextual =
        'Effort invested with honesty never goes wasted. Shrink the mountain into one calm 15-minute step, take a slow exhale, and remind yourself you are doing great work.';
    } else if (/(friend|family|partner|alone|lonely|love|relationship|argument)/.test(lower)) {
      contextual =
        'Caring deeply about people makes friction sting — and also shows how much warmth you carry. Give yourself quiet kindness first, then choose one gentle, clear sentence when ready.';
    } else if (/(tired|exhaust|stress|anxious|worry|sleep|overwhelm)/.test(lower)) {
      contextual =
        'Pause and unclench your shoulders. Fatigue is a signal for water, warm food, and gentler pacing — never proof that you are falling behind.';
    } else if (/(stuck|idea|creat|block|boring|lost|purpose)/.test(lower)) {
      contextual =
        'Quiet seasons are soil resting between harvests. Give yourself permission to make one tiny imperfect sketch purely for curiosity today.';
    } else {
      const idx = (cleaned.length + new Date().getDate() + realTodayWeekday) % POSITIVITY.reframerResponses.length;
      contextual = POSITIVITY.reframerResponses[idx];
    }
    const reply = `${contextual} (${topTheme.theme.label} lens: ${positiveReframe.mindsetTweak})`;
    setLastReframe(reply);
    if (user) {
      onAddJournal(cleaned, reply, topTheme.theme.label);
    }
    setThought('');
  };

  const reading = useMemo(() => computeDailyReading(birthInput, rankedThemes), [birthInput, rankedThemes, today]);
  const [shareNote, setShareNote] = useState('');
  const shareReading = async () => {
    const text = `${reading.headline} ${reading.simpleMeaning}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Oracle Globe', text, url: window.location.origin });
      } else {
        await navigator.clipboard.writeText(`${text} ${window.location.origin}`);
        setShareNote('Copied. Paste it anywhere.');
      }
    } catch (error) {
      if ((error as { name?: string })?.name !== 'AbortError') setShareNote('Could not share from this browser.');
    }
  };

  return (
    <div className="dash-shell">
      <section className={`app-hero${tab === 'today' ? '' : ' is-short'}`}>
        <SkyBackdrop />
        <header className="land-nav">
          <button type="button" className="brand-mark brand-btn" onClick={onViewLanding} aria-label="Oracle Globe home">
            <OracleLogo size={24} showWordmark />
          </button>
          {user ? (
            <button type="button" className="sky-btn sky-btn-line" onClick={onSignOut}>Sign out</button>
          ) : (
            <button type="button" className="sky-btn sky-btn-line" onClick={() => onOpenAuth('signup')}>Save my days</button>
          )}
        </header>

        {tab === 'today' ? (
          <div className="app-hero-grid">
            <div className="app-moon">
              <MoonDisc phaseDeg={reading.moonPhaseDeg} label={`${reading.moonPhaseName} tonight`} />
              <span>{reading.moonPhaseName}</span>
            </div>
            <div className="app-hero-words">
              <p className="app-greeting">
                {getGreeting()}{user ? <>, <strong className="app-name">{user.name}</strong></> : '. '}
                {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <h1>{reading.headline}</h1>
              <p>{reading.simpleMeaning}</p>
              <div className="app-hero-actions">
                <button type="button" className="sky-btn sky-btn-sun" onClick={shareReading}>Share this thought</button>
                {onOpenStudio && (
                  <button type="button" className="sky-btn sky-btn-line" onClick={onOpenStudio}>Open my studio</button>
                )}
                <span role="status">{shareNote}</span>
              </div>
              <p className="app-for">
                For a birth date of {birthInput.day} {MONTH_NAMES[birthInput.month - 1]} {birthInput.year}
                {birthTimeLabel(birthInput) ? `, ${birthTimeLabel(birthInput)}` : ''}.{' '}
                <button type="button" className="solo-clear-btn" onClick={() => onChangeTab('tools')}>Change</button>
              </p>
            </div>
          </div>
        ) : (
          <h1 className="app-title">{TABS.find((t) => t.id === tab)?.title}</h1>
        )}
      </section>

      <nav className="app-tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => onChangeTab(t.id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>
            {t.label}
          </button>
        ))}
      </nav>

      <main className="dash-main">
        {/* A crash in one tab leaves the others working */}
        <ErrorBoundary key={tab} fallback={<CrashScreen inTab />}>
        {tab === 'today' && (
          <div className="band band-paper">
            <div className="container dash-today-stack">
              <TodayScreen
                reading={reading}
                habits={todayHabits}
                onToggleHabit={toggleHabit}
                checkins={user?.checkins}
                onSaveCheckin={user ? onSaveCheckin : undefined}
              />

              <section className="dash-block" aria-labelledby="constellation-heading">
                <div className="section-head section-head-row">
                  <div>
                    <h2 id="constellation-heading" className="whisper-heading">
                      Your Constellation
                    </h2>
                    <p className="section-note">
                      Every day you do one thing lights a star. Missed days never take one away.{' '}
                      <strong>{starsLit} of the last 30 days lit.</strong>
                    </p>
                  </div>
                </div>
                <div className="constellation-strip" role="group" aria-label={`${starsLit} of 30 recent days completed`}>
                  {constellation.map((d, idx) => (
                    <button
                      key={d.dateKey}
                      type="button"
                      className={`constellation-star${d.count > 0 ? ' is-lit' : ''}${d.count >= 4 ? ' is-bright' : ''}${idx === 29 ? ' is-today' : ''}${selectedStarIdx === idx ? ' is-selected' : ''}`}
                      title={`${d.label}: ${d.count} done`}
                      aria-label={`${d.label}: ${d.count} of 5 kinds of action done`}
                      onClick={() => setSelectedStarIdx(idx)}
                    />
                  ))}
                </div>
                <p className="constellation-readout" aria-live="polite">
                  {selectedStarIdx === 29 ? 'Today' : selectedStar.label}:{' '}
                  <strong>{selectedStar.count} of 5</strong> kinds of action done.
                </p>
              </section>

              {/* Cosmic Reframer Journal */}
              <section className="dash-block" aria-labelledby="journal-heading">
                <h2 id="journal-heading" className="whisper-heading">
                  Reframer Journal
                </h2>
                <p className="section-note">
                  Write down a worry and get a calmer way to look at it.
                </p>

                <form className="reframer-form" onSubmit={handleReframeSubmit}>
                  <textarea
                    className="reframer-input"
                    rows={3}
                    placeholder="What feels heavy or uncertain on your mind today?"
                    value={thought}
                    onChange={(e) => setThought(e.target.value)}
                    aria-label="Enter a stressful or heavy thought to reframe positively"
                  />
                  <div className="reframer-actions">
                    <button type="submit" className="ghost-pill ghost-pill-light">
                      Reframe positively
                    </button>
                    <span className="calc-footnotes">
                      {user ? 'Saved to your account. Only you can see it in the app.' : 'Sign up to save entries across visits.'}
                    </span>
                  </div>
                </form>

                {lastReframe && (
                  <div className="reframer-output" role="status" aria-live="polite">
                    <span className="micro-label">
                      {lastReframe === CRISIS_SUPPORT_MESSAGE ? 'Please reach out' : 'Encouraging perspective'}
                    </span>
                    <p>{lastReframe}</p>
                  </div>
                )}

                {user && user.journal.length > 0 && (
                  <div className="journal-history">
                    <div className="micro-label">Recent reflections ({user.journal.length})</div>
                    {user.journal.slice(0, 6).map((entry) => (
                      <article key={entry.id} className="journal-entry">
                        <div className="journal-meta-row">
                          <span className="journal-meta">
                            {entry.dateKey} · {entry.themeLabel} lens
                          </span>
                          <button
                            type="button"
                            className="text-link-clean journal-del-btn"
                            onClick={() => onDeleteJournal(entry.id)}
                            aria-label={`Delete reflection from ${entry.dateKey}`}
                          >
                            Delete
                          </button>
                        </div>
                        <p className="journal-thought">&ldquo;{entry.thought}&rdquo;</p>
                        <p className="journal-reframe">{entry.reframe}</p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {tab === 'atlas' && (
          <>
            <div className="band band-obsidian">
              <div className="container">
                <div className="dash-globe-box">{globeNode}</div>
              </div>
            </div>
            <div className="band band-paper">
              <div className="container">
                <ThemePanel
                  rankedThemes={rankedThemes}
                  selectedTheme={selectedTheme}
                  onSelectTheme={onSelectTheme}
                  reducedMotion={reducedMotion}
                  showRitual={false}
                  weekdayIdx={weekdayIdx}
                  onChangeWeekday={onChangeWeekday}
                />
              </div>
            </div>
          </>
        )}

        {tab === 'traditions' && (
          <>
            <div className="band band-obsidian">
              <div className="container">
                <TraditionWeightsBar
                  matches={matches}
                  onAdjustWeight={onAdjustWeight}
                  onResetWeights={onResetWeights}
                />
                <div className="band-block-dark">
                  <PlanetaryAtlas
                    activeWeekday={weekdayIdx}
                    onSelectWeekday={(idx) => {
                      onChangeWeekday(idx);
                      document.getElementById('dash-ritual-panel')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
                    }}
                  />
                </div>
              </div>
            </div>
            <div id="dash-ritual-panel" className="band band-paper">
              <div className="container">
                <ThemePanel
                  rankedThemes={rankedThemes}
                  selectedTheme={selectedTheme}
                  onSelectTheme={onSelectTheme}
                  reducedMotion={reducedMotion}
                  showRanking={false}
                  weekdayIdx={weekdayIdx}
                  onChangeWeekday={onChangeWeekday}
                />
              </div>
            </div>
          </>
        )}

        {tab === 'research' && (
          <div className="band band-paper">
            <div className="container">
              <Kundli birthInput={birthInput} title="Your kundli" onEditBirth={() => onChangeTab('tools')} />
              <Dasha birthInput={birthInput} />
              <div className="folds">
                <details>
                  <summary>See your chart as a wheel</summary>
                  <SuryaLagnaWheel birthInput={birthInput} />
                </details>
                <details id="evidence">
                  <summary>Does astrology work? What studies found</summary>
                  <ResearchEvidence />
                </details>
                <details>
                  <summary>Where the meanings come from</summary>
                  <SourceLedger />
                </details>
              </div>
            </div>
          </div>
        )}

        {tab === 'tools' && (
          <div className="band band-paper">
            <div className="container">
              <BirthDateForm
                value={birthInput}
                onChange={onChangeBirth}
                onClearLocal={onClearLocal}
              />
              <div className="signs-block">
                <YourSigns birthInput={birthInput} />
                <ZodiacStrip birthInput={birthInput} />
              </div>
              <PosterExport
                birthInput={birthInput}
                rankedThemes={rankedThemes}
                planet={todayPlanet}
                shareUrlBuilder={shareUrlBuilder}
              />
              <CompareDates
                primaryInput={birthInput}
                primaryRanked={rankedThemes}
                userWeights={userWeights}
              />
              <p className="app-note">
                <button type="button" className="ghost-pill ghost-pill-light" aria-pressed={reducedMotion} onClick={onToggleMotion}>
                  {reducedMotion ? 'Motion is reduced' : 'Reduce motion'}
                </button>
              </p>
              {user && (
                <div className="account-danger-row">
                  <div>
                    <span className="micro-inline">Your account</span>
                    <p className="compare-sub">
                      Signed in as <strong>{user.email}</strong> (saved online).
                    </p>
                  </div>
                  {confirmDelete ? (
                    <div className="account-confirm-btns">
                      <button type="button" className="ghost-pill ghost-pill-light" onClick={() => setConfirmDelete(false)}>
                        Cancel
                      </button>
                      <button type="button" className="ghost-pill ghost-pill-light is-selected" onClick={onDeleteAccount}>
                        Confirm delete
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="ghost-pill ghost-pill-light" onClick={() => setConfirmDelete(true)}>
                      Delete account
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        </ErrorBoundary>
      </main>

      <footer className="site-footer">
        <div className="container footer-credit-bar" style={{ marginTop: 0, borderTop: 'none', paddingTop: 0 }}>
          <span>Created by <strong>Prachi Singh Shekhawat</strong> · Designed and developed by <strong>Amit Raj Saraswat</strong></span>
          <span><a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></span>
        </div>
      </footer>
    </div>
  );
};
