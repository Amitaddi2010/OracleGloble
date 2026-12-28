import { Body, Ecliptic, EclipticGeoMoon, GeoVector, SunPosition } from 'astronomy-engine';
import { birthInstant, birthTimeLabel, tropicalAscendant } from './birthTime';
import traditionsDbRaw from '../data/traditions.json';
import type {
  BirthInput,
  MatchedTraditionResult,
  TraditionDef,
  TraditionKey,
  TraditionsDatabase,
} from './types';

export const TRADITIONS_DB = traditionsDbRaw as TraditionsDatabase;

export const DEFAULT_USER_WEIGHTS: Record<TraditionKey, number> = {
  western: 1,
  vedic: 1,
  chinese: 1,
  numerology: 1,
  mayan: 1,
  celtic: 1,
};

export const MIN_USER_WEIGHT = 0.25;
export const MAX_USER_WEIGHT = 2.0;
export const WEIGHT_STEP = 0.25;

/**
 * Verified official Chinese (Lunar) New Year dates (UTC+8 Spring Festival), 1950–2030.
 * Format: YYYY -> [month (1-12), day (1-31)]
 */
export const CHINESE_NEW_YEAR_TABLE: Record<number, readonly [number, number]> = {
  1950: [2, 17], 1951: [2, 6], 1952: [1, 27], 1953: [2, 14], 1954: [2, 3],
  1955: [1, 24], 1956: [2, 12], 1957: [1, 31], 1958: [2, 18], 1959: [2, 8],
  1960: [1, 28], 1961: [2, 15], 1962: [2, 5], 1963: [1, 25], 1964: [2, 13],
  1965: [2, 2], 1966: [1, 21], 1967: [2, 9], 1968: [1, 30], 1969: [2, 17],
  1970: [2, 6], 1971: [1, 27], 1972: [2, 15], 1973: [2, 3], 1974: [1, 23],
  1975: [2, 11], 1976: [1, 31], 1977: [2, 18], 1978: [2, 7], 1979: [1, 28],
  1980: [2, 16], 1981: [2, 5], 1982: [1, 25], 1983: [2, 13], 1984: [2, 2],
  1985: [2, 20], 1986: [2, 9], 1987: [1, 29], 1988: [2, 17], 1989: [2, 6],
  1990: [1, 27], 1991: [2, 15], 1992: [2, 4], 1993: [1, 23], 1994: [2, 10],
  1995: [1, 31], 1996: [2, 19], 1997: [2, 7], 1998: [1, 28], 1999: [2, 16],
  2000: [2, 5], 2001: [1, 24], 2002: [2, 12], 2003: [2, 1], 2004: [1, 22],
  2005: [2, 9], 2006: [1, 29], 2007: [2, 18], 2008: [2, 7], 2009: [1, 26],
  2010: [2, 14], 2011: [2, 3], 2012: [1, 23], 2013: [2, 10], 2014: [1, 31],
  2015: [2, 19], 2016: [2, 8], 2017: [1, 28], 2018: [2, 16], 2019: [2, 5],
  2020: [1, 25], 2021: [2, 12], 2022: [2, 1], 2023: [1, 22], 2024: [2, 10],
  2025: [1, 29], 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13],
  2030: [2, 3],
};

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function clampBirthInput(input: BirthInput): BirthInput {
  const year = Math.min(2100, Math.max(1900, Math.round(input.year)));
  const month = Math.min(12, Math.max(1, Math.round(input.month)));
  const day = Math.min(daysInMonth(year, month), Math.max(1, Math.round(input.day)));
  const time =
    input.time && /^\d{1,2}:\d{2}$/.test(input.time) ? input.time : undefined;
  return {
    year,
    month,
    day,
    ...(time ? { time } : {}),
    ...(input.place ? { place: input.place } : {}),
  };
}

/**
 * Gregorian calendar date -> integer Julian Day Number (at 0h UT).
 * Anchor check: 2012-12-21 -> 2456283.
 */
