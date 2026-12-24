/**
 * Offline birth-place search over GeoNames cities (CC BY 4.0, geonames.org).
 * The list is loaded only when someone starts typing, and nothing they type
 * leaves the device.
 */
import type { BirthPlace } from './types';

interface CityData {
  zones: string[];
  /** label, latitude, longitude, zone index, optional older names; largest first */
  rows: Array<Array<string | number>>;
}

let loading: Promise<CityData> | null = null;

export function loadCities(): Promise<CityData> {
  loading ??= import('../data/cities.json').then((m) => m.default as CityData);
  // A failed download must not be remembered, so typing again retries
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

export function searchCities(data: CityData, query: string, limit = 8): BirthPlace[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const words = q.split(/[\s,]+/).filter(Boolean);
  const starts: CityData['rows'] = [];
  const contains: CityData['rows'] = [];
  for (const row of data.rows) {
    const label = String(row[0]).toLowerCase();
    const alias = String(row[4] ?? '').toLowerCase();
    if (label.startsWith(q) || alias.startsWith(q)) starts.push(row);
    else if (contains.length < limit && words.every((w) => label.includes(w) || alias.includes(w))) {
      contains.push(row);
    }
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit).map((row) => ({
    name: String(row[0]),
    lat: Number(row[1]),
    lon: Number(row[2]),
    tz: data.zones[Number(row[3])],
  }));
}
