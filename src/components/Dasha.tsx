import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import themes from '../data/dashaThemes.json';
import { computeDasha, periodAt, type DashaLord } from '../engine/dasha';
import type { BirthInput } from '../engine/types';
import { PLANETS } from './SkyDial';
import './dasha.css';

const YEAR_MS = 365.25 * 86400000;
/** Ribbon width of one year, so even the 6-year Sun period has room for its name */
const YEAR_PX = 15;

const NAMES: Record<DashaLord, string> = {
  ketu: 'Ketu', venus: 'Venus', sun: 'Sun', moon: 'Moon', mars: 'Mars',
  rahu: 'Rahu', jupiter: 'Jupiter', saturn: 'Saturn', mercury: 'Mercury',
};

const dateText = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const listText = new Intl.ListFormat('en', { type: 'disjunction' });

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

  const [picked, setPicked] = useState<DashaLord | null>(null);
  useEffect(() => setPicked(null), [birthInput]);
  const shown = periods.find((p) => p.lord === picked) ?? current ?? periods[0];
  const theme = themes.lords[shown.lord];

  const px = (when: Date) => ((when.getTime() - birth.getTime()) / YEAR_MS) * YEAR_PX;
  const age = (when: Date) => Math.floor((when.getTime() - birth.getTime()) / YEAR_MS + 0.001);
  const nowPx = current ? px(now) : null;

  // Bring today into view inside the ribbon, without moving the page
  const ribbon = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ribbon.current;
    if (el) el.scrollLeft = nowPx === null ? 0 : nowPx - el.clientWidth / 2;
  }, [nowPx]);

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
          <LordArt lord={current.lord} />
          <div>
            <h3>{NAMES[current.lord]} period now</h3>
            <p>Until {dateText.format(current.end)}. Within it, the {NAMES[currentSub.lord]} sub-period runs until {dateText.format(currentSub.end)}.</p>
          </div>
        </div>
      )}

      <div className="dasha-ribbon" ref={ribbon} role="group" aria-label="The nine periods in order">
        <div className="dasha-track">
          {periods.map((p) => {
            const width = px(p.end) - px(p.start);
            return (
              <button
                key={p.lord}
                type="button"
                className={width < 64 ? 'is-short' : undefined}
                style={{ width: Math.max(width, 58) }}
                aria-pressed={p === shown}
                aria-label={`${NAMES[p.lord]} period, ${dateText.format(p.start)} to ${dateText.format(p.end)}${p === current ? ', now' : ''}`}
                onClick={() => setPicked(p.lord)}
              >
                <LordArt lord={p.lord} />
                <strong>{NAMES[p.lord]}</strong>
                <span>{p.start.getFullYear()}</span>
                {p === current && (
                  <i style={{ left: `${((now.getTime() - p.start.getTime()) / (p.end.getTime() - p.start.getTime())) * 100}%` }} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <p className="dasha-hint">
        {current ? 'The small pointer marks today. ' : ''}Scroll along the ribbon and tap a period to open it.
      </p>

      <div className="dasha-open" aria-live="polite">
        <div>
          <h3>{NAMES[shown.lord]}: {theme.theme}</h3>
          <p className="dasha-dates">
            {dateText.format(shown.start)} to {dateText.format(shown.end)}, ages {age(shown.start)} to {age(shown.end)}
          </p>
          <p>{theme.about}</p>
          <p><strong>Ask yourself:</strong> {theme.ask}</p>
        </div>
        <details className="kundli-fold" open={wide}>
          <summary>Sub-periods (antardasha)</summary>
          <ol>
            {shown.subs.map((s) => (
              <li key={s.lord} className={s === currentSub ? 'is-now' : undefined}>
                <strong>{NAMES[s.lord]}{s === currentSub && <em>Now</em>}</strong>
                <span>{themes.lords[s.lord].theme}</span>
                <time dateTime={s.start.toISOString().slice(0, 10)}>from {dateText.format(s.start)}</time>
              </li>
            ))}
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
