import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import themes from '../data/dashaThemes.json';
import { computeDasha, periodAt, type DashaLord } from '../engine/dasha';
import type { BirthInput } from '../engine/types';
import { PLANETS } from './SkyDial';
import './dasha.css';

const YEAR_MS = 365.25 * 86400000;
/** Ribbon width of one year, so even the 6-year Sun period has room for its name */
const YEAR_PX = 15;
const SHORTEST_PX = 58;
const RIBBON_HEIGHT = 208;

/** The path rises and falls gently as life goes on. */
const pathY = (x: number) => 88 + Math.sin(x / 74) * 13;

const NAMES: Record<DashaLord, string> = {
  ketu: 'Ketu', venus: 'Venus', sun: 'Sun', moon: 'Moon', mars: 'Mars',
  rahu: 'Rahu', jupiter: 'Jupiter', saturn: 'Saturn', mercury: 'Mercury',
};

const monthText = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const shortMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });
const dateText = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const listText = new Intl.ListFormat('en', { type: 'disjunction' });

/** "8 years 9 months", for a span of time */
function spanText(ms: number): string {
  const months = Math.max(1, Math.round((ms / YEAR_MS) * 12));
  const part = (n: number, unit: string) => (n ? `${n} ${unit}${n === 1 ? '' : 's'}` : '');
  return [part(Math.floor(months / 12), 'year'), part(months % 12, 'month')].filter(Boolean).join(' ');
}

/** Rahu and Ketu are points, not bodies, so they are drawn as a ring. */
const LordArt: React.FC<{ lord: DashaLord }> = ({ lord }) => {
  const image = PLANETS.find((p) => p.id === lord)?.image;
  return image ? <img className={lord === 'sun' ? 'is-sun' : undefined} src={image} alt="" /> : <span className="dasha-node" aria-hidden="true" />;
};

