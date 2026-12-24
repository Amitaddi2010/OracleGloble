import { describe, expect, it } from 'vitest';
import { calculateAllTraditions, DEFAULT_USER_WEIGHTS } from './astroCalc';
import { ACTIONS, MOON_PLACES, STAR_TONES } from './dailyContent';
import { computeDailyReading } from './dailyGuidance';
import { rankThemes } from './ranking';

const BANNED = /\b(die|death|fatal|cure|diagnos|cancer|disease|lottery|millionaire|guaranteed income|accura(te|cy))\b/i;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const birth = { year: 1994, month: 5, day: 18 };
const bp = rankThemes(calculateAllTraditions(birth, DEFAULT_USER_WEIGHTS), birth);
const year = Array.from({ length: 365 }, (_, i) =>
  computeDailyReading(birth, bp, new Date(2027, 0, 1 + i)),
);

describe('daily reading', () => {
  it('is the same every time for the same person and day', () => {
    const day = new Date(2026, 11, 24);
    const r = computeDailyReading(birth, bp, day);
    expect(computeDailyReading(birth, bp, day)).toEqual(r);
    expect(r.areas).toHaveLength(5);
    expect(r.areas[0].key).toBe(r.mainTheme);
  });

  it('never repeats yesterday’s headline and varies across a year', () => {
    year.slice(1).forEach((r, i) => expect(r.headline).not.toBe(year[i].headline));
    expect(new Set(year.map((r) => r.headline)).size).toBe(36);
    expect(new Set(year.map((r) => r.mainTheme)).size).toBe(5);
  });

  it('offers three different kinds of action', () => {
    year.forEach((r) => expect(new Set(r.actions.map((a) => a.habit)).size).toBe(3));
  });

  it('differs between people with different birth Moons', () => {
    const other = { year: 1987, month: 11, day: 2 };
    const theirs = computeDailyReading(other, bp, new Date(2027, 0, 1));
    expect(theirs.why).not.toBe(year[0].why);
  });

  it('flags an uncertain Moon only when the birth time is missing', () => {
    const dates = Array.from({ length: 30 }, (_, i) => ({ year: 1990, month: 3, day: i + 1 }));
    const flagged = dates.filter((d) => computeDailyReading(d, bp).birthTimeNote);
    expect(flagged.length).toBeGreaterThan(0);
    expect(computeDailyReading({ ...flagged[0], time: '09:00' }, bp).birthTimeNote).toBeNull();
  });

  it('keeps all copy free of banned claims and emoji', () => {
    const copy = JSON.stringify([MOON_PLACES, STAR_TONES, ACTIONS]);
    expect(copy).not.toMatch(BANNED);
    expect(copy).not.toMatch(EMOJI);
  });
});
