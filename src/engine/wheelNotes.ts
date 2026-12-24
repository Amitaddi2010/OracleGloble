/**
 * Explanations for the house wheel, assembled from the project's own datasets:
 * traditions.json (sign descriptions), positivity.json (things to try) and
 * researchNotes.json (what studies found). Nothing here is generated per person.
 */
import planetHouses from '../data/planetHouses.json';
import positivity from '../data/positivity.json';
import research from '../data/researchNotes.json';
import traditions from '../data/traditions.json';

const SOURCE_STATUS: Record<string, string> = {
  verified: 'traditional source on record',
  modern_invention: 'modern invention',
  flagged_no_source: 'no source found',
};

/** Which studies are relevant to a planet or a house. No study tests a single house. */
const BODY_STUDIES: Record<string, string[]> = {
  sun: ['08'],
  moon: ['03'],
  mercury: ['05'],
  saturn: ['11'],
  jupiter: ['36'],
  uranus: ['36'],
  neptune: ['36'],
};

const HOUSE_STUDIES: Record<number, string[]> = {
  1: ['13'],
  5: ['16'],
  7: ['26'],
  10: ['35'],
};

export function signNotes(rashi: string) {
  const entry = traditions.traditions
    .find((t) => t.key === 'vedic')
    ?.entries.find((e) => e.sign === rashi);
  if (!entry) return null;
  const themes = entry.themes as Array<keyof typeof positivity.themeReframes>;
  return {
    description: entry.interpretation,
    themes: themes.map((key) => traditions.themes.find((t) => t.key === key)?.label ?? key),
    source: entry.source,
    sourceStatus: SOURCE_STATUS[entry.sourceStatus] ?? entry.sourceStatus,
    tryThis: positivity.themeReframes[themes[0]]?.mindsetTweak,
  };
}

export const CLASSICAL_SOURCE = planetHouses.source;

/** Null for Uranus and Neptune, which the classical text does not know. */
export function planetInHouse(bodyId: string, house: number) {
  const rows = planetHouses.planets[bodyId as keyof typeof planetHouses.planets];
  return rows?.[house - 1] ?? null;
}

/** The wheel's own study first, then any that match the house or its planets. */
export function studiesFor(house: number, bodyIds: string[]) {
  const ids = new Set(['18', ...(HOUSE_STUDIES[house] ?? []), ...bodyIds.flatMap((b) => BODY_STUDIES[b] ?? [])]);
  return [...ids]
    .map((id) => research.projects.find((p) => p.id === id))
    .filter((p): p is (typeof research.projects)[number] => Boolean(p));
}
