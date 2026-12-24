import { describe, expect, it } from 'vitest';
import { clampBirthInput, computeVedicMoon } from './astroCalc';
import { birthInstant, tropicalAscendant } from './birthTime';
import { findPlace, PLACES } from '../data/places';

const delhi = findPlace('Delhi, India')!;
const london = findPlace('London, United Kingdom')!;
const birth = { year: 1994, month: 5, day: 18, time: '14:30' };

describe('birth time and place', () => {
  it('reads the time as local clock time, including daylight saving', () => {
    expect(birthInstant({ ...birth, place: delhi }).toISOString()).toBe('1994-05-18T09:00:00.000Z');
    expect(birthInstant({ ...birth, place: london }).toISOString()).toBe('1994-05-18T13:30:00.000Z');
    expect(birthInstant({ ...birth, month: 1, place: london }).toISOString()).toBe('1994-01-18T14:30:00.000Z');
  });

  it('keeps reading the time as UTC when there is no place', () => {
    expect(birthInstant(birth).toISOString()).toBe('1994-05-18T14:30:00.000Z');
  });

  it('keeps the place through clamping and matches the equivalent UTC time', () => {
    expect(clampBirthInput({ ...birth, place: delhi }).place).toEqual(delhi);
    expect(computeVedicMoon({ ...birth, place: delhi }).siderealLon).toBeCloseTo(
      computeVedicMoon({ ...birth, time: '09:00' }).siderealLon, 6,
    );
  });

  it('puts the rising degree near the Sun at sunrise and opposite it at sunset', () => {
    // Delhi, 21 March: sunrise about 06:25 IST; the Sun is near 0 degrees longitude
    const at = (time: string) => tropicalAscendant({ year: 2000, month: 3, day: 21, time, place: delhi })!;
    const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
    expect(gap(at('06:25'), 1)).toBeLessThan(4);
    expect(gap(at('18:33'), 181)).toBeLessThan(5);
    expect(tropicalAscendant({ year: 2000, month: 3, day: 21, place: delhi })).toBeNull();
  });

  it('lists only places with valid coordinates and time zones', () => {
    for (const p of PLACES) {
      expect(Math.abs(p.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(p.lon)).toBeLessThanOrEqual(180);
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone: p.tz })).not.toThrow();
    }
    expect(new Set(PLACES.map((p) => p.name)).size).toBe(PLACES.length);
  });
});
