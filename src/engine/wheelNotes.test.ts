import { describe, expect, it } from 'vitest';
import { computeSuryaLagnaChart } from './astroCalc';
import planetHouses from '../data/planetHouses.json';
import { findPlace } from '../data/places';
import { planetInHouse, signNotes, studiesFor } from './wheelNotes';

describe('house wheel explanations', () => {
  it('finds a sign description and something to try for all twelve signs', () => {
    const chart = computeSuryaLagnaChart({ year: 1994, month: 5, day: 18 });
    for (const house of chart.houses) {
      const notes = signNotes(house.rashi);
      expect(notes?.description, house.rashi).toBeTruthy();
      expect(notes?.tryThis, house.rashi).toBeTruthy();
      expect(notes?.themes.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('has a gentle note for seven planets in all twelve houses', () => {
    for (const id of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']) {
      for (let house = 1; house <= 12; house++) expect(planetInHouse(id, house)?.house).toBe(house);
    }
    expect(planetInHouse('neptune', 1)).toBeNull();
    const shown = JSON.stringify(planetHouses.planets);
    expect(shown).not.toMatch(/\b(die|death|disease|blind|poor|enemy|sinner|wicked|cruel|rich)\b/i);
  });

  it('starts from the rising sign only when time and place are known', () => {
    const date = { year: 1994, month: 5, day: 18 };
    const full = { ...date, time: '14:30', place: findPlace('Delhi, India') };
    expect(computeSuryaLagnaChart(full, 'rising').houses[0].rashi).toBe('Kanya');
    expect(computeSuryaLagnaChart(full).houses[0].rashi).toBe('Vrishabha');
    expect(computeSuryaLagnaChart(date, 'rising').houses[0].rashi).toBe('Vrishabha');
  });

  it('lists the wheel study first and adds matching ones', () => {
    expect(studiesFor(2, []).map((p) => p.id)).toEqual(['18']);
    expect(studiesFor(7, ['saturn', 'uranus', 'neptune']).map((p) => p.id)).toEqual(['18', '26', '11', '36']);
  });
});
