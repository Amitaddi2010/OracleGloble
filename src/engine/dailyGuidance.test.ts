import { describe, expect, it } from 'vitest';
import { calculateAllTraditions, DEFAULT_USER_WEIGHTS } from './astroCalc';
import { ACTIONS, MOON_PLACES, STAR_TONES } from './dailyContent';
import { DAY_AHEAD, DAY_TONES, dayTone } from './dayAhead';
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

  it('has fuller guidance for every place the Moon can hold', () => {
    expect(DAY_AHEAD).toHaveLength(MOON_PLACES.length);
    expect(new Set(year.map((r) => r.ahead.work)).size).toBe(12);
    expect(new Set(year.map((r) => r.tone.title)).size).toBe(3);
  });

  it('labels the day from the Moon sign and star counts', () => {
    expect(dayTone(10, 1)).toBe('open'); // 11th sign, 2nd star
    expect(dayTone(7, 2)).toBe('gentle'); // 8th sign, 3rd star
    expect(dayTone(7, 1)).toBe('steady'); // one of each
  });

  it('shows tomorrow exactly as tomorrow will read', () => {
    year.slice(1).forEach((r, i) => {
      expect(year[i].tomorrow).toEqual({ headline: r.headline, tone: r.tone.title });
    });
  });

  it('follows the Moon from sign to sign without gaps', () => {
    year.forEach((r, i) => {
      const last = r.moonPath[r.moonPath.length - 1];
      if (i < 364) expect(year[i + 1].moonPath[0].signIndex).toBe(last.signIndex);
      if (r.moonPath.length === 2) {
        expect(last.signIndex).toBe((r.moonPath[0].signIndex + 1) % 12);
        const from = last.from!;
        expect([from.getFullYear(), from.getMonth(), from.getDate()]).toEqual([2027, new Date(2027, 0, 1 + i).getMonth(), new Date(2027, 0, 1 + i).getDate()]);
      }
    });
    // The Moon circles the zodiac about 13.4 times a year, crossing 12 borders each time
    const changes = year.filter((r) => r.moonPath.length === 2).length;
    expect(changes).toBeGreaterThan(155);
    expect(changes).toBeLessThan(165);
  });

  it('keeps all copy free of banned claims and emoji', () => {
    const copy = JSON.stringify([MOON_PLACES, STAR_TONES, ACTIONS, DAY_AHEAD, DAY_TONES]);
    expect(copy).not.toMatch(BANNED);
    expect(copy).not.toMatch(EMOJI);
  });
});