export const Dasha: React.FC<{ birthInput: BirthInput }> = ({ birthInput }) => {
  const headingId = useId();
  const [now] = useState(() => new Date());
  // Open beside the text on wide screens, folded under it on phones
  const [wide] = useState(() => window.matchMedia('(min-width: 800px)').matches);
  const { nakshatra, birth, periods, unsure } = useMemo(() => computeDasha(birthInput, now), [birthInput, now]);
  const current = periodAt(periods, now);
  const currentSub = current && periodAt(current.subs, now);

  // Where each period sits on the ribbon. The first may be a short remainder, so it gets a minimum width.
  const { spots, width, line } = useMemo(() => {
    let left = 0;
    const list = periods.map((p) => {
      const w = Math.max(((p.end.getTime() - p.start.getTime()) / YEAR_MS) * YEAR_PX, SHORTEST_PX);
      const spot = { left, width: w };
      left += w;
      return spot;
    });
    const points = Array.from({ length: Math.ceil(left / 10) + 1 }, (_, i) => `${i * 10} ${pathY(i * 10).toFixed(1)}`);
    return { spots: list, width: left, line: `M${points.join('L')}` };
  }, [periods]);

  const startMs = birth.getTime();
  const endMs = periods[periods.length - 1].end.getTime() - 1;
  const nowMs = current ? now.getTime() : startMs;
  const xOf = (ms: number) => {
    const i = Math.max(0, periods.findIndex((p) => ms < p.end.getTime()));
    const from = periods[i].start.getTime();
    return spots[i].left + ((ms - from) / (periods[i].end.getTime() - from)) * spots[i].width;
  };
  const nowX = xOf(nowMs);

  // The moment being looked at. Null means today.
  const [chosen, setChosen] = useState<number | null>(null);
  const moment = chosen ?? nowMs;
  const shown = periodAt(periods, new Date(moment)) ?? periods[0];
  const shownIndex = periods.indexOf(shown);
  const shownSub = periodAt(shown.subs, new Date(moment)) ?? shown.subs[0];
  const theme = themes.lords[shown.lord];
  const age = (ms: number) => Math.floor((ms - startMs) / YEAR_MS + 0.001);

  // Which way the text slides in: from the side the person is heading to
  const [heading, setHeading] = useState({ index: shownIndex, back: false });
  if (heading.index !== shownIndex) setHeading({ index: shownIndex, back: shownIndex < heading.index });

  const ribbon = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const motion = useRef({ x: 0, frame: 0, follow: true });

  const place = (x: number) => {
    motion.current.x = x;
    if (marker.current) marker.current.style.transform = `translate(${x}px, ${pathY(x)}px)`;
    if (done.current) done.current.style.width = `${x}px`;
  };

  /** Glides the marker along the path, and brings `centre` to the middle of the ribbon. */
  const travel = (to: number, centre = to, ms = 700) => {
    const el = ribbon.current;
    if (!el) return;
    cancelAnimationFrame(motion.current.frame);
    motion.current.follow = true;
    const from = motion.current.x;
    const scrollFrom = el.scrollLeft;
    const scrollTo = Math.max(0, Math.min(width - el.clientWidth, centre - el.clientWidth / 2));
    if (ms === 0 || el.closest('.reduced-motion')) {
      place(to);
      el.scrollLeft = scrollTo;
      return;
    }
    const began = performance.now();
    const step = (t: number) => {
      const part = Math.min(1, Math.max(0, (t - began) / ms));
      const eased = part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2;
      place(from + (to - from) * eased);
      if (motion.current.follow) el.scrollLeft = scrollFrom + (scrollTo - scrollFrom) * eased;
      if (part < 1) motion.current.frame = requestAnimationFrame(step);
    };
    motion.current.frame = requestAnimationFrame(step);
  };

  // The first time the ribbon is seen, the marker travels from birth to today
  useEffect(() => {
    const el = ribbon.current;
    if (!el) return;
    setChosen(null);
    place(0);
    el.scrollLeft = 0;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      travel(nowX, nowX, 1900);
    }, { threshold: 0.5 });
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(motion.current.frame);
    };
    // Only new birth details should replay it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birthInput]);

  const openPeriod = (i: number) => {
    const isNow = periods[i] === current;
    const to = isNow ? nowMs : periods[i].start.getTime();
    setChosen(isNow ? null : to);
    travel(xOf(to), spots[i].left + spots[i].width / 2);
  };
  const openMoment = (ms: number | null) => {
    setChosen(ms);
    travel(xOf(ms ?? nowMs));
  };
  const slide = (ms: number) => {
    setChosen(ms);
    travel(xOf(ms), xOf(ms), 0);
  };
  const letGo = () => { motion.current.follow = false; };

  const share = current ? (nowMs - current.start.getTime()) / (current.end.getTime() - current.start.getTime()) : 0;

  return (
    <section className="kundli dasha" aria-labelledby={headingId}>
      <h2 id={headingId}>Life periods (dasha)</h2>
      <p className="kundli-lead">
        Vedic astrology divides life into nine planetary periods. The Moon’s star at birth, {nakshatra}, sets where they begin.
      </p>

      {unsure && (
        <p className="kundli-notice">
          These dates need an exact birth time and city. Without both, they could be off by up to about {unsure.years} years
          {unsure.lordsNow.length > 1 ? `, and the period now could be ${listText.format(unsure.lordsNow.map((l) => NAMES[l]))}.` : '.'}
        </p>
      )}

      {current && currentSub && (
        <div className="dasha-now">
          <span className="dasha-ring">
            <svg viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="37" />
              <circle cx="40" cy="40" r="37" pathLength="100" style={{ '--share': share * 100 } as React.CSSProperties} />
            </svg>
            <LordArt lord={current.lord} />
          </span>
          <div>
            <h3>{NAMES[current.lord]} period now</h3>
            <p>
              About {spanText(current.end.getTime() - nowMs)} to go, until {dateText.format(current.end)}. Within it, the{' '}
              {NAMES[currentSub.lord]} sub-period runs until {dateText.format(currentSub.end)}.
            </p>
          </div>
        </div>
      )}

      <div className="dasha-sky">
        <div className="dasha-ribbon" ref={ribbon} role="group" aria-label="The nine periods in order" onPointerDown={letGo} onWheel={letGo}>
          <div className="dasha-track" style={{ width, height: RIBBON_HEIGHT }}>
            <div className="dasha-glow" style={{ transform: `translateX(${spots[shownIndex].left}px)`, width: spots[shownIndex].width }} />
            <svg className="dasha-line" width={width} height={RIBBON_HEIGHT} aria-hidden="true"><path d={line} /></svg>
            <div className="dasha-done" ref={done} aria-hidden="true">
              <svg className="dasha-line" width={width} height={RIBBON_HEIGHT}><path d={line} /></svg>
            </div>
            {periods.map((p, i) => (
              <button
                key={p.lord}
                type="button"
                className={spots[i].width < 64 ? 'is-short' : undefined}
                style={{ left: spots[i].left, width: spots[i].width, paddingTop: pathY(spots[i].left + spots[i].width / 2) - 27 }}
                aria-pressed={p === shown}
                aria-label={`${NAMES[p.lord]} period, ${dateText.format(p.start)} to ${dateText.format(p.end)}${p === current ? ', now' : ''}`}
                onClick={() => openPeriod(i)}
              >
                <span className="dasha-planet"><LordArt lord={p.lord} /></span>
                <strong>{NAMES[p.lord]}</strong>
                <small>{p.start.getFullYear()}</small>
              </button>
            ))}
            {current && <span className="dasha-today" style={{ left: Math.max(26, nowX) }} aria-hidden="true">Today</span>}
            <div className="dasha-marker" ref={marker} aria-hidden="true" />
          </div>
        </div>

        <div className="dasha-slide">
          <p>
            <strong>Age {age(moment)}</strong>, {shortMonth.format(moment)}
          </p>
          {current && (
            <button type="button" className={chosen === null ? 'is-away' : undefined} disabled={chosen === null} onClick={() => openMoment(null)}>
              Back to today
            </button>
          )}
          <span>{NAMES[shown.lord]} period, {NAMES[shownSub.lord]} sub-period</span>
          <input
            type="range"
            min={startMs}
            max={endMs}
            step={YEAR_MS / 12}
            value={moment}
            style={{ '--at': `${((moment - startMs) / (endMs - startMs)) * 100}%` } as React.CSSProperties}
            aria-label="Slide through your life"
            aria-valuetext={`Age ${age(moment)}, ${monthText.format(moment)}. ${NAMES[shown.lord]} period, ${NAMES[shownSub.lord]} sub-period`}
            onChange={(e) => slide(Number(e.target.value))}
          />
        </div>
      </div>
      <p className="dasha-hint">Slide to travel through your life, or tap a planet to open its period.</p>

      <div className={`dasha-open${heading.back ? ' is-back' : ''}`}>
        <div aria-live="polite">
          <div className="dasha-text" key={shown.lord}>
            <h3>{NAMES[shown.lord]}: {theme.theme}</h3>
            <p className="dasha-dates">
              {dateText.format(shown.start)} to {dateText.format(shown.end)}, ages {age(shown.start.getTime())} to {age(shown.end.getTime())}
            </p>
            <p>{theme.about}</p>
            <p><strong>Ask yourself:</strong> {theme.ask}</p>
          </div>
        </div>
        <details className="kundli-fold" open={wide}>
          <summary>Sub-periods (antardasha)</summary>
          <ol key={shown.lord}>
            {shown.subs.map((sub, i) => {
              const isNow = sub === currentSub;
              const passed = isNow ? (nowMs - sub.start.getTime()) / (sub.end.getTime() - sub.start.getTime()) : 0;
              return (
                <li key={sub.lord} style={{ '--i': i } as React.CSSProperties}>
                  <button type="button" aria-pressed={sub === shownSub} onClick={() => openMoment(isNow ? null : sub.start.getTime())}>
                    <strong>{NAMES[sub.lord]}{isNow && <em>Now</em>}</strong>
                    <span>{themes.lords[sub.lord].theme}</span>
                    <time dateTime={sub.start.toISOString().slice(0, 10)}>from {dateText.format(sub.start)}</time>
                    {isNow && <i style={{ '--share': passed } as React.CSSProperties} aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ol>
        </details>
      </div>

      <p className="kundli-method">
        The Vimshottari system, with years of 365.25 days.
        {!unsure && ' A birth time 5 minutes out moves the dates by up to about a month.'} The themes were written for
        this app from traditional meanings. They are prompts for reflection, not forecasts.
      </p>
    </section>
  );
};