export function toJulianDayNumber(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** The instant of birth, from local time and place (noon when the time is unknown). */
function toUtcDate(input: BirthInput): Date {
  return birthInstant(clampBirthInput(input));
}

/**
 * True geocentric solar tropical longitude in degrees [0, 360) via astronomy-engine ephemeris.
 */
export function computeTropicalSunLongitude(
  year: number,
  month: number,
  day: number,
  time?: string,
  place?: BirthInput['place'],
): number {
  const dt = toUtcDate({ year, month, day, time, place });
  return mod(SunPosition(dt).elon, 360);
}

/**
 * True geocentric lunar tropical longitude in degrees [0, 360) via astronomy-engine ephemeris.
 */
export function computeTropicalMoonLongitude(
  year: number,
  month: number,
  day: number,
  time?: string,
  place?: BirthInput['place'],
): number {
  const dt = toUtcDate({ year, month, day, time, place });
  return mod(EclipticGeoMoon(dt).lon, 360);
}

export const NAKSHATRAS: readonly string[] = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

export const VEDIC_RASHI_SHORT: readonly string[] = [
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena',
];

/** Compute Vedic Moon Rashi & 27 Nakshatra from sidereal lunar longitude. */
export function computeVedicMoon(input: BirthInput): {
  rashi: string;
  nakshatra: string;
  pada: number;
  siderealLon: number;
} {
  const { year, month, day } = clampBirthInput(input);
  const tropMoon = computeTropicalMoonLongitude(year, month, day, input.time, input.place);
  const ayanamsa = computeLahiriAyanamsa(year, month, day);
  const siderealLon = mod(tropMoon - ayanamsa, 360);
  const rashiIdx = Math.floor(siderealLon / 30);
  const nakSpan = 360 / 27; // 13°20'
  const nakIdx = Math.floor(siderealLon / nakSpan);
  const pada = Math.floor((siderealLon % nakSpan) / (nakSpan / 4)) + 1;
  return {
    rashi: VEDIC_RASHI_SHORT[rashiIdx],
    nakshatra: NAKSHATRAS[nakIdx],
    pada,
    siderealLon,
  };
}

/**
 * Approximate Lahiri (Chitra Paksha) ayanamsa in degrees.
 * 23°51'25" (~23.857°) at J2000.0, precessing at ~50.290966"/year.
 */
export function computeLahiriAyanamsa(year: number, month: number, day: number): number {
  const fracYear = year + (month - 1) / 12 + (day - 1) / 365.25;
  return 23.857 + (fracYear - 2000.0) * (50.290966 / 3600);
}

/**
 * Day-of-month-key encoding (MMDD) for clean inclusive boundary comparisons.
 */
function mmdd(month: number, day: number): number {
  return month * 100 + day;
}

function getTradition(key: TraditionKey): TraditionDef {
  const found = TRADITIONS_DB.traditions.find((t) => t.key === key);
  if (!found) throw new Error(`Missing tradition: ${key}`);
  return found;
}

/** 1. Western Tropical Zodiac */
export function matchWestern(input: BirthInput): MatchedTraditionResult {
  const { year, month, day } = clampBirthInput(input);
  const md = mmdd(month, day);
  const tradition = getTradition('western');

  const ranges: Array<{ id: string; start: number; end: number }> = [
    { id: 'west-aries', start: 321, end: 419 },
    { id: 'west-taurus', start: 420, end: 520 },
    { id: 'west-gemini', start: 521, end: 620 },
    { id: 'west-cancer', start: 621, end: 722 },
    { id: 'west-leo', start: 723, end: 822 },
    { id: 'west-virgo', start: 823, end: 922 },
    { id: 'west-libra', start: 923, end: 1022 },
    { id: 'west-scorpio', start: 1023, end: 1121 },
    { id: 'west-sagittarius', start: 1122, end: 1221 },
    { id: 'west-aquarius', start: 120, end: 218 },
    { id: 'west-pisces', start: 219, end: 320 },
  ];

  let matchedId = 'west-capricorn'; // Dec 22 – Jan 19 wraps year-end
  let isCusp = md === 1222 || md === 119 || md === 1221 || md === 120;

  for (const r of ranges) {
    if (md >= r.start && md <= r.end) {
      matchedId = r.id;
      if (md === r.start || md === r.end) {
        isCusp = true;
      }
      break;
    }
  }

  const entry = tradition.entries.find((e) => e.id === matchedId)!;
  const sunLon = computeTropicalSunLongitude(year, month, day, input.time, input.place);
  const signDeg = sunLon % 30;
  const timeNote = input.time ? birthTimeLabel(input) : 'noon';

  return {
    tradition,
    entry,
    boundaryFlag: isCusp
      ? 'Cusp date: exact solar ingress can shift by ±1 day depending on birth time and leap-year cycle.'
      : null,
    computedDetail: `Ephemeris Sun ${sunLon.toFixed(2)}° (${signDeg.toFixed(1)}° in band, ${timeNote})`,
    userWeight: 1,
  };
}

/** 2. Vedic Sidereal (Jyotisha Rashi + Moon Nakshatra via Lahiri ayanamsa) */
export function matchVedic(input: BirthInput): MatchedTraditionResult {
  const { year, month, day } = clampBirthInput(input);
  const tradition = getTradition('vedic');
  const tropLon = computeTropicalSunLongitude(year, month, day, input.time, input.place);
  const ascendant = tropicalAscendant(input);
  const ayanamsa = computeLahiriAyanamsa(year, month, day);
  const siderealLon = mod(tropLon - ayanamsa, 360);
  const rashiIndex = Math.floor(siderealLon / 30);
  const degInRashi = siderealLon % 30;
  const entry = tradition.entries[rashiIndex];
  const moon = computeVedicMoon(input);

  const isBoundary = degInRashi < 1.1 || degInRashi > 28.9;
  const moonLabel = input.time
    ? ` · Moon ${moon.rashi} · ${moon.nakshatra} (Pada ${moon.pada})`
    : ` · Moon* ${moon.nakshatra}`;

  return {
    tradition,
    entry,
    boundaryFlag: isBoundary
      ? 'Sankranti boundary (sandhi): solar ingress depends on exact birth time and place.'
      : null,
    computedDetail: `Sidereal Sun ${siderealLon.toFixed(1)}° (Lahiri −${ayanamsa.toFixed(2)}°)${moonLabel}${
      ascendant === null ? '' : ` · Rising ${VEDIC_RASHI_SHORT[Math.floor(mod(ascendant - ayanamsa, 360) / 30)]}`
    }`,
    userWeight: 1,
  };
}

/** Lookup Chinese New Year [month, day] for a given Gregorian year. */
export function getChineseNewYearDate(year: number): {
  month: number;
  day: number;
  verified: boolean;
} {
  const exact = CHINESE_NEW_YEAR_TABLE[year];
  if (exact) {
    return { month: exact[0], day: exact[1], verified: true };
  }
  // Fallback outside 1950–2030 using Intl Chinese calendar
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      calendar: 'chinese',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'Asia/Shanghai',
    });
    for (let m = 1; m <= 2; m++) {
      const maxD = m === 1 ? 31 : 28;
      for (let d = 1; d <= maxD; d++) {
        const dt = new Date(Date.UTC(year, m - 1, d, 12, 0, 0));
        const parts = fmt.formatToParts(dt);
        const mo = parts.find((p) => p.type === 'month')?.value;
        const da = parts.find((p) => p.type === 'day')?.value;
        if (mo === '1' && da === '1') {
          return { month: m, day: d, verified: false };
        }
      }
    }
  } catch {
    // Graceful approximate fallback if Intl chinese calendar is unavailable
  }
  return { month: 2, day: 4, verified: false };
}

