import React, { useMemo, useState } from 'react';
import { calculateAllTraditions, daysInMonth } from '../engine/astroCalc';
import { rankThemes } from '../engine/ranking';
import type { BirthInput, RankedThemeResult, TraditionKey } from '../engine/types';
import { YearInput } from './YearInput';

interface CompareDatesProps {
  primaryInput: BirthInput;
  primaryRanked: RankedThemeResult[];
  userWeights: Record<TraditionKey, number>;
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const CompareDates: React.FC<CompareDatesProps> = ({
  primaryInput,
  primaryRanked,
  userWeights,
}) => {
  const [open, setOpen] = useState(false);
  const [other, setOther] = useState<BirthInput>({ year: 1996, month: 11, day: 8 });

  const otherRanked = useMemo(() => {
    const matches = calculateAllTraditions(other, userWeights);
    return rankThemes(matches, other);
  }, [other, userWeights]);

  const maxDays = daysInMonth(other.year, other.month);
  const days = Array.from({ length: maxDays }, (_, i) => i + 1);

  const primaryByKey = useMemo(() => {
    const m = new Map<string, RankedThemeResult>();
    primaryRanked.forEach((r) => m.set(r.theme.key, r));
    return m;
  }, [primaryRanked]);

  const otherByKey = useMemo(() => {
    const m = new Map<string, RankedThemeResult>();
    otherRanked.forEach((r) => m.set(r.theme.key, r));
    return m;
  }, [otherRanked]);

  const sharedTop = primaryRanked[0].theme.key === otherRanked[0].theme.key
    ? primaryRanked[0].theme.label
    : null;

  return (
    <div className="compare-wrap">
      <div className="compare-toggle-row">
        <div>
          <span className="micro-inline">Compare Two Dates</span>
          <span className="compare-sub">
            Creative thematic overlap only — never relationship compatibility.
          </span>
        </div>
        <button
          type="button"
          className={`ghost-pill ghost-pill-light${open ? ' is-selected' : ''}`}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Hide comparison' : 'Compare date'}
        </button>
      </div>

      {open && (
        <div className="compare-panel">
          <div className="compare-inputs">
            <label className="field">
              <span className="micro-label">Second Month</span>
              <select
                className="hairline-input"
                value={other.month}
                onChange={(e) => {
                  const month = Number(e.target.value);
                  setOther({ ...other, month, day: Math.min(other.day, daysInMonth(other.year, month)) });
                }}
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1}>{m}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="micro-label">Day</span>
              <select
                className="hairline-input"
                value={Math.min(other.day, maxDays)}
                onChange={(e) => setOther({ ...other, day: Number(e.target.value) })}
              >
                {days.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="micro-label">Year</span>
              <YearInput
                className="hairline-input"
                value={other.year}
                onCommit={(y) => {
                  setOther({ ...other, year: y, day: Math.min(other.day, daysInMonth(y, other.month)) });
                }}
              />
            </label>
          </div>

          <p className="compare-note">
            Comparing <strong>{primaryInput.year}-{String(primaryInput.month).padStart(2, '0')}-{String(primaryInput.day).padStart(2, '0')}</strong> (solid bar) against{' '}
            <strong>{other.year}-{String(other.month).padStart(2, '0')}-{String(other.day).padStart(2, '0')}</strong> (muted bar).{' '}
            {sharedTop
              ? `Both share ${sharedTop} as their top-ranked theme.`
              : `Top themes differ: ${primaryRanked[0].theme.label} vs. ${otherRanked[0].theme.label}.`}
          </p>

          <div className="compare-bars">
            {primaryRanked.map((rt) => {
              const a = primaryByKey.get(rt.theme.key)!.score;
              const b = otherByKey.get(rt.theme.key)!.score;
              const diff = a - b;
              return (
                <div key={rt.theme.key} className="compare-row">
                  <div className="compare-label">{rt.theme.label}</div>
                  <div className="compare-tracks">
                    <div className="compare-track">
                      <span className="compare-fill-a" style={{ width: `${a}%` }} />
                    </div>
                    <div className="compare-track">
                      <span className="compare-fill-b" style={{ width: `${b}%` }} />
                    </div>
                  </div>
                  <div className="compare-nums">
                    <span>{a}</span> / <span className="muted-num">{b}</span>
                    <span className="delta-num">{diff === 0 ? '±0' : diff > 0 ? `+${diff}` : diff}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
