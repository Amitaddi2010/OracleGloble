import type { BirthPlace } from '../engine/types';

/**
 * The first city list, kept so older saved names and shared links still resolve.
 * The searchable list is in engine/citySearch.ts.
 */
type Row = [name: string, lat: number, lon: number, tz: string];

const IN = 'Asia/Kolkata';

const ROWS: Row[] = [
  ['Agra, India', 27.18, 78.02, IN], ['Ahmedabad, India', 23.02, 72.57, IN], ['Ajmer, India', 26.45, 74.64, IN],
  ['Amritsar, India', 31.63, 74.87, IN], ['Aurangabad, India', 19.88, 75.34, IN], ['Bengaluru, India', 12.97, 77.59, IN],
  ['Bhopal, India', 23.26, 77.41, IN], ['Bhubaneswar, India', 20.3, 85.82, IN], ['Bikaner, India', 28.02, 73.31, IN],
  ['Chandigarh, India', 30.73, 76.78, IN], ['Chennai, India', 13.08, 80.27, IN], ['Coimbatore, India', 11.02, 76.96, IN],
  ['Dehradun, India', 30.32, 78.03, IN], ['Delhi, India', 28.61, 77.21, IN], ['Dhanbad, India', 23.8, 86.43, IN],
  ['Faridabad, India', 28.41, 77.32, IN], ['Ghaziabad, India', 28.67, 77.45, IN], ['Gorakhpur, India', 26.76, 83.37, IN],
  ['Gurugram, India', 28.46, 77.03, IN], ['Guwahati, India', 26.14, 91.74, IN], ['Gwalior, India', 26.22, 78.18, IN],
  ['Hubballi, India', 15.36, 75.12, IN], ['Hyderabad, India', 17.39, 78.49, IN], ['Indore, India', 22.72, 75.86, IN],
  ['Jabalpur, India', 23.18, 79.99, IN], ['Jaipur, India', 26.91, 75.79, IN], ['Jalandhar, India', 31.33, 75.58, IN],
  ['Jammu, India', 32.73, 74.86, IN], ['Jamshedpur, India', 22.8, 86.2, IN], ['Jodhpur, India', 26.24, 73.02, IN],
  ['Kanpur, India', 26.45, 80.33, IN], ['Kochi, India', 9.93, 76.27, IN], ['Kolkata, India', 22.57, 88.36, IN],
  ['Kota, India', 25.21, 75.86, IN], ['Kozhikode, India', 11.26, 75.78, IN], ['Lucknow, India', 26.85, 80.95, IN],
  ['Ludhiana, India', 30.9, 75.86, IN], ['Madurai, India', 9.93, 78.12, IN], ['Mangaluru, India', 12.91, 74.86, IN],
  ['Meerut, India', 28.98, 77.71, IN], ['Mumbai, India', 19.08, 72.88, IN], ['Mysuru, India', 12.3, 76.64, IN],
  ['Nagpur, India', 21.15, 79.09, IN], ['Nashik, India', 20.0, 73.79, IN], ['Noida, India', 28.54, 77.39, IN],
  ['Panaji, India', 15.49, 73.83, IN], ['Patna, India', 25.59, 85.14, IN], ['Prayagraj, India', 25.44, 81.85, IN],
  ['Pune, India', 18.52, 73.86, IN], ['Raipur, India', 21.25, 81.63, IN], ['Rajkot, India', 22.3, 70.8, IN],
  ['Ranchi, India', 23.34, 85.31, IN], ['Salem, India', 11.66, 78.15, IN], ['Shimla, India', 31.1, 77.17, IN],
  ['Siliguri, India', 26.73, 88.4, IN], ['Srinagar, India', 34.08, 74.8, IN], ['Surat, India', 21.17, 72.83, IN],
  ['Thiruvananthapuram, India', 8.52, 76.94, IN], ['Tiruchirappalli, India', 10.79, 78.7, IN], ['Udaipur, India', 24.59, 73.71, IN],
  ['Vadodara, India', 22.31, 73.18, IN], ['Varanasi, India', 25.32, 82.97, IN], ['Vijayawada, India', 16.51, 80.65, IN],
  ['Visakhapatnam, India', 17.69, 83.22, IN],
  ['Kathmandu, Nepal', 27.72, 85.32, 'Asia/Kathmandu'], ['Dhaka, Bangladesh', 23.81, 90.41, 'Asia/Dhaka'],
  ['Colombo, Sri Lanka', 6.93, 79.86, 'Asia/Colombo'], ['Karachi, Pakistan', 24.86, 67.01, 'Asia/Karachi'],
  ['Lahore, Pakistan', 31.55, 74.34, 'Asia/Karachi'], ['Dubai, UAE', 25.2, 55.27, 'Asia/Dubai'],
  ['Abu Dhabi, UAE', 24.45, 54.38, 'Asia/Dubai'], ['Doha, Qatar', 25.29, 51.53, 'Asia/Qatar'],
  ['Riyadh, Saudi Arabia', 24.71, 46.68, 'Asia/Riyadh'], ['Singapore', 1.35, 103.82, 'Asia/Singapore'],
  ['Kuala Lumpur, Malaysia', 3.14, 101.69, 'Asia/Kuala_Lumpur'], ['Bangkok, Thailand', 13.76, 100.5, 'Asia/Bangkok'],
  ['Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong'], ['Shanghai, China', 31.23, 121.47, 'Asia/Shanghai'],
  ['Tokyo, Japan', 35.68, 139.69, 'Asia/Tokyo'], ['Sydney, Australia', -33.87, 151.21, 'Australia/Sydney'],
  ['Melbourne, Australia', -37.81, 144.96, 'Australia/Melbourne'], ['Auckland, New Zealand', -36.85, 174.76, 'Pacific/Auckland'],
  ['Nairobi, Kenya', -1.29, 36.82, 'Africa/Nairobi'], ['Johannesburg, South Africa', -26.2, 28.05, 'Africa/Johannesburg'],
  ['London, United Kingdom', 51.51, -0.13, 'Europe/London'], ['Paris, France', 48.86, 2.35, 'Europe/Paris'],
  ['Berlin, Germany', 52.52, 13.41, 'Europe/Berlin'], ['Toronto, Canada', 43.65, -79.38, 'America/Toronto'],
  ['Vancouver, Canada', 49.28, -123.12, 'America/Vancouver'], ['New York, USA', 40.71, -74.01, 'America/New_York'],
  ['Chicago, USA', 41.88, -87.63, 'America/Chicago'], ['Houston, USA', 29.76, -95.37, 'America/Chicago'],
  ['San Francisco, USA', 37.77, -122.42, 'America/Los_Angeles'], ['Los Angeles, USA', 34.05, -118.24, 'America/Los_Angeles'],
  ['Sao Paulo, Brazil', -23.55, -46.63, 'America/Sao_Paulo'], ['Mexico City, Mexico', 19.43, -99.13, 'America/Mexico_City'],
];

export const PLACES: readonly BirthPlace[] = ROWS.map(([name, lat, lon, tz]) => ({ name, lat, lon, tz }));

export function findPlace(name: string): BirthPlace | undefined {
  return PLACES.find((p) => p.name === name);
}

/** Compact form for shared links, so any searched city can be restored. */
export function encodePlace(place: BirthPlace): string {
  return [place.name, place.lat, place.lon, place.tz].join('|');
}

/** Reads a shared link value; older links hold only the name. */
export function decodePlace(value: string): BirthPlace | undefined {
  const [name, lat, lon, tz] = value.split('|');
  if (tz === undefined) return findPlace(value);
  const place = { name: name.slice(0, 80), lat: Number(lat), lon: Number(lon), tz };
  if (!place.name || !(Math.abs(place.lat) <= 90) || !(Math.abs(place.lon) <= 180)) return undefined;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
  } catch {
    return undefined;
  }
  return place;
}
