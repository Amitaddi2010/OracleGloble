import type { BirthInput } from '../engine/types';

export interface SkyReading {
  id: string;
  name: string;
  birth: BirthInput;
  text: string;
  savedOn: string;
}

const key = (userId: string) => `oracle-globe-studio-${userId}`;

/** Other people's birth details, so they stay on this device and are never uploaded. */
export function loadReadings(userId: string): SkyReading[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key(userId)) ?? '[]') as unknown;
    return Array.isArray(saved) ? (saved as SkyReading[]) : [];
  } catch {
    return [];
  }
}

/** False when the browser would not keep them. */
export function storeReadings(userId: string, readings: SkyReading[]): boolean {
  try {
    localStorage.setItem(key(userId), JSON.stringify(readings));
    return true;
  } catch {
    return false;
  }
}
