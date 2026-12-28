import { describe, expect, it } from 'vitest';
import dashaThemes from '../data/dashaThemes.json';
import { computeDasha, cyclePosition, DASHA_YEARS, periodAt } from './dasha';
import type { BirthInput } from './types';

const DELHI = { name: 'Delhi, India', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' };
const INDIA: BirthInput = { year: 1947, month: 8, day: 15, time: '00:00', place: DELHI };
const NOW = new Date(Date.UTC(2026, 11, 28));
const YEAR = 365.25 * 86400000;

describe('Vimshottari dasha', () => {
  it('matches the published periods for Indian independence', () => {
    const { nakshatra, periods } = computeDasha(INDIA, NOW);
    expect(nakshatra).toBe('Pushya');
    expect(periods.map((p) => p.lord)).toEqual([
      'saturn', 'mercury', 'ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter',
    ]);
    // Published: each of these began in September
    const starts = periods.slice(1, 7).map((p) => p.start.toISOString().slice(0, 7));
    expect(starts).toEqual(['1965-09', '1982-09', '1989-09', '2009-09', '2015-09', '2025-09']);
  });

  it('runs without gaps, with sub-periods that fill each period and open with its own lord', () => {
    for (let day = 1; day <= 28; day++) {
      const { birth, periods } = computeDasha({ year: 1994, month: 2, day, time: '08:15', place: DELHI }, NOW);
      expect(periods).toHaveLength(9);
      expect(new Set(periods.map((p) => p.lord)).size).toBe(9);
      expect(periods[0].start).toEqual(birth);
      periods.forEach((p, i) => {
        if (i > 0) {
          expect(p.start).toEqual(periods[i - 1].end);
          expect(p.subs).toHaveLength(9);
          expect(p.subs[0].lord).toBe(p.lord);
          expect((p.end.getTime() - p.start.getTime()) / YEAR).toBeCloseTo(DASHA_YEARS.find((d) => d.id === p.lord)!.years, 5);
        }
        expect(p.subs[0].start).toEqual(p.start);
        expect(Math.abs(p.subs.at(-1)!.end.getTime() - p.end.getTime())).toBeLessThan(10);
        p.subs.slice(1).forEach((s, n) => expect(s.start).toEqual(p.subs[n].end));
      });
    }
  });

  it('places the edges of the nakshatras correctly', () => {
    const star = 360 / 27;
    expect(cyclePosition(0)).toBe(0);
    expect(cyclePosition(star * 0.5)).toBeCloseTo(3.5, 9);
    expect(cyclePosition(star * 1.5)).toBeCloseTo(17, 9);
    expect(cyclePosition(star * 9.5)).toBeCloseTo(3.5, 9);
    expect(cyclePosition(star * 26.5)).toBeCloseTo(111.5, 9);
  });

  it('finds the current period, and none before birth or after the cycle', () => {
    const { periods } = computeDasha(INDIA, NOW);
    expect(periodAt(periods, NOW)?.lord).toBe('mars');
    expect(periodAt(periodAt(periods, NOW)!.subs, NOW)?.lord).toBe('rahu');
    expect(periodAt(periods, new Date(Date.UTC(1940, 0, 1)))).toBeUndefined();
    expect(periodAt(periods, new Date(Date.UTC(2090, 0, 1)))).toBeUndefined();
  });

  it('is honest about a missing time or place', () => {
    expect(computeDasha(INDIA, NOW).unsure).toBeNull();
    for (const input of [{ ...INDIA, time: undefined }, { ...INDIA, place: undefined }]) {
      const { unsure } = computeDasha(input, NOW);
      expect(unsure!.years).toBeGreaterThanOrEqual(5);
      expect(unsure!.lordsNow).toContain('mars');
      expect(unsure!.lordsNow.length).toBeGreaterThan(1);
    }
  });

  it('has a theme for every lord, with no promises or fear', () => {
    const banned = /\b(will|die|death|fatal|disease|illness|cure|rich|wealthy|lucky|unlucky|guarantee\w*|danger\w*|suffer\w*|accurate)\b/i;
    expect(Object.keys(dashaThemes.lords).sort()).toEqual(DASHA_YEARS.map((d) => d.id).sort());
    for (const text of Object.values(dashaThemes.lords).flatMap((t) => Object.values(t))) expect(text).not.toMatch(banned);
  });
});
