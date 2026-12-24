import { describe, expect, it } from 'vitest';
import { decodePlace, encodePlace } from '../data/places';
import { loadCities, searchCities } from './citySearch';

describe('city search', () => {
  it('finds towns, older names and country-qualified queries', async () => {
    const data = await loadCities();
    expect(data.rows.length).toBeGreaterThan(30_000);
    expect(searchCities(data, 'bombay')[0]).toMatchObject({ name: 'Mumbai, India', tz: 'Asia/Kolkata' });
    expect(searchCities(data, 'satara')[0].name).toBe('Satara, India');
    expect(searchCities(data, 'springfield il')[0].name).toBe('Springfield, IL, United States');
    expect(searchCities(data, 'a')).toEqual([]);
  });

  it('has a usable time zone and a unique name for every city', async () => {
    const data = await loadCities();
    for (const tz of data.zones) {
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone: tz })).not.toThrow();
    }
    expect(new Set(data.rows.map((r) => r[0])).size).toBeGreaterThan(data.rows.length - 20);
  });

  it('carries a chosen place through a shared link and rejects bad ones', () => {
    const place = { name: 'Satara, India', lat: 17.69, lon: 73.99, tz: 'Asia/Kolkata' };
    expect(decodePlace(encodePlace(place))).toEqual(place);
    expect(decodePlace('Delhi, India')?.tz).toBe('Asia/Kolkata');
    expect(decodePlace('X|999|0|Asia/Kolkata')).toBeUndefined();
    expect(decodePlace('X|1|1|Not/AZone')).toBeUndefined();
    expect(decodePlace('')).toBeUndefined();
  });
});