const HEAVENLY_STEMS = [
  { name: 'Jia', polarity: 'Yang', element: 'Wood' },
  { name: 'Yi', polarity: 'Yin', element: 'Wood' },
  { name: 'Bing', polarity: 'Yang', element: 'Fire' },
  { name: 'Ding', polarity: 'Yin', element: 'Fire' },
  { name: 'Wu', polarity: 'Yang', element: 'Earth' },
  { name: 'Ji', polarity: 'Yin', element: 'Earth' },
  { name: 'Geng', polarity: 'Yang', element: 'Metal' },
  { name: 'Xin', polarity: 'Yin', element: 'Metal' },
  { name: 'Ren', polarity: 'Yang', element: 'Water' },
  { name: 'Gui', polarity: 'Yin', element: 'Water' },
] as const;

const EARTHLY_BRANCHES = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'] as const;

/** Compute Sexagenary Wu Xing stem-branch for a lunar zodiac year (1984 = Jia-Zi Yang Wood Rat). */
export function getWuXingForLunarYear(zodiacYear: number): {
  stem: string;
  branch: string;
  polarity: string;
  element: string;
  label: string;
} {
  const stemIdx = mod(zodiacYear - 1984, 10);
  const branchIdx = mod(zodiacYear - 1984, 12);
  const s = HEAVENLY_STEMS[stemIdx];
  const branch = EARTHLY_BRANCHES[branchIdx];
  return {
    stem: s.name,
    branch,
    polarity: s.polarity,
    element: s.element,
    label: `${s.polarity} ${s.element} (${s.name}-${branch})`,
  };
}

