import React from 'react';
import { daysInMonth } from '../engine/astroCalc';
import type { BirthInput } from '../engine/types';
import { YearInput } from './YearInput';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Day, month and year in one bar. Keeps the rest of the birth details. */
export const DateFields: React.FC<{
  value: BirthInput;
  onChange: (next: BirthInput) => void;
  label?: string;
}> = ({ value, onChange, label = 'Your birth date' }) => {
  const set = (year: number, month: number, day: number) =>
    onChange({ ...value, year, month, day: Math.min(day, daysInMonth(year, month)) });
  return (
    <div className="date-fields" role="group" aria-label={label}>
      <select aria-label="Birth day" value={value.day} onChange={(e) => set(value.year, value.month, Number(e.target.value))}>
        {Array.from({ length: daysInMonth(value.year, value.month) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
      <select aria-label="Birth month" value={value.month} onChange={(e) => set(value.year, Number(e.target.value), value.day)}>
        {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
      </select>
      <YearInput
        aria-label="Birth year"
        inputMode="numeric"
        value={value.year}
        onCommit={(year) => set(year, value.month, value.day)}
      />
    </div>
  );
};
