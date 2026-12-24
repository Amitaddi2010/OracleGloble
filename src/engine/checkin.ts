/** Evening check-ins. Guests keep them on this device; accounts save them with the profile. */
export type Mood = 'heavy' | 'okay' | 'good';

const key = (profileId: string) => `oracle-globe-checkin-v1:${profileId}`;

export function readCheckins(profileId: string): Record<string, Mood> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(profileId)) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, Mood>) : {};
  } catch {
    return {};
  }
}

export function saveCheckin(profileId: string, dateKey: string, mood: Mood): void {
  try {
    localStorage.setItem(key(profileId), JSON.stringify({ ...readCheckins(profileId), [dateKey]: mood }));
  } catch {
    // Storage full or blocked: the check-in is simply not kept
  }
}