/** 3. Chinese Shengxiao (12 animal branches + Wu Xing 5-element stem, Lunar New Year boundary) */
export function matchChinese(input: BirthInput): MatchedTraditionResult {
  const { year, month, day } = clampBirthInput(input);
  const tradition = getTradition('chinese');
  const cny = getChineseNewYearDate(year);
  const birthJdn = toJulianDayNumber(year, month, day);
  const cnyJdn = toJulianDayNumber(year, cny.month, cny.day);
  const isBeforeCNY = birthJdn < cnyJdn;
  const zodiacYear = isBeforeCNY ? year - 1 : year;

  // 1900 was a Rat year (index 0)
  const animalIndex = mod(zodiacYear - 1900, 12);
  const entry = tradition.entries[animalIndex];
  const wuXing = getWuXingForLunarYear(zodiacYear);

  const diffDays = birthJdn - cnyJdn;
  let boundaryFlag: string | null = null;
  if (Math.abs(diffDays) <= 2) {
    boundaryFlag =
      diffDays < 0
        ? `Falls ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'} before ${year} Lunar New Year (${cny.month}/${cny.day}), so lunar year ${zodiacYear} applies.`
        : diffDays === 0
          ? `Falls directly on ${year} Lunar New Year (${cny.month}/${cny.day}) — first day of ${entry.sign}.`
          : `Falls ${diffDays} day${diffDays === 1 ? '' : 's'} after ${year} Lunar New Year (${cny.month}/${cny.day}).`;
  } else if (!cny.verified) {
    boundaryFlag = `Outside 1950–2030 verified Spring Festival table; estimated CNY ${cny.month}/${cny.day}.`;
  }

  return {
    tradition,
    entry,
    boundaryFlag,
    computedDetail: `${wuXing.label} · Lunar ${zodiacYear} (CNY ${year}-${String(cny.month).padStart(2, '0')}-${String(cny.day).padStart(2, '0')}${cny.verified ? '' : ', est.'})`,
    userWeight: 1,
  };
}

/** Reduce a positive integer to 1–9 while preserving master numbers 11, 22, 33. */
export function reduceWithMasters(n: number): number {
  let curr = Math.abs(Math.floor(n));
  while (curr > 9 && curr !== 11 && curr !== 22 && curr !== 33) {
    curr = String(curr)
      .split('')
      .reduce((acc, ch) => acc + Number(ch), 0);
  }
  return curr;
}

