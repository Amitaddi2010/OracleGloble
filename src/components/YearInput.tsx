import React, { useState } from 'react';

interface YearInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur' | 'type' | 'min' | 'max'> {
  value: number;
  onCommit: (year: number) => void;
}

/**
 * Year field that lets the user type freely: the partial text is held locally and
 * only reported once it is a full year in range. Leaving the field drops any
 * unfinished text and shows the last valid year again.
 */
export const YearInput: React.FC<YearInputProps> = ({ value, onCommit, ...rest }) => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      {...rest}
      type="number"
      min={1900}
      max={2100}
      value={draft ?? String(value)}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        const year = Number(text);
        if (Number.isInteger(year) && year >= 1900 && year <= 2100) onCommit(year);
      }}
      onBlur={() => setDraft(null)}
    />
  );
};
