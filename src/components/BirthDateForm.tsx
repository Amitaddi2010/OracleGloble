import React from 'react';
import { daysInMonth } from '../engine/astroCalc';
import type { BirthInput } from '../engine/types';
import { YearDial } from './YearDial';
import { YearInput } from './YearInput';
import { PlaceSelect } from './PlaceSelect';

interface BirthDateFormProps {
  value: BirthInput;
  onChange: (next: BirthInput) => void;
  onClearLocal: () => void;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const BirthDateForm: React.FC<BirthDateFormProps> = ({
  value,
  onChange,
  onClearLocal,
}) => {
  const maxDays = daysInMonth(value.year, value.month);
  const days = Array.from({ length: maxDays }, (_, i) => i + 1);

  return (
    <section className="editorial-section birth-section" aria-labelledby="birth-form-heading">
      <div className="section-head section-head-row">
        <div>
          <h2 id="birth-form-heading" className="whisper-heading">
            Birth details
          </h2>
          <p className="section-note">
            Add your birth time and city for a closer reading and your rising sign.
          </p>
        </div>
        <span className="pill-tag pill-tag-light">No account needed</span>
      </div>

      <div className="birth-grid birth-grid-4">
        <label className="field">
          <span className="micro-label">Month</span>
          <select
            className="hairline-input"
            value={value.month}
            onChange={(e) => {
              const month = Number(e.target.value);
              const clampedDay = Math.min(value.day, daysInMonth(value.year, month));
              onChange({ ...value, month, day: clampedDay });
            }}
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="micro-label">Day</span>
          <select
            className="hairline-input"
            value={Math.min(value.day, maxDays)}
            onChange={(e) => onChange({ ...value, day: Number(e.target.value) })}
          >
            {days.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="micro-label">Year</span>
          <YearInput
            className="hairline-input"
            value={value.year}
            onCommit={(year) => {
              const clampedDay = Math.min(value.day, daysInMonth(year, value.month));
              onChange({ ...value, year, day: clampedDay });
            }}
          />
        </label>

        <label className="field">
          <span className="micro-label">Birth time (optional)</span>
          <input
            className="hairline-input"
            type="time"
            value={value.time ?? ''}
            onChange={(e) => onChange({ ...value, time: e.target.value || undefined })}
            aria-label="Optional birth time for Moon sign, birth star and rising sign"
          />
        </label>

        <div className="field">
          <span className="micro-label">Birth place</span>
          <PlaceSelect
            className="hairline-input"
            value={value.place}
            onSelect={(place) => onChange({ ...value, place })}
          />
        </div>
      </div>

      {value.time && !value.place && (
        <p className="kundli-notice" role="status">Add your birth city too. Without it, we can’t tell which time zone your birth time is in.</p>
      )}

      <YearDial
        year={Math.min(2030, Math.max(1950, value.year))}
        onChange={(year) => {
          const clampedDay = Math.min(value.day, daysInMonth(year, value.month));
          onChange({ ...value, year, day: clampedDay });
        }}
      />

      <p className="app-note">
        <button type="button" className="text-link-clean" onClick={onClearLocal}>
          Clear my birth details
        </button>
      </p>
    </section>
  );
};
