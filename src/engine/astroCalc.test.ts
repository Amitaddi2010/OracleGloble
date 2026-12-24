import { describe, expect, it } from 'vitest';
import {
  calculateAllTraditions,
  clampBirthInput,
  clampUserWeight,
  computeSuryaLagnaChart,
  computeTropicalSunLongitude,
  computeVedicMoon,
  DEFAULT_USER_WEIGHTS,
  getWuXingForLunarYear,
  matchCeltic,
  matchChinese,
  matchMayan,
  matchNumerology,
  matchVedic,
  matchWestern,
  toJulianDayNumber,
  TRADITIONS_DB,
} from './astroCalc';
import { rankThemes } from './ranking';

describe('Date boundary unit tests', () => {
  describe('Western Tropical cusps', () => {
    it('handles year-wrap Capricorn correctly', () => {
      expect(matchWestern({ year: 1995, month: 12, day: 21 }).entry.sign).toBe('Sagittarius');
      expect(matchWestern({ year: 1995, month: 12, day: 22 }).entry.sign).toBe('Capricorn');
      expect(matchWestern({ year: 1996, month: 1, day: 19 }).entry.sign).toBe('Capricorn');
      expect(matchWestern({ year: 1996, month: 1, day: 20 }).entry.sign).toBe('Aquarius');
      expect(matchWestern({ year: 1996, month: 1, day: 20 }).boundaryFlag).not.toBeNull();
    });

    it('handles equinox and solstice cusps', () => {
      expect(matchWestern({ year: 2000, month: 3, day: 20 }).entry.sign).toBe('Pisces');
      expect(matchWestern({ year: 2000, month: 3, day: 21 }).entry.sign).toBe('Aries');
      expect(matchWestern({ year: 2000, month: 6, day: 20 }).entry.sign).toBe('Gemini');
      expect(matchWestern({ year: 2000, month: 6, day: 21 }).entry.sign).toBe('Cancer');
      expect(matchWestern({ year: 2000, month: 9, day: 22 }).entry.sign).toBe('Virgo');
      expect(matchWestern({ year: 2000, month: 9, day: 23 }).entry.sign).toBe('Libra');
    });

    it('handles Feb 29 leap day cleanly', () => {
      expect(matchWestern({ year: 2000, month: 2, day: 29 }).entry.sign).toBe('Pisces');
    });
  });

  describe('Chinese New Year boundaries (UTC+8)', () => {
    it('switches accurately on 2024-02-10 (Rabbit -> Dragon)', () => {
      expect(matchChinese({ year: 2024, month: 2, day: 9 }).entry.sign).toContain('Rabbit');
      expect(matchChinese({ year: 2024, month: 2, day: 10 }).entry.sign).toContain('Dragon');
    });

    it('switches accurately on earliest CNY 1966-01-21 (Snake -> Horse)', () => {
      expect(matchChinese({ year: 1966, month: 1, day: 20 }).entry.sign).toContain('Snake');
      expect(matchChinese({ year: 1966, month: 1, day: 21 }).entry.sign).toContain('Horse');
    });

    it('switches accurately on latest CNY 1985-02-20 (Rat -> Ox)', () => {
      expect(matchChinese({ year: 1985, month: 2, day: 19 }).entry.sign).toContain('Rat');
      expect(matchChinese({ year: 1985, month: 2, day: 20 }).entry.sign).toContain('Ox');
    });

    it('switches accurately on 2030-02-03 (00:07 UTC+8 new moon boundary: Rooster -> Dog)', () => {
      expect(matchChinese({ year: 2030, month: 2, day: 2 }).entry.sign).toContain('Rooster');
      expect(matchChinese({ year: 2030, month: 2, day: 3 }).entry.sign).toContain('Dog');
    });

    it('flags proximity to Chinese New Year', () => {
      expect(matchChinese({ year: 2025, month: 1, day: 28 }).boundaryFlag).toMatch(/before 2025/);
      expect(matchChinese({ year: 2025, month: 1, day: 29 }).entry.sign).toContain('Snake');
      expect(matchChinese({ year: 2025, month: 1, day: 29 }).boundaryFlag).toMatch(/directly on/);
    });
  });

  describe('Mayan Tzolk\'in GMT 584283 verification', () => {
    it('matches the canonical anchor 2012-12-21 = JDN 2456283 = 13.0.0.0.0 4 Ahau', () => {
      expect(toJulianDayNumber(2012, 12, 21)).toBe(2456283);
      const res = matchMayan({ year: 2012, month: 12, day: 21 });
      expect(res.entry.sign).toContain('Ahau');
      expect(res.computedDetail).toContain('4 Ajaw (Ahau)');
      expect(res.computedDetail).toContain("3 K'ank'in");
      expect(res.computedDetail).toContain('13.0.0.0.0');
    });

    it('rolls over cleanly to 2012-12-22 = 13.0.0.0.1 5 Imix 4 K\'ank\'in', () => {
      const res = matchMayan({ year: 2012, month: 12, day: 22 });
      expect(res.entry.sign).toBe('Imix');
      expect(res.computedDetail).toContain('5 Imix');
      expect(res.computedDetail).toContain("4 K'ank'in");
      expect(res.computedDetail).toContain('13.0.0.0.1');
    });
  });

  describe('Chinese Wu Xing Sexagenary cycle & true ephemeris', () => {
    it('computes accurate Wu Xing stems and polarities', () => {
      expect(getWuXingForLunarYear(1984).label).toBe('Yang Wood (Jia-Zi)');
      expect(getWuXingForLunarYear(1994).label).toBe('Yang Wood (Jia-Xu)');
      expect(getWuXingForLunarYear(2024).label).toBe('Yang Wood (Jia-Chen)');
      expect(getWuXingForLunarYear(2026).label).toBe('Yang Fire (Bing-Wu)');
    });

    it('uses astronomy-engine true solar longitude at 2012 solstice (~270°)', () => {
      expect(computeTropicalSunLongitude(2012, 12, 21, '12:00')).toBeCloseTo(270.03, 1);
    });

    it('computes Vedic Moon Rashi and Nakshatra when optional birth time is supplied', () => {
      const moon = computeVedicMoon({ year: 1994, month: 5, day: 18, time: '06:30' });
      expect(moon.pada).toBeGreaterThanOrEqual(1);
      expect(moon.pada).toBeLessThanOrEqual(4);
      expect(moon.nakshatra.length).toBeGreaterThan(2);
      const res = matchVedic({ year: 1994, month: 5, day: 18, time: '06:30' });
      expect(res.computedDetail).toContain('Pada');
    });

    it('preserves optional UTC birth time inside clampBirthInput', () => {
      const res = clampBirthInput({ year: 1994, month: 5, day: 18, time: '06:30' });
      expect(res.time).toBe('06:30');
    });

    it('computes Surya Lagna whole-sign chart with Sun strictly in House 1 and outer planets flagged generational', () => {
      const chart = computeSuryaLagnaChart({ year: 1994, month: 5, day: 18 });
      expect(chart.houses).toHaveLength(12);
      expect(chart.bodies).toHaveLength(9);
      const sun = chart.bodies.find((b) => b.id === 'sun')!;
      expect(sun.house).toBe(1);
      expect(chart.houses[0].rashi).toBe(chart.sunRashi);
      for (const b of chart.bodies) {
        expect(b.house).toBeGreaterThanOrEqual(1);
        expect(b.house).toBeLessThanOrEqual(12);
      }
      expect(chart.bodies.find((b) => b.id === 'uranus')!.speedClass).toBe('generational');
      expect(chart.bodies.find((b) => b.id === 'neptune')!.speedClass).toBe('generational');
    });
  });

  describe('Vedic Sidereal (Lahiri ayanamsa)', () => {
    it('shifts solar longitude behind tropical zodiac by ~24° around 2000', () => {
      // Mid-April sits near Mesha/Meena ingress (~Apr 13–14)
      expect(matchVedic({ year: 2000, month: 4, day: 12 }).entry.sign).toBe('Meena');
      expect(matchVedic({ year: 2000, month: 4, day: 15 }).entry.sign).toBe('Mesha');
    });

    it('places mid-January around Dhanu/Makara Sankranti', () => {
      expect(matchVedic({ year: 2024, month: 1, day: 12 }).entry.sign).toBe('Dhanu');
      expect(matchVedic({ year: 2024, month: 1, day: 16 }).entry.sign).toBe('Makara');
    });
  });

  describe('Numerology Life Path', () => {
    it('preserves Master Number 11 and flags missing ancient source', () => {
      // 1990-02-19 -> M:2, D:19->10->1, Y:1990->19->10->1 -> 2+1+1 = 4
      expect(matchNumerology({ year: 1990, month: 2, day: 19 }).entry.id).toBe('num-4');
      // 1984-11-02 -> M:11, D:2, Y:1984->22 -> 11+2+22 = 35 -> 8
      expect(matchNumerology({ year: 1984, month: 11, day: 2 }).entry.id).toBe('num-8');
      // 1992-07-02 -> M:7, D:2, Y:1992->21->3 -> 12 -> 3
      // 1990-07-03 -> M:7, D:3, Y:1990->1 => 11
      const m11 = matchNumerology({ year: 1990, month: 7, day: 3 });
      expect(m11.entry.id).toBe('num-11');
      expect(m11.entry.source).toBeNull();
      expect(m11.entry.sourceStatus).toBe('flagged_no_source');
    });

    it('preserves Master Number 22', () => {
      // 1984-01-20 -> M:1, D:2, Y:1984->22 -> 25 -> 7
      // 1984-10-08 -> M:1, D:8, Y:22 -> 31 -> 4
      // 1973-01-01 -> M:1, D:1, Y:1973->20->2
      // Find exact 22: 1984->22, so M+D=0 impossible; try 1999->28->1, M=11, D=10->1? Wait 11+1+10=22 -> 1993(22)+? Wait 1974(21->3), M=11, D=8 -> 11+8+3=22!
      const m22 = matchNumerology({ year: 1974, month: 11, day: 8 });
      expect(m22.entry.id).toBe('num-22');
      expect(m22.boundaryFlag).toMatch(/Master number 22/);
    });
  });

  describe('Celtic Tree Calendar (Modern invention, 1948)', () => {
    it('marks the tradition as a modern invention', () => {
      const cel = TRADITIONS_DB.traditions.find((t) => t.key === 'celtic')!;
      expect(cel.modernInvention).toBe(true);
      expect(cel.modernInventionLabel).toMatch(/Modern invention/i);
    });

    it('handles Dec 23 Nameless Day and Birch year-wrap', () => {
      expect(matchCeltic({ year: 2024, month: 12, day: 22 }).entry.sign).toContain('Elder');
      expect(matchCeltic({ year: 2024, month: 12, day: 23 }).entry.sign).toContain('Nameless');
      expect(matchCeltic({ year: 2024, month: 12, day: 24 }).entry.sign).toContain('Birch');
      expect(matchCeltic({ year: 2025, month: 1, day: 20 }).entry.sign).toContain('Birch');
      expect(matchCeltic({ year: 2025, month: 1, day: 21 }).entry.sign).toContain('Rowan');
    });
  });

  describe('Ranking & weight math', () => {
    it('clamps user weights strictly between 0.25 and 2.0 in 0.25 steps', () => {
      expect(clampUserWeight(0)).toBe(0.25);
      expect(clampUserWeight(3.5)).toBe(2.0);
      expect(clampUserWeight(1.13)).toBe(1.25);
    });

    it('computes exact weighted agreement scores matching formula', () => {
      const input = { year: 1994, month: 5, day: 18 };
      const matches = calculateAllTraditions(input, DEFAULT_USER_WEIGHTS);
      const ranked = rankThemes(matches, input);
      expect(ranked).toHaveLength(5);
      for (const r of ranked) {
        expect(r.maxPossible).toBe(60);
        const expectedSum = r.contributions.reduce((s, c) => s + c.entryWeight * c.userWeight, 0);
        expect(r.rawSum).toBeCloseTo(expectedSum, 2);
        expect(r.score).toBe(Math.round((expectedSum / 60) * 100));
      }
      // Sorted descending
      for (let i = 1; i < ranked.length; i++) {
        expect(ranked[i - 1].score).toBeGreaterThanOrEqual(ranked[i].score);
      }
    });

    it('updates scores dynamically when a tradition weight changes', () => {
      const input = { year: 1994, month: 5, day: 18 };
      const base = rankThemes(calculateAllTraditions(input, DEFAULT_USER_WEIGHTS), input);
      const boosted = rankThemes(
        calculateAllTraditions(input, { ...DEFAULT_USER_WEIGHTS, chinese: 2, western: 0.25 }),
        input,
      );
      expect(boosted[0].maxPossible).toBe(62.5);
      expect(base.map((b) => `${b.theme.key}:${b.score}`).join(',')).not.toBe(
        boosted.map((b) => `${b.theme.key}:${b.score}`).join(','),
      );
    });
  });
});
