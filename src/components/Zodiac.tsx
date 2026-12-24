import React, { useMemo } from 'react';
import { computeVedicMoon, matchWestern } from '../engine/astroCalc';
import type { BirthInput } from '../engine/types';

/** Line drawings of the twelve signs on a 24x24 grid, in zodiac order. */
export const SIGNS = [
  { name: 'Aries', rashi: 'Mesha', d: 'M12 21V9M12 9C12 5 10 3 7.5 3S3.5 5 3.5 7.5 5 11 6.5 11M12 9c0-4 2-6 4.5-6s4 2 4 4.5S19 11 17.5 11' },
  { name: 'Taurus', rashi: 'Vrishabha', d: 'M12 9.5a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5ZM4 3c3 0 4 2 5 4s2 2.5 3 2.5 2-.5 3-2.5 2-4 5-4' },
  { name: 'Gemini', rashi: 'Mithuna', d: 'M4 3.5c5 2.5 11 2.5 16 0M4 20.5c5-2.5 11-2.5 16 0M9 5.3v13.4M15 5.3v13.4' },
  { name: 'Cancer', rashi: 'Karka', d: 'M3 9c2-4 6-5 10-5 3 0 6 1 8 3M21 15c-2 4-6 5-10 5-3 0-6-1-8-3M7 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM17 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z' },
  { name: 'Leo', rashi: 'Simha', d: 'M7 12a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM10 14c0-3-2-4-2-7a5 5 0 0 1 10 0c0 4-4 7-4 10.5a3 3 0 0 0 5.5 1.5' },
  { name: 'Virgo', rashi: 'Kanya', d: 'M3 5c2 0 2.5 1 2.5 3v10M5.5 8c0-2 1-3 2.5-3s2.5 1 2.5 3v10M10.5 8c0-2 1-3 2.5-3s2.5 1 2.5 3v8c0 3 2 5 4.5 5M15.5 11c1-2 5-2 5 1.5s-3 6-7.5 8' },
  { name: 'Libra', rashi: 'Tula', d: 'M3 20h18M3 16h5.5v-1a6 6 0 1 1 7 0v1H21' },
  { name: 'Scorpio', rashi: 'Vrishchika', d: 'M3 5c2 0 2.5 1 2.5 3v10M5.5 8c0-2 1-3 2.5-3s2.5 1 2.5 3v10M10.5 8c0-2 1-3 2.5-3s2.5 1 2.5 3v8c0 2 1 3 2.5 3h3M18.5 16.5 21 19l-2.5 2.5' },
  { name: 'Sagittarius', rashi: 'Dhanu', d: 'M4 20 20 4M11 4h9v9M7 11l6 6' },
  { name: 'Capricorn', rashi: 'Makara', d: 'M3 5c3 0 4 2 4 5v6M7 10c0-3 1.5-5 3.5-5S14 7 14 10v4c0 4-1 7-4 7M14 14c1-2 6-2 6 1.5s-4 4.5-6 1' },
  { name: 'Aquarius', rashi: 'Kumbha', d: 'm3 10 4-3 3.5 3L14 7l3.5 3L21 7M3 17l4-3 3.5 3 3.5-3 3.5 3 3.5-3' },
  { name: 'Pisces', rashi: 'Meena', d: 'M5 3c4 3 5 6 5 9s-1 6-5 9M19 3c-4 3-5 6-5 9s1 6 5 9M4 12h16' },
] as const;

/** Index of a sign from its Western or Vedic name, or -1 for any other label. */
export function signIndex(label: string): number {
  return SIGNS.findIndex((s) => s.name === label || s.rashi === label);
}

export const ZodiacGlyph: React.FC<{ index: number; size?: number }> = ({ index, size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d={SIGNS[index].d} />
  </svg>
);

/** Indexes of the Western Sun sign and the Vedic Moon sign for a birth. */
function useSigns(birthInput: BirthInput) {
  return useMemo(() => {
    const western = matchWestern(birthInput).entry.id.replace('west-', '');
    return {
      sun: SIGNS.findIndex((s) => s.name.toLowerCase() === western),
      moon: Math.floor(computeVedicMoon(birthInput).siderealLon / 30) % 12,
    };
  }, [birthInput]);
}

/** The person's own two signs, as badges. */
export const YourSigns: React.FC<{ birthInput: BirthInput }> = ({ birthInput }) => {
  const { sun, moon } = useSigns(birthInput);
  return (
    <ul className="your-signs" aria-label="Your signs">
      <li>
        <span className="sign-medallion"><ZodiacGlyph index={moon} size={28} /></span>
        <span>
          <small>Moon sign (Vedic)</small>
          <strong>{SIGNS[moon].rashi} · {SIGNS[moon].name}</strong>
        </span>
      </li>
      <li>
        <span className="sign-medallion"><ZodiacGlyph index={sun} size={28} /></span>
        <span>
          <small>Sun sign (Western)</small>
          <strong>{SIGNS[sun].name}</strong>
        </span>
      </li>
    </ul>
  );
};

/** All twelve signs, with the person's Sun sign marked. */
export const ZodiacStrip: React.FC<{ birthInput: BirthInput }> = ({ birthInput }) => {
  const { sun } = useSigns(birthInput);
  return (
    <ol className="zodiac-strip" aria-label="The twelve zodiac signs">
      {SIGNS.map((sign, i) => (
        <li key={sign.name} className={i === sun ? 'is-yours' : undefined}>
          <ZodiacGlyph index={i} size={30} />
          <span>{sign.name}</span>
          {i === sun && <span className="sr-only">(your Sun sign)</span>}
        </li>
      ))}
    </ol>
  );
};