/** 4. Numerology (Life Path — component reduction preserving 11, 22, 33) */
export function matchNumerology(input: BirthInput): MatchedTraditionResult {
  const { year, month, day } = clampBirthInput(input);
  const tradition = getTradition('numerology');

  const rM = reduceWithMasters(month);
  const rD = reduceWithMasters(day);
  const rY = reduceWithMasters(year);
  const rawTotal = rM + rD + rY;
  const lifePath = reduceWithMasters(rawTotal);

  const id = `num-${lifePath}`;
  const entry = tradition.entries.find((e) => e.id === id)!;
  const isMaster = lifePath === 11 || lifePath === 22 || lifePath === 33;

  return {
    tradition,
    entry,
    boundaryFlag: isMaster
      ? `Master number ${lifePath} preserved (reduces further to ${reduceWithMasters(
          String(lifePath)
            .split('')
            .reduce((a, c) => a + Number(c), 0),
        )} in systems without master numbers).`
      : null,
    computedDetail: `M(${month}→${rM}) + D(${day}→${rD}) + Y(${year}→${rY}) = ${rawTotal} → ${lifePath}`,
    userWeight: 1,
  };
}

const HAAB_MONTHS: readonly string[] = [
  'Pop', 'Wo', 'Sip', "Sotz'", 'Sek', 'Xul', "Yaxk'in", 'Mol',
  "Ch'en", 'Yax', 'Sak', 'Keh', 'Mak', "K'ank'in", 'Muwan', 'Pax',
  "K'ayab", "Kumk'u", 'Wayeb',
];

/** 5. Mayan Tzolk'in + 365-day Haab' Calendar Round (GMT 584283 correlation) */
export function matchMayan(input: BirthInput): MatchedTraditionResult {
  const { year, month, day } = clampBirthInput(input);
  const tradition = getTradition('mayan');
  const jdn = toJulianDayNumber(year, month, day);
  const daysSinceCreation = jdn - 584283;
  const coefficient = mod(daysSinceCreation + 3, 13) + 1;
  const dayIndex = mod(daysSinceCreation + 19, 20);
  const entry = tradition.entries[dayIndex];

  // Haab' 365-day position: 0.0.0.0.0 epoch falls on 8 Kumk'u (index 348)
  const haabPos = mod(daysSinceCreation + 348, 365);
  const haabMonthIdx = Math.floor(haabPos / 20);
  const haabDay = haabPos % 20;
  const haabLabel = `${haabDay} ${HAAB_MONTHS[haabMonthIdx]}`;

  // Long count breakdown
  const baktun = Math.floor(daysSinceCreation / 144000);
  const rem1 = mod(daysSinceCreation, 144000);
  const katun = Math.floor(rem1 / 7200);
  const rem2 = mod(rem1, 7200);
  const tun = Math.floor(rem2 / 360);
  const rem3 = mod(rem2, 360);
  const uinal = Math.floor(rem3 / 20);
  const kin = mod(rem3, 20);

  return {
    tradition,
    entry,
    boundaryFlag:
      year === 2012 && month === 12 && day === 21
        ? "GMT 584283 calibration anchor: 13.0.0.0.0 4 Ajaw (Ahau) 3 K'ank'in."
        : null,
    computedDetail: `${coefficient} ${entry.sign} · ${haabLabel} · LC ${baktun}.${katun}.${tun}.${uinal}.${kin}`,
    userWeight: 1,
  };
}

