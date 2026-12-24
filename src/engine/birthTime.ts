import { SiderealTime } from 'astronomy-engine';
import type { BirthInput } from './types';

/** How far a time zone's clock is ahead of UTC at a given instant, in ms. */
function zoneOffsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return wall - instant;
}

/**
 * The instant of birth. With a birth place, the time is read as local clock time
 * there (including historical time zone rules). Without one it is read as UTC,
 * which keeps dates saved before birth places existed unchanged. No time = noon.
 */
export function birthInstant(input: BirthInput): Date {
  const [h, m] = (input.time ?? '12:00').split(':').map(Number);
  const valid = h >= 0 && h <= 23 && m >= 0 && m <= 59;
  const wall = Date.UTC(input.year, input.month - 1, input.day, valid ? h : 12, valid ? m : 0);
  if (!input.place) return new Date(wall);
  try {
    zoneOffsetMs(wall, input.place.tz);
  } catch {
    // An older browser may not know a newer zone name: fall back to UTC
    return new Date(wall);
  }
  // Two passes settle the offset around daylight-saving changes
  const first = wall - zoneOffsetMs(wall, input.place.tz);
  return new Date(wall - zoneOffsetMs(first, input.place.tz));
}

/**
 * Tropical ecliptic longitude rising on the eastern horizon, in degrees.
 * Returns null without a time and place, or near the poles where it is unstable.
 */
export function tropicalAscendant(input: BirthInput): number | null {
  const { place, time } = input;
  if (!place || !time || Math.abs(place.lat) > 66) return null;
  const rad = Math.PI / 180;
  const lst = (SiderealTime(birthInstant(input)) * 15 + place.lon) * rad;
  const obliquity = 23.4393 * rad;
  const asc = Math.atan2(
    Math.cos(lst),
    -(Math.sin(lst) * Math.cos(obliquity) + Math.tan(place.lat * rad) * Math.sin(obliquity)),
  );
  return (asc / rad + 360) % 360;
}

/** Label for a birth time, for example "14:30 in Delhi" or "14:30 UTC". */
export function birthTimeLabel(input: BirthInput): string {
  if (!input.time) return input.place ? input.place.name.split(',')[0] : '';
  return input.place ? `${input.time} in ${input.place.name.split(',')[0]}` : `${input.time} UTC`;
}
