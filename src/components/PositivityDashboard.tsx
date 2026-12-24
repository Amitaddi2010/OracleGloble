import React, { useMemo, useState } from 'react';
import positivityRaw from '../data/positivity.json';
import { getPlanetByWeekday } from '../data/planets';
import {
  emptyHabits,
  getRecentConstellation,
  todayKey,
  type DailyHabitState,
  type UserProfile,
} from '../engine/auth';
import { CRISIS_SUPPORT_MESSAGE, isCrisisMessage } from '../engine/crisis';
import type { BirthInput, MatchedTraditionResult, RankedThemeResult, ThemeKey, TraditionKey } from '../engine/types';
import { BirthDateForm } from './BirthDateForm';
import { birthTimeLabel } from '../engine/birthTime';
import { CompareDates } from './CompareDates';
import { OracleLogo } from './OracleLogo';
import { PlanetaryAtlas } from './PlanetaryAtlas';
import { PosterExport } from './PosterExport';
import { ResearchEvidence } from './ResearchEvidence';
import { SourceLedger } from './SourceLedger';
import { ThemePanel } from './ThemePanel';
import { TodayScreen } from './TodayScreen';
import { YourSigns } from './Zodiac';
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

type DashTab = 'today' | 'atlas' | 'traditions' | 'research' | 'tools';

interface PositivityDashboardProps {
  user: UserProfile | null; // null = Guest session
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
}) => {
  const [tab, setTab] = useState<DashTab>('today');
  const [thought, setThought] = useState('');
  const [lastReframe, setLastReframe] = useState<string | null>(null);
  const [selectedStarIdx, setSelectedStarIdx] = useState<number>(29);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const today = todayKey();
  // Always pin "Today & Positivity" checklist to the actual calendar day (never drifts when browsing other planets!)
  const realTodayWeekday = new Date().getDay();
  const care = POSITIVITY.weekdayCare[realTodayWeekday] ?? POSITIVITY.weekdayCare[0];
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
  }, [user, completedCount]);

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

  const displayName = user ? user.name : 'Guest Explorer';

  return (
    <div className="dash-shell">
      {/* Persistent sleek monochrome top bar */}
      <header className="dash-topbar">
        <div className="dash-topbar-inner">
          <button type="button" className="brand-mark brand-btn-dark" onClick={onViewLanding}>
            <OracleLogo size={20} showWordmark />
          </button>

          <div className="dash-topbar-actions">
            <button type="button" className="text-link-clean" onClick={onToggleMotion}>
              {reducedMotion ? 'Motion: Reduced' : 'Motion: On'}
            </button>
            <button type="button" className="text-link-clean" onClick={onViewLanding}>
              Landing
            </button>
            {user ? (
              <button type="button" className="ghost-pill ghost-pill-light dash-sm-pill" onClick={onSignOut}>
                Sign out
              </button>
            ) : (
              <button type="button" className="ghost-pill ghost-pill-light dash-sm-pill" onClick={() => onOpenAuth('signup')}>
                Save profile
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="dash-main">
        {/* Compact monochrome welcome header */}
        <section className="dash-hero">
          <div className="container dash-hero-grid">
            <div>
              <span className="pill-tag pill-tag-dark">Fantasy Entertainment · Positive Reframing</span>
              <h1 className="dash-greeting">
                {getGreeting()}, {displayName}.
              </h1>
              <p className="dash-affirm">
                {positiveReframe.encouragement} Today&apos;s strongest shared theme is{' '}
                <strong>{topTheme.theme.label} ({topTheme.score})</strong>, guided by{' '}
                <strong>{todayPlanet.name} ({todayPlanet.sanskrit})</strong>.
              </p>
              <YourSigns birthInput={birthInput} />
              <p className="dash-birth-summary">
                Birth chart: {birthInput.year}-{String(birthInput.month).padStart(2, '0')}-{String(birthInput.day).padStart(2, '0')}
                {birthTimeLabel(birthInput) ? ` · ${birthTimeLabel(birthInput)}` : ''} ·{' '}
                <button type="button" className="solo-clear-btn" onClick={() => setTab('tools')}>
                  Edit date
                </button>
              </p>
              {!user && (
                <p className="dash-guest-note">
                  Guest mode —{' '}
                  <button type="button" className="solo-clear-btn" onClick={() => onOpenAuth('signup')}>
                    create a free account
                  </button>{' '}
                  to save your 30-day constellation and private journal.
                </p>
              )}
            </div>

            <div className="dash-planet-badge">
              <img src={todayPlanet.image} alt={`${todayPlanet.name} (${todayPlanet.sanskrit})`} className="dash-planet-img" />
              <div className="dash-planet-info">
                <span className="micro-label on-dark-label">{care.dayName} Ruler</span>
                <strong>{todayPlanet.name}</strong>
                <span>{todayPlanet.sanskrit}</span>
              </div>
            </div>
          </div>

          {/* Dashboard workspace tab strip */}
          <div className="container">
            <nav className="dash-tabs" aria-label="Dashboard sections">
              {(
                [
                  ['today', 'Today & Positivity'],
                  ['atlas', '3D Globe & Ranking'],
                  ['traditions', 'Six Traditions & Planets'],
                  ['research', 'Surya Lagna & Evidence'],
                  ['tools', 'Compare & Export'],
                ] as Array<[DashTab, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`dash-tab${tab === id ? ' is-active' : ''}`}
                  aria-current={tab === id ? 'page' : undefined}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </section>

        {/* Active Dashboard View */}
        {tab === 'today' && (
          <div className="band band-paper">
            <div className="container dash-today-stack">
              <TodayScreen
                birthInput={birthInput}
                rankedBlueprint={rankedThemes}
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
                      No broken-streak guilt. Every day you show up lights one quiet star —{' '}
                      <strong>{starsLit} of 30 stars lit this cycle.</strong>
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
                  {selectedStar.label}{selectedStarIdx === 29 ? ' (Today)' : ''} —{' '}
                  <strong>{selectedStar.count} of 5</strong> daily kindness actions completed.
                </p>
              </section>

              {/* Cosmic Reframer Journal */}
              <section className="dash-block" aria-labelledby="journal-heading">
                <h2 id="journal-heading" className="whisper-heading">
                  Reframer Journal
                </h2>
                <p className="section-note">
                  Write any worry or heavy thought — translate it into a calm, encouraging next step.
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
              <ResearchEvidence birthInput={birthInput} />
              <div className="band-block">
                <SourceLedger />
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
                onApplyPreset={onChangeBirth}
              />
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
      </main>

      <footer className="site-footer">
        <div className="container footer-credit-bar" style={{ marginTop: 0, borderTop: 'none', paddingTop: 0 }}>
          <span>Designed and developed by <strong>Amit Raj Saraswat</strong> · Created by <strong>Prachi Singh Shekhawat</strong></span>
          <span>Oracle Globe · Fantasy Entertainment · Local-only privacy</span>
        </div>
      </footer>
    </div>
  );
};
