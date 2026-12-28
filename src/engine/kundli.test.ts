import { Body, EclipticGeoMoon, Ecliptic, GeoVector, Horizon, Observer, SearchMoonNode, NextMoonNode, NodeEventKind, Rotation_ECT_EQD, RotateVector, Spherical, VectorFromSphere, EquatorFromVector } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { birthInstant, tropicalAscendant } from './birthTime';
import { computeKundli, meanLunarNode } from './kundli';
import type { BirthInput } from './types';

const DELHI = { name: 'Delhi, India', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' };
/** India's independence: a widely published chart */
const INDIA: BirthInput = { year: 1947, month: 8, day: 15, time: '00:00', place: DELHI };

describe('kundli', () => {
  it('matches the published chart for Indian independence', () => {
    const k = computeKundli(INDIA);
    expect(k.rising?.rashi).toBe('Vrishabha');
    expect(Math.floor(k.rising!.lon % 30)).toBe(7);
    const signs = Object.fromEntries(k.grahas.map((g) => [g.id, g.rashi]));
    expect(signs).toEqual({
      sun: 'Karka', moon: 'Karka', mercury: 'Karka', venus: 'Karka', saturn: 'Karka',
      mars: 'Mithuna', jupiter: 'Tula', rahu: 'Vrishabha', ketu: 'Vrishchika',
    });
    expect(k.grahas.find((g) => g.id === 'moon')!.nakshatra).toBe('Pushya');
    expect(k.houses[2].grahas).toHaveLength(5);
    expect(k.houses[2].rashi).toBe('Karka');
  });

  it('puts the rising degree on the eastern horizon', () => {
    const places = [DELHI, { ...DELHI, lat: -33.87, lon: 151.2, tz: 'Australia/Sydney' }, { ...DELHI, lat: 51.5, lon: -0.12, tz: 'Europe/London' }];
    for (const place of places) {
      for (const time of ['02:10', '08:40', '15:25', '21:55']) {
        const input = { year: 1994, month: 5, day: 18, time, place };
        const when = birthInstant(input);
        const vector = VectorFromSphere(new Spherical(0, tropicalAscendant(input)!, 1), when);
        const equator = EquatorFromVector(RotateVector(Rotation_ECT_EQD(when), vector));
        const sky = Horizon(when, new Observer(place.lat, place.lon, 0), equator.ra, equator.dec);
        expect(Math.abs(sky.altitude)).toBeLessThan(0.05);
        expect(sky.azimuth).toBeLessThan(180);
      }
    }
  });

  it('keeps Rahu near the point where the Moon really crosses the ecliptic', () => {
    let node = SearchMoonNode(new Date(Date.UTC(1950, 0, 1)));
    for (let i = 0; i < 60; i++) {
      const when = node.time.date;
      const crossing = EclipticGeoMoon(when).lon + (node.kind === NodeEventKind.Ascending ? 0 : 180);
      const gap = ((crossing - meanLunarNode(when) + 540) % 360) - 180;
      // The mean node smooths out a wobble of up to about 1.7 degrees
      expect(Math.abs(gap)).toBeLessThan(1.9);
      node = NextMoonNode(node);
    }
  });

  it('keeps Ketu opposite Rahu and gives every graha one house', () => {
    for (let year = 1900; year <= 2100; year += 7) {
      const k = computeKundli({ year, month: 1 + (year % 12), day: 11, time: '06:30', place: DELHI });
      const [rahu, ketu] = ['rahu', 'ketu'].map((id) => k.grahas.find((g) => g.id === id)!);
      expect(Math.abs(ketu.house - rahu.house)).toBe(6);
      expect(k.houses.flatMap((h) => h.grahas)).toHaveLength(9);
      expect(k.houses[0].rashi).toBe(k.rising!.rashi);
    }
  });

  it('marks planets that move backwards, and only those', () => {
    const retrograde = (year: number, month: number, day: number) =>
      computeKundli({ year, month, day }).grahas.filter((g) => g.retrograde).map((g) => g.id);
    // Published stations: Mercury retrograde 1 to 25 April 2024, Mars 6 December 2024 to 24 February 2025
    expect(retrograde(2024, 4, 12)).toEqual(['mercury']);
    expect(retrograde(2025, 1, 15)).toContain('mars');
    expect(retrograde(2025, 3, 5)).not.toContain('mars');
    expect(Ecliptic(GeoVector(Body.Mars, new Date(Date.UTC(2025, 0, 16)), true)).elon)
      .toBeLessThan(Ecliptic(GeoVector(Body.Mars, new Date(Date.UTC(2025, 0, 15)), true)).elon);
  });

  it('counts from the Moon when the time or place is missing', () => {
    for (const input of [{ ...INDIA, time: undefined }, { ...INDIA, place: undefined }]) {
      const k = computeKundli(input);
      expect(k.anchor).toBe('moon');
      expect(k.rising).toBeNull();
      expect(k.houses[0].grahas.map((g) => g.id)).toContain('moon');
    }
    expect(computeKundli(INDIA, 'moon').houses[0].rashi).toBe('Karka');
  });

  it('says when a few minutes, or an unknown time, could change the sign', () => {
    let rising = 0;
    let moon = 0;
    for (let minute = 0; minute < 1440; minute += 5) {
      const time = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
      if (computeKundli({ ...INDIA, time }).risingUnsure) rising++;
    }
    for (let day = 1; day <= 28; day++) {
      if (computeKundli({ year: 1994, month: 2, day, place: DELHI }).moonUnsure) moon++;
    }
    // Twelve sign changes a day, each with a ten-minute window of doubt
    expect(rising).toBeGreaterThanOrEqual(22);
    expect(rising).toBeLessThanOrEqual(36);
    // The Moon changes sign roughly every 2.3 days
    expect(moon).toBeGreaterThanOrEqual(11);
    expect(moon).toBeLessThanOrEqual(13);
    expect(computeKundli(INDIA).moonUnsure).toBeNull();
  });
});
