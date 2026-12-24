import React, { useEffect, useRef, useState } from 'react';
import { daysInMonth } from '../engine/astroCalc';
import type { BirthInput, RankedThemeResult, ThemeKey } from '../engine/types';
import { AboutUs } from './AboutUs';
import { OracleLogo } from './OracleLogo';
import { SkyBackdrop } from './SkyBackdrop';
import { SkyDial } from './SkyDial';
import { TodayReadingCard } from './TodayReadingCard';
import { YearInput } from './YearInput';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MOMENTS = [
  { period: 'dawn', when: 'Morning', title: 'Read one kind thought', text: 'A short reflection from where the Moon is today, in plain words.' },
  { period: 'day', when: 'Daytime', title: 'Do one small thing', text: 'Call a friend, take a walk, put out water for birds. One is enough.' },
  { period: 'night', when: 'Evening', title: 'Say how it went', text: 'Tap once to check in. Missed a day? Nothing breaks.' },
] as const;

interface LandingPageProps {
  userName: string | null;
  isSharedView: boolean;
  onLeaveSharedView: () => void;
  birthInput: BirthInput;
  onChangeBirth: (next: BirthInput) => void;
  rankedThemes: RankedThemeResult[];
  selectedTheme: ThemeKey;
  onSelectTheme: (key: ThemeKey) => void;
  use2D: boolean;
  onUse2D: (flat: boolean) => void;
  reducedMotion: boolean;
  onToggleMotion: () => void;
  globeNode: React.ReactNode;
  onOpenApp: () => void;
  onOpenEvidence: () => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
}