/** 6. Celtic Tree Calendar (Modern invention by Robert Graves, 1948) */
export function matchCeltic(input: BirthInput): MatchedTraditionResult {
  const { month, day } = clampBirthInput(input);
  const md = mmdd(month, day);
  const tradition = getTradition('celtic');

  if (md === 1223) {
    const entry = tradition.entries.find((e) => e.id === 'cel-nameless')!;
    return {
      tradition,
      entry,
      boundaryFlag:
        'Solstice intercalary "Nameless Day" between Elder and Birch in Robert Graves’s 1948 poetic calendar.',
      computedDetail: 'Modern invention (1948) · Intercalary day Dec 23',
      userWeight: 1,
    };
  }

  const ranges: Array<{ id: string; start: number; end: number }> = [
    { id: 'cel-rowan', start: 121, end: 217 },
    { id: 'cel-ash', start: 218, end: 317 },
    { id: 'cel-alder', start: 318, end: 414 },
    { id: 'cel-willow', start: 415, end: 512 },
    { id: 'cel-hawthorn', start: 513, end: 609 },
    { id: 'cel-oak', start: 610, end: 707 },
    { id: 'cel-holly', start: 708, end: 804 },
    { id: 'cel-hazel', start: 805, end: 901 },
    { id: 'cel-vine', start: 902, end: 929 },
    { id: 'cel-ivy', start: 930, end: 1027 },
    { id: 'cel-reed', start: 1028, end: 1124 },
    { id: 'cel-elder', start: 1125, end: 1222 },
  ];

  let matchedId = 'cel-birch'; // Dec 24 – Jan 20 wraps year-end
  let isEdge = md === 1224 || md === 120;

  for (const r of ranges) {
    if (md >= r.start && md <= r.end) {
      matchedId = r.id;
      if (md === r.start || md === r.end) {
        isEdge = true;
      }
      break;
    }
  }

  const entry = tradition.entries.find((e) => e.id === matchedId)!;
  return {
    tradition,
    entry,
    boundaryFlag: isEdge
      ? 'Month transition boundary inside Graves’s 13×28+1 modern poetic calendar.'
      : null,
    computedDetail: `Modern invention (1948) · ${entry.dateRule}`,
    userWeight: 1,
  };
}

export interface SuryaLagnaBody {
  id: string;
  name: string;
  short: string;
  siderealLon: number;
  rashiIndex: number; // 0..11
  rashi: string;
  house: number; // 1..12 whole-sign relative to sidereal Sun (House 1)
  speedClass: 'personal' | 'social' | 'generational';
  signDuration: string;
}

export interface SuryaLagnaChart {
  sunRashiIndex: number;
  sunRashi: string;
  ayanamsa: number;
  bodies: SuryaLagnaBody[];
  houses: Array<{
    house: number;
    rashiIndex: number;
    rashi: string;
    domain: string;
    bodies: SuryaLagnaBody[];
  }>;
}

export const HOUSE_DOMAINS: readonly string[] = [
  'Identity & bearing',
  'Resources & craft',
  'Communication & siblings',
  'Home & inner roots',
  'Creativity & play',
  'Routine & service',
  'Partnership & mirror',
  'Transition & depth',
  'Inquiry & horizon',
  'Vocation & public role',
  'Fellowship & networks',
  'Stillness & closure',
];

/**
 * Compute whole-sign Surya Lagna (Solar House) chart using true ephemeris + Lahiri ayanamsa.
 * Requires no birth time (uses supplied UTC time or 12:00 UTC).
 * Inspired by CC0-1.0 research methodology (Renay Oshop, Project 18 & Projects 30/36).
 */
