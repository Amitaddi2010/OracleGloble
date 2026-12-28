/**
 * The kundli (Vedic birth chart): nine grahas in twelve whole-sign houses, using
 * the Lahiri ayanamsa and the mean lunar nodes, as most Indian almanacs do.
 */
import { Body, Ecliptic, GeoVector } from 'astronomy-engine';
import { computeLahiriAyanamsa, computeSuryaLagnaChart, HOUSE_DOMAINS, NAKSHATRAS, VEDIC_RASHI_SHORT } from './astroCalc';
import { birthInstant, tropicalAscendant } from './birthTime';
import type { BirthInput } from './types';

export type KundliAnchor = 'rising' | 'moon';

export interface KundliPoint {
  /** Sidereal longitude, 0 to 360 */
  lon: number;
  rashiIndex: number;
  rashi: string;
  /** Degrees and minutes inside the sign, for example 7°04′ */
  degree: string;
  nakshatra: string;
  pada: number;
}

export interface Graha extends KundliPoint {
  id: string;
  name: string;
  sanskrit: string;
  short: string;
  house: number;
  retrograde: boolean;
}

export interface KundliHouse {
  house: number;
  rashiIndex: number;
  rashi: string;
  domain: string;
  grahas: Graha[];
}

export interface Kundli {
  anchor: KundliAnchor;
  /** Null without a birth time and place */
  rising: KundliPoint | null;
  grahas: Graha[];
  houses: KundliHouse[];
  /** Another sign that a birth time 5 minutes off could give */
  risingUnsure: string | null;
  /** With no birth time: another sign the Moon was in that day */
  moonUnsure: string | null;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

const GRAHAS = [
  { id: 'sun', name: 'Sun', sanskrit: 'Surya', short: 'Su' },
  { id: 'moon', name: 'Moon', sanskrit: 'Chandra', short: 'Mo' },
  { id: 'mars', name: 'Mars', sanskrit: 'Mangala', short: 'Ma', body: Body.Mars },
  { id: 'mercury', name: 'Mercury', sanskrit: 'Budha', short: 'Me', body: Body.Mercury },
  { id: 'jupiter', name: 'Jupiter', sanskrit: 'Guru', short: 'Ju', body: Body.Jupiter },
  { id: 'venus', name: 'Venus', sanskrit: 'Shukra', short: 'Ve', body: Body.Venus },
  { id: 'saturn', name: 'Saturn', sanskrit: 'Shani', short: 'Sa', body: Body.Saturn },
  { id: 'rahu', name: 'Rahu', sanskrit: 'North lunar node', short: 'Ra' },
  { id: 'ketu', name: 'Ketu', sanskrit: 'South lunar node', short: 'Ke' },
] as const;

/** Tropical longitude of the Moon's mean ascending node (Meeus, Astronomical Algorithms, ch. 47). */
export function meanLunarNode(when: Date): number {
  const t = (when.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000 / 36525;
  return mod(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + (t * t * t) / 467441, 360);
}

function describe(lon: number): KundliPoint {
  const rashiIndex = Math.floor(lon / 30);
  // Cut, not rounded, so 29°59′ never reads as 30° of the same sign
  const minutes = Math.floor((lon % 30) * 60 + 1e-6);
  const star = lon / (360 / 27);
  return {
    lon,
    rashiIndex,
    rashi: VEDIC_RASHI_SHORT[rashiIndex],
    degree: `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`,
    nakshatra: NAKSHATRAS[Math.floor(star)],
    pada: Math.floor((star % 1) * 4) + 1,
  };
}

/** True while the planet appears to move backwards against the stars. */
function isRetrograde(body: Body, when: Date): boolean {
  const lonAt = (ms: number) => Ecliptic(GeoVector(body, new Date(when.getTime() + ms), true)).elon;
  const hour = 3600000;
  return mod(lonAt(hour) - lonAt(-hour) + 180, 360) < 180;
}

/** The rising sign a few minutes either side, when it differs from the given one. */
function nearbyRising(input: BirthInput, ayanamsa: number, rashiIndex: number): string | null {
  for (const minutes of [-5, 5]) {
    // Moving the place 1° east has the same effect on the horizon as 4 minutes later
    const place = { ...input.place!, lon: input.place!.lon + minutes / 4 };
    const other = Math.floor(mod(tropicalAscendant({ ...input, place })! - ayanamsa, 360) / 30);
    if (other !== rashiIndex) return VEDIC_RASHI_SHORT[other];
  }
  return null;
}

/** The other Moon sign on a birth date with no known time, if the Moon changed sign that day. */
function otherMoonSign(input: BirthInput, rashi: string): string | null {
  for (const time of ['00:00', '23:59']) {
    const other = computeSuryaLagnaChart({ ...input, time }).bodies.find((b) => b.id === 'moon')!.rashi;
    if (other !== rashi) return other;
  }
  return null;
}

/** Counts houses from the rising sign, or from the Moon when asked or when there is no rising sign. */
export function computeKundli(input: BirthInput, wanted: KundliAnchor = 'rising'): Kundli {
  const when = birthInstant(input);
  const ayanamsa = computeLahiriAyanamsa(input.year, input.month, input.day);
  const ascendant = tropicalAscendant(input);
  const rising = ascendant === null ? null : describe(mod(ascendant - ayanamsa, 360));
  const anchor: KundliAnchor = rising ? wanted : 'moon';

  const planets = computeSuryaLagnaChart(input).bodies;
  const rahu = mod(meanLunarNode(when) - ayanamsa, 360);
  const longitude = (id: string) => {
    if (id === 'rahu') return rahu;
    if (id === 'ketu') return mod(rahu + 180, 360);
    return planets.find((b) => b.id === id)!.siderealLon;
  };
  const moon = describe(longitude('moon'));
  const first = anchor === 'rising' ? rising!.rashiIndex : moon.rashiIndex;

  const grahas: Graha[] = GRAHAS.map((g) => {
    const point = describe(longitude(g.id));
    return {
      ...point,
      id: g.id,
      name: g.name,
      sanskrit: g.sanskrit,
      short: g.short,
      house: mod(point.rashiIndex - first, 12) + 1,
      retrograde: 'body' in g && isRetrograde(g.body, when),
    };
  });

  const houses = HOUSE_DOMAINS.map((domain, i) => {
    const rashiIndex = (first + i) % 12;
    return {
      house: i + 1,
      rashiIndex,
      rashi: VEDIC_RASHI_SHORT[rashiIndex],
      domain,
      grahas: grahas.filter((g) => g.house === i + 1),
    };
  });

  return {
    anchor,
    rising,
    grahas,
    houses,
    risingUnsure: rising ? nearbyRising(input, ayanamsa, rising.rashiIndex) : null,
    moonUnsure: input.time ? null : otherMoonSign(input, moon.rashi),
  };
}
