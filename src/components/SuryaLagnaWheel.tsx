import React, { useMemo, useState } from 'react';
import { computeSuryaLagnaChart } from '../engine/astroCalc';
import type { BirthInput } from '../engine/types';
import { CLASSICAL_SOURCE, planetInHouse, signNotes, studiesFor } from '../engine/wheelNotes';
import { tropicalAscendant } from '../engine/birthTime';
import { SIGNS, signIndex, ZodiacGlyph } from './Zodiac';

interface SuryaLagnaWheelProps {
  birthInput: BirthInput;
}

/** Soft tint per element, repeating fire, earth, air, water from Aries. */
const ELEMENTS = [
  { name: 'Fire', tint: '#fbe3d6' },
  { name: 'Earth', tint: '#e6ecd9' },
  { name: 'Air', tint: '#fbf0cc' },
  { name: 'Water', tint: '#dbe8f1' },
] as const;

/** What astrology traditionally links with each body, in plain words. */
export const BODY_THEMES: Record<string, { color: string; theme: string }> = {
  sun: { color: '#b4530f', theme: 'identity and confidence' },
  moon: { color: '#4b6584', theme: 'feelings and comfort' },
  mercury: { color: '#2f7d4f', theme: 'thinking and speaking' },
  venus: { color: '#b0447a', theme: 'affection and enjoyment' },
  mars: { color: '#b3261e', theme: 'energy and courage' },
  jupiter: { color: '#8a6d0b', theme: 'learning and growth' },
  saturn: { color: '#3b3f5c', theme: 'patience and responsibility' },
  uranus: { color: '#0f766e', theme: 'change and new ideas' },
  neptune: { color: '#4338ca', theme: 'imagination and ideals' },
  rahu: { color: '#44403c', theme: 'ambition and new territory' },
  ketu: { color: '#7c5c46', theme: 'letting go and insight' },
};

const SIZE = 440;
const CENTER = SIZE / 2;
const R_OUTER = 212;
const R_SIGNS = 152;
const R_INNER = 62;
const SANS = "'Inter', ui-sans-serif, system-ui, sans-serif";

function toXY(angleDeg: number, radius: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: CENTER + Math.cos(rad) * radius, y: CENTER + Math.sin(rad) * radius };
}

/** Ring segment between two radii, for one 30 degree house. */
function segment(start: number, outer: number, inner: number): string {
  const a = toXY(start, outer);
  const b = toXY(start + 30, outer);
  const c = toXY(start + 30, inner);
  const d = toXY(start, inner);
  return `M ${a.x} ${a.y} A ${outer} ${outer} 0 0 1 ${b.x} ${b.y} L ${c.x} ${c.y} A ${inner} ${inner} 0 0 0 ${d.x} ${d.y} Z`;
}

/** Planets sit two to a row, from the outside of the house inwards. */
function bodyPosition(houseIndex: number, i: number, count: number) {
  const row = Math.floor(i / 2);
  const alone = i === count - 1 && i % 2 === 0;
  const offset = alone ? 0 : i % 2 === 0 ? -7 : 7;
  return toXY(houseIndex * 30 + 15 + offset, 134 - row * 23);
}

export const PlanetInHouseNote: React.FC<{ bodyId: string; house: number }> = ({ bodyId, house }) => {
  const note = planetInHouse(bodyId, house);
  if (!note) return <p className="surya-note-small">Not covered by the classical text.</p>;
  return (
    <div className="surya-planet-note">
      <p>{note.reflection}</p>
      {note.classical && (
        <p className="surya-note-small">
          The old text links this with: {note.classical} (ch. XX, st. {note.verse}).
        </p>
      )}
    </div>
  );
};

/**
 * Surya Lagna whole-sign wheel: the sign holding the sidereal Sun is house 1,
 * so no birth time is needed. The slow-planet switch shows why people born close
 * together share much of the same wheel.
 */