export const LandingPage: React.FC<LandingPageProps> = (props) => {
  const { birthInput, onChangeBirth, rankedThemes, userName, use2D } = props;
  const openLabel = userName ? 'Open my day' : 'Read my day';

  // The 3D globe is a large download, so it waits until it is nearly on screen
  const globeRef = useRef<HTMLDivElement>(null);
  const [showGlobe, setShowGlobe] = useState(false);
  useEffect(() => {
    const box = globeRef.current;
    if (!box || typeof IntersectionObserver === 'undefined') {
      setShowGlobe(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShowGlobe(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px' },
    );
    io.observe(box);
    return () => io.disconnect();
  }, []);

  const days = daysInMonth(birthInput.year, birthInput.month);
  const setDate = (year: number, month: number, day: number) =>
    onChangeBirth({ ...birthInput, year, month, day: Math.min(day, daysInMonth(year, month)) });

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to today&apos;s reading</a>

      <section className="land-hero" id="top">
        <SkyBackdrop />
        <header className="land-nav">
          <a href="#top" className="brand-mark" aria-label="Oracle Globe home">
            <OracleLogo size={24} showWordmark />
          </a>
          <nav aria-label="Main">
            <a href="#today">Today</a>
            <a href="#globe">Globe</a>
            <a href="#about">About</a>
            <button
              type="button"
              className="sky-btn sky-btn-line"
              onClick={() => (userName ? props.onOpenApp() : props.onOpenAuth('signin'))}
            >
              {userName ? 'My day' : 'Sign in'}
            </button>
          </nav>
        </header>

        <div className="land-stage">
          <div className="land-words">
            <h1>See the sky you were born under</h1>
            <p>Set your birth date, watch the planets find their places, then read one kind thought for today.</p>
          </div>

          <SkyDial birthInput={birthInput} />

          <div className="land-form">
            {props.isSharedView && userName && (
              <p role="status">
                This is a shared date. Your own is unchanged.{' '}
                <button type="button" className="solo-clear-btn" onClick={props.onLeaveSharedView}>Back to mine</button>
              </p>
            )}
            <div className="date-fields" role="group" aria-label="Your birth date">
              <select
                aria-label="Birth day"
                value={birthInput.day}
                onChange={(e) => setDate(birthInput.year, birthInput.month, Number(e.target.value))}
              >
                {Array.from({ length: days }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              <select
                aria-label="Birth month"
                value={birthInput.month}
                onChange={(e) => setDate(birthInput.year, Number(e.target.value), birthInput.day)}
              >
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
              <YearInput
                aria-label="Birth year"
                inputMode="numeric"
                value={birthInput.year}
                onCommit={(year) => setDate(year, birthInput.month, birthInput.day)}
              />
            </div>
            <button type="button" className="sky-btn sky-btn-sun" onClick={props.onOpenApp}>{openLabel}</button>
            <p className="land-small">For reflection and enjoyment. No account needed.</p>
          </div>
        </div>
      </section>

      <main id="main-content">
        <section id="today" className="band band-paper">
          <div className="container">
            <TodayReadingCard birthInput={birthInput} rankedBlueprint={rankedThemes} compact />
          </div>
        </section>

        <section className="moments" aria-labelledby="moments-heading">
          <h2 id="moments-heading" className="sr-only">How a day works</h2>
          {MOMENTS.map((m) => (
            <div key={m.when} className="moment">
              <SkyBackdrop period={m.period} />
              <div className="moment-words">
                <span>{m.when}</span>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </div>
            </div>
          ))}
        </section>

        <section id="globe" className="land-globe" aria-labelledby="globe-heading">
          <SkyBackdrop period="night" horizon={false} />
          <div className="container land-globe-inner">
            <div>
              <h2 id="globe-heading">Six traditions, one globe</h2>
              <p>
                Western, Vedic, Chinese, Numerology, Mayan and Celtic calendars each describe your birth date.
                Turn the globe to see which themes they agree on.
              </p>
              <div className="theme-chips" role="group" aria-label="Choose a theme">
                {rankedThemes.map((rt) => (
                  <button
                    key={rt.theme.key}
                    type="button"
                    aria-pressed={props.selectedTheme === rt.theme.key}
                    onClick={() => props.onSelectTheme(rt.theme.key)}
                  >
                    {rt.theme.label} <b>{rt.score}</b>
                  </button>
                ))}
              </div>
            </div>
            <div ref={globeRef} className="land-globe-box">{showGlobe && props.globeNode}</div>
            <div className="globe-modes" role="group" aria-label="Globe display">
              <button type="button" aria-pressed={!use2D} onClick={() => props.onUse2D(false)}>3D globe</button>
              <button type="button" aria-pressed={use2D} onClick={() => props.onUse2D(true)}>Flat chart</button>
              <button type="button" aria-pressed={props.reducedMotion} onClick={props.onToggleMotion}>Less motion</button>
            </div>
          </div>
        </section>

        <section id="about" className="band band-paper">
          <div className="container"><AboutUs /></div>
        </section>

        <section className="land-close">
          <SkyBackdrop />
          <div>
            <h2>Honest about what this is</h2>
            <p>
              Studies have not shown that astrology predicts events, and we say so. Use this as a daily
              pause to think, be kind and take one good step.
            </p>
            <button type="button" className="sky-btn sky-btn-sun" onClick={props.onOpenApp}>{openLabel}</button>
            <button type="button" className="sky-btn sky-btn-line" onClick={props.onOpenEvidence}>See the research</button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-col">
            <div className="footer-brand"><OracleLogo size={18} showWordmark /></div>
            <p>For entertainment and reflection. Never health, money or death predictions.</p>
          </div>
          <div className="footer-col">
            <div className="footer-heading">Privacy</div>
            <p>
              Guest data stays on your device. If you create an account, your birth details, progress and
              journal are saved online.
            </p>
          </div>
          <div className="footer-col footer-links">
            <a href="/privacy.html">Privacy policy</a>
            <a href="/terms.html">Terms of use</a>
          </div>
        </div>
        <div className="container footer-credit-bar">
          <span>Created by <strong>Prachi Singh Shekhawat</strong> · Designed and developed by <strong>Amit Raj Saraswat</strong></span>
        </div>
      </footer>
    </>
  );
};