export function computeSuryaLagnaChart(
  input: BirthInput,
  /** House 1 follows the Sun unless the rising sign is asked for and known */
  anchor: 'sun' | 'rising' = 'sun',
): SuryaLagnaChart {
  const { year, month, day } = clampBirthInput(input);
  const dt = toUtcDate(input);
  const ayanamsa = computeLahiriAyanamsa(year, month, day);

  const specs: Array<{
    id: string;
    name: string;
    short: string;
    lon: number;
    speedClass: 'personal' | 'social' | 'generational';
    signDuration: string;
  }> = [
    { id: 'sun', name: 'Sun', short: 'Su', lon: SunPosition(dt).elon, speedClass: 'personal', signDuration: '~30 days / sign' },
    { id: 'moon', name: 'Moon', short: 'Mo', lon: EclipticGeoMoon(dt).lon, speedClass: 'personal', signDuration: '~2.25 days / sign' },
    { id: 'mercury', name: 'Mercury', short: 'Me', lon: Ecliptic(GeoVector(Body.Mercury, dt, true)).elon, speedClass: 'personal', signDuration: '~14–60 days / sign' },
    { id: 'venus', name: 'Venus', short: 'Ve', lon: Ecliptic(GeoVector(Body.Venus, dt, true)).elon, speedClass: 'personal', signDuration: '~23–55 days / sign' },
    { id: 'mars', name: 'Mars', short: 'Ma', lon: Ecliptic(GeoVector(Body.Mars, dt, true)).elon, speedClass: 'personal', signDuration: '~45 days / sign' },
    { id: 'jupiter', name: 'Jupiter', short: 'Ju', lon: Ecliptic(GeoVector(Body.Jupiter, dt, true)).elon, speedClass: 'social', signDuration: '~1 year / sign' },
    { id: 'saturn', name: 'Saturn', short: 'Sa', lon: Ecliptic(GeoVector(Body.Saturn, dt, true)).elon, speedClass: 'social', signDuration: '~2.5 years / sign' },
    { id: 'uranus', name: 'Uranus', short: 'Ur', lon: Ecliptic(GeoVector(Body.Uranus, dt, true)).elon, speedClass: 'generational', signDuration: '~7 years / sign' },
    { id: 'neptune', name: 'Neptune', short: 'Ne', lon: Ecliptic(GeoVector(Body.Neptune, dt, true)).elon, speedClass: 'generational', signDuration: '~14 years / sign' },
  ];

  const sunSidereal = mod(specs[0].lon - ayanamsa, 360);
  const sunRashiIndex = Math.floor(sunSidereal / 30);
  const ascendant = anchor === 'rising' ? tropicalAscendant(input) : null;
  const firstHouseIndex =
    ascendant === null ? sunRashiIndex : Math.floor(mod(ascendant - ayanamsa, 360) / 30);

  const bodies: SuryaLagnaBody[] = specs.map((s) => {
    const siderealLon = mod(s.lon - ayanamsa, 360);
    const rashiIndex = Math.floor(siderealLon / 30);
    const house = mod(rashiIndex - firstHouseIndex, 12) + 1;
    return {
      id: s.id,
      name: s.name,
      short: s.short,
      siderealLon,
      rashiIndex,
      rashi: VEDIC_RASHI_SHORT[rashiIndex],
      house,
      speedClass: s.speedClass,
      signDuration: s.signDuration,
    };
  });

  const houses = Array.from({ length: 12 }, (_, idx) => {
    const houseNum = idx + 1;
    const rashiIndex = mod(firstHouseIndex + idx, 12);
    return {
      house: houseNum,
      rashiIndex,
      rashi: VEDIC_RASHI_SHORT[rashiIndex],
      domain: HOUSE_DOMAINS[idx],
      bodies: bodies.filter((b) => b.house === houseNum),
    };
  });

  return {
    sunRashiIndex,
    sunRashi: VEDIC_RASHI_SHORT[sunRashiIndex],
    ayanamsa,
    bodies,
    houses,
  };
}

/** Calculate all 6 traditions for a given birth date & user weight overrides. */
export function calculateAllTraditions(
  input: BirthInput,
  userWeights: Record<TraditionKey, number> = DEFAULT_USER_WEIGHTS,
): MatchedTraditionResult[] {
  const results = [
    matchWestern(input),
    matchVedic(input),
    matchChinese(input),
    matchNumerology(input),
    matchMayan(input),
    matchCeltic(input),
  ];

  return results.map((res) => ({
    ...res,
    userWeight: clampUserWeight(userWeights[res.tradition.key] ?? 1),
  }));
}

export function clampUserWeight(value: number): number {
  const snapped = Math.round(value / WEIGHT_STEP) * WEIGHT_STEP;
  return Math.min(MAX_USER_WEIGHT, Math.max(MIN_USER_WEIGHT, Number(snapped.toFixed(2))));
}