export const SuryaLagnaWheel: React.FC<SuryaLagnaWheelProps> = ({ birthInput }) => {
  const risingKnown = tropicalAscendant(birthInput) !== null;
  const [useRising, setUseRising] = useState(true);
  const rising = risingKnown && useRising;
  const chart = useMemo(
    () => computeSuryaLagnaChart(birthInput, rising ? 'rising' : 'sun'),
    [birthInput, rising],
  );
  const [showSlow, setShowSlow] = useState(false);
  const [activeHouse, setActiveHouse] = useState(1);

  const selected = chart.houses[activeHouse - 1] ?? chart.houses[0];
  const selectedSign = signIndex(selected.rashi);
  const sunSign = signIndex(chart.sunRashi);
  const notes = signNotes(selected.rashi);
  const studies = studiesFor(selected.house, selected.bodies.map((b) => b.id));
  const step = (by: number) => setActiveHouse((h) => ((h - 1 + by + 12) % 12) + 1);

  return (
    <div className="surya-wrap">
      <div className="surya-header">
        <div>
          <span className="micro-label">
            {rising ? 'Lagna · Your rising-sign house wheel' : 'Surya Lagna · Your Sun-based house wheel (exploratory)'}
          </span>
          <p className="surya-sub">
            {rising
              ? `The wheel starts from your rising sign, ${chart.houses[0].rashi}.`
              : `The wheel starts from your Sun's sign, ${chart.sunRashi}, so no birth time is needed. Add a birth time and place for your rising sign.`}{' '}
            Tap a slice to see what that area of life is about.
          </p>
          {risingKnown && (
            <button type="button" className="solo-clear-btn" onClick={() => setUseRising((v) => !v)}>
              {rising ? 'Switch to the Sun-based wheel' : 'Switch to the rising-sign wheel'}
            </button>
          )}
        </div>
        <button
          type="button"
          className={`ghost-pill ghost-pill-light filter-pill${showSlow ? ' is-selected' : ''}`}
          aria-pressed={showSlow}
          onClick={() => setShowSlow((v) => !v)}
        >
          {showSlow ? 'Showing slow planets' : 'Show slow planets'}
        </button>
      </div>

      {showSlow && (
        <div className="confound-banner" role="note">
          <strong>Why people born close together look alike:</strong> Jupiter stays in a sign for about a
          year, Saturn for 2.5, Uranus for 7 and Neptune for 14. They are highlighted here and the fast
          planets are faded. A study that ignores this can mistake shared birth years for an astrological
          pattern (Projects 30 and 36).
        </div>
      )}

      <div className="surya-grid">
        <div className="surya-svg-box">
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="surya-svg"
            role="group"
            aria-label={`Twelve-house wheel starting at ${chart.houses[0].rashi}`}
          >
            {chart.houses.map((h, idx) => {
              const sign = signIndex(h.rashi);
              const mid = idx * 30 + 15;
              const label = toXY(mid, (R_OUTER + R_SIGNS) / 2);
              const number = toXY(mid, R_INNER + 13);
              const active = activeHouse === h.house;

              return (
                <g
                  key={h.house}
                  className="surya-wedge"
                  tabIndex={0}
                  role="button"
                  aria-pressed={active}
                  aria-label={`House ${h.house}, ${h.rashi}, ${h.domain}. Planets: ${h.bodies.map((b) => b.name).join(', ') || 'none'}`}
                  onClick={() => setActiveHouse(h.house)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveHouse(h.house);
                    }
                  }}
                >
                  <path d={segment(idx * 30, R_SIGNS, R_INNER)} fill={active ? '#f1ece4' : '#ffffff'} stroke="#d8d2c8" />
                  <path
                    d={segment(idx * 30, R_OUTER, R_SIGNS)}
                    fill={active ? '#161412' : ELEMENTS[sign % 4].tint}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <g color={active ? '#ffffff' : '#161412'} transform={`translate(${label.x - 11} ${label.y - 19})`}>
                    <ZodiacGlyph index={sign} size={22} />
                  </g>
                  <text x={label.x} y={label.y + 17} textAnchor="middle" fontFamily={SANS} fontSize="10" fontWeight="500" fill={active ? '#ffffff' : '#161412'}>
                    {SIGNS[sign].rashi}
                  </text>
                  <text x={number.x} y={number.y + 3.5} textAnchor="middle" fontFamily={SANS} fontSize="10" fontWeight={active ? '700' : '400'} fill="#6b645d">
                    {h.house}
                  </text>

                  {h.bodies.map((b, i) => {
                    const at = bodyPosition(idx, i, h.bodies.length);
                    const slow = b.speedClass !== 'personal';
                    return (
                      <g key={b.id} opacity={showSlow && !slow ? 0.2 : 1}>
                        <title>{b.name}</title>
                        {showSlow && slow && <circle cx={at.x} cy={at.y} r="13.5" fill="none" stroke="#161412" strokeWidth="1.5" />}
                        <circle cx={at.x} cy={at.y} r="10.5" fill={BODY_THEMES[b.id]?.color ?? '#161412'} />
                        <text x={at.x} y={at.y + 3.5} textAnchor="middle" fontFamily={SANS} fontSize="9.5" fontWeight="600" fill="#ffffff">
                          {b.short}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}

            <circle cx={CENTER} cy={CENTER} r={R_INNER} fill="#161412" />
            <g color="#ffffff" transform={`translate(${CENTER - 16} ${CENTER - 32})`}>
              <ZodiacGlyph index={sunSign} size={32} />
            </g>
            <text x={CENTER} y={CENTER + 18} textAnchor="middle" fontFamily={SANS} fontSize="11" fill="#ffffff">
              {chart.sunRashi}
            </text>
            <text x={CENTER} y={CENTER + 33} textAnchor="middle" fontFamily={SANS} fontSize="9" fill="#bdb6ad">
              your Sun sign
            </text>
          </svg>

          <ul className="surya-elements" aria-label="Slice colours">
            {ELEMENTS.map((e) => (
              <li key={e.name}>
                <span style={{ background: e.tint }} aria-hidden="true" />
                {e.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="surya-detail" aria-live="polite">
          <div className="surya-detail-head">
            <span className="sign-medallion">
              <ZodiacGlyph index={selectedSign} size={28} />
            </span>
            <div>
              <div className="micro-label">
                House {selected.house} · {selected.rashi} ({SIGNS[selectedSign].name})
              </div>
              <h3 className="surya-house-title">{selected.domain}</h3>
            </div>
          </div>
          {notes && (
            <div className="surya-note">
              <h4 className="micro-inline">About {selected.rashi}</h4>
              <p>{notes.description}</p>
              <p className="surya-note-small">
                Themes: {notes.themes.join(', ')}. Source: {notes.source} ({notes.sourceStatus}).
              </p>
            </div>
          )}

          <p className="surya-house-desc">
            {selected.bodies.length > 0
              ? 'On your birth date these were here:'
              : 'No planet was here on your birth date. That is common, and it does not mean this area is weak.'}
          </p>

          {selected.bodies.length > 0 && (
            <ul className="surya-body-list">
              {selected.bodies.map((b) => (
                <li key={b.id} className={showSlow && b.speedClass !== 'personal' ? 'is-cohort' : undefined}>
                  <span className="surya-body-name">
                    <span className="surya-dot" style={{ background: BODY_THEMES[b.id]?.color }} aria-hidden="true" />
                    <strong>{b.name}</strong>: {BODY_THEMES[b.id]?.theme}
                  </span>
                  <span className="surya-body-meta">
                    {(b.siderealLon % 30).toFixed(1)}° {b.rashi} · {b.signDuration}
                  </span>
                  <PlanetInHouseNote bodyId={b.id} house={selected.house} />
                </li>
              ))}
            </ul>
          )}

          <div className="surya-note">
            <h4 className="micro-inline">Putting it together</h4>
            <p>
              For you, the area of {selected.domain.toLowerCase()} is read through {selected.rashi}
              {selected.bodies.length > 0
                ? `, with the focus of ${selected.bodies.map((b) => BODY_THEMES[b.id]?.theme).join('; ')}.`
                : '.'}{' '}
              Treat it as a prompt to reflect on, not a forecast.
            </p>
            {notes?.tryThis && (
              <p>
                <strong>Try this:</strong> {notes.tryThis}
              </p>
            )}
          </div>

          <p className="surya-note surya-note-small">
            Classical source: <a href={CLASSICAL_SOURCE.url} target="_blank" rel="noreferrer">Brihat Jataka</a>,
            translated by {CLASSICAL_SOURCE.translator} ({CLASSICAL_SOURCE.year}), public domain. It was written
            for houses counted from the rising sign{rising ? '' : ', so it fits this Sun-based wheel only loosely'}.
            Harsh or dated verdicts are not shown.
          </p>

          <details className="surya-note">
            <summary>What the research found ({studies.length})</summary>
            <ul>
              {studies.map((p) => (
                <li key={p.id}>
                  <strong>{p.title}</strong> · {p.verdict} · {p.sample}. {p.finding}
                </li>
              ))}
            </ul>
            <p className="surya-note-small">
              Independent exploratory projects, not peer reviewed. None of them tests this exact house.
            </p>
          </details>

          <div className="surya-nav">
            <button type="button" className="ghost-pill ghost-pill-light" onClick={() => step(-1)}>
              Previous house
            </button>
            <button type="button" className="ghost-pill ghost-pill-light" onClick={() => step(1)}>
              Next house
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
