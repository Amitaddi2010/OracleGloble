import { EclipticGeoMoon, MoonPhase } from 'astronomy-engine';
import { clampBirthInput, computeLahiriAyanamsa, computeVedicMoon } from './astroCalc';
import type { DailyHabitState } from './auth';
import { DAY_AHEAD, DAY_TONES, dayTone, type DayAhead } from './dayAhead';
import { computeDasha, periodAt, type DashaLord } from './dasha';
import { ACTIONS, MOON_PLACES, STAR_TONES, type DailyAction } from './dailyContent';
import type { BirthInput, RankedThemeResult, ThemeKey } from './types';

export type EnergyLabel = 'Strong focus' | 'Good flow' | 'Steady' | 'Take it easy';

export interface DailyAreaReading {
  key: ThemeKey;
  label: string;
  score: number; // 0..100 symbolic daily alignment
  level: EnergyLabel;
  plainNote: string;
}

export interface DailyReading {
  dateKey: string;
  /** 0 new, 90 first quarter, 180 full */
  moonPhaseDeg: number;
  moonPhaseName: string;
  moonIlluminationPct: number;
  moonAdvice: string;
  mainTheme: ThemeKey;
  mainThemeLabel: string;
  headline: string;
  /** What it means, why it is shown, what you might notice, what to do */
  simpleMeaning: string;
  why: string;
  expect: string;
  gentleNudge: string;
  /** Three choices; doing any one is enough */
  actions: DailyAction[];
  /** The day in one label, from two traditional counts */
  tone: { title: string; text: string };
  ahead: DayAhead;
  /** The Moon's sign today: one stretch, or two when it changes sign during the day */
  moonPath: MoonStretch[];
  tomorrow: { headline: string; tone: string };
  /** The dasha running today, or null when the birth details leave it uncertain */
  period: DashaLord | null;
  /** Set when a missing birth time leaves the Moon sign uncertain */
  birthTimeNote: string | null;
  areas: DailyAreaReading[];
}

export interface MoonStretch {
  /** Null at the start of the day */
  from: Date | null;
  /** 0 = Mesha (Aries) */
  signIndex: number;
  about: string;
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function getMoonPhaseMeta(phaseDeg: number): { name: string; advice: string } {
  const p = mod(phaseDeg, 360);
  if (p < 22.5 || p >= 337.5) {
    return { name: 'New Moon', advice: 'A quiet fresh start — pick one tiny intention for the coming days.' };
  }
  if (p < 67.5) {
    return { name: 'Waxing Crescent', advice: 'Small beginnings thrive — take one easy first step without rushing.' };
  }
  if (p < 112.5) {
    return { name: 'First Quarter', advice: 'Good momentum for steady effort and clearing one lingering task.' };
  }
  if (p < 157.5) {
    return { name: 'Waxing Gibbous', advice: 'Refine what you already started — small edits make a big difference.' };
  }
  if (p < 202.5) {
    return { name: 'Full Moon', advice: 'Notice what is going well and share appreciation with someone close.' };
  }
  if (p < 247.5) {
    return { name: 'Waning Gibbous', advice: 'Great time to share, teach, or help someone else lightly.' };
  }
  if (p < 292.5) {
    return { name: 'Last Quarter', advice: 'Tidy up loose ends and gently let go of stress you no longer need.' };
  }
  return { name: 'Waning Crescent', advice: 'Slow down, rest well, and refill your energy before the next cycle.' };
}

function scoreToLabel(score: number): EnergyLabel {
  if (score >= 76) return 'Strong focus';
  if (score >= 62) return 'Good flow';
  if (score >= 48) return 'Steady';
  return 'Take it easy';
}

const AREA_NOTES: Record<ThemeKey, string> = {
  career: 'Organizing and finishing tasks.',
  growth: 'Learning and planning.',
  connection: 'Conversations, teamwork and care.',
  creativity: 'Ideas and making things.',
  calm: 'Rest and steady routines.',
};

const THEME_HABIT: Record<ThemeKey, keyof DailyHabitState> = {
  career: 'mindset',
  growth: 'mindset',
  connection: 'helpOthers',
  creativity: 'mindset',
  calm: 'meditation',
};

/** Three different kinds of action, led by the day's theme and rotated by date. */
function pickActions(theme: ThemeKey, dayNumber: number): DailyAction[] {
  const first = THEME_HABIT[theme];
  const others = (Object.keys(ACTIONS) as Array<keyof DailyHabitState>).filter((h) => h !== first);
  const habits = [first, others[dayNumber % others.length], others[(dayNumber + 1) % others.length]];
  return habits.map((habit) => ({ habit, text: ACTIONS[habit][dayNumber % ACTIONS[habit].length] }));
}

/** The Moon's sidereal longitude (Lahiri) at an instant. */
function siderealMoon(when: Date): number {
  const ayanamsa = computeLahiriAyanamsa(when.getFullYear(), when.getMonth() + 1, when.getDate());
  return mod(EclipticGeoMoon(when).lon - ayanamsa, 360);
}

const STAR_SPAN = 360 / 27;
const signOf = (lon: number) => Math.floor(lon / 30);
const starOf = (lon: number) => Math.floor(lon / STAR_SPAN);

/** What the noon Moon says for a calendar day, given the birth Moon. */
function readMoon(year: number, month: number, day: number, natalLon: number) {
  // Noon on the reader's calendar day, so one day always gives one reading
  const noon = new Date(year, month, day, 12);
  const dayNumber = Math.round(Date.UTC(year, month, day) / 86_400_000);
  const lon = siderealMoon(noon);
  const house = mod(signOf(lon) - signOf(natalLon), 12);
  const star = mod(starOf(lon) - starOf(natalLon), 27) % 9;
  const { headlines } = MOON_PLACES[house];
  return {
    noon, dayNumber, house, star,
    headline: headlines[dayNumber % headlines.length],
    tone: DAY_TONES[dayTone(house, star)],
  };
}

/** The sign or signs the Moon passes through on a day. It never crosses two borders in 24 hours. */
function moonPathFor(year: number, month: number, day: number, natalLon: number): MoonStretch[] {
  const start = new Date(year, month, day);
  const end = new Date(year, month, day + 1);
  const stretch = (from: Date | null, signIndex: number): MoonStretch => ({
    from, signIndex, about: MOON_PLACES[mod(signIndex - signOf(natalLon), 12)].about,
  });
  const first = signOf(siderealMoon(start));
  const last = signOf(siderealMoon(new Date(end.getTime() - 1)));
  if (first === last) return [stretch(null, first)];

  let lo = start.getTime();
  let hi = end.getTime() - 1;
  while (hi - lo > 30_000) {
    const mid = (lo + hi) / 2;
    if (signOf(siderealMoon(new Date(mid))) === first) lo = mid;
    else hi = mid;
  }
  return [stretch(null, first), stretch(new Date(hi), last)];
}

/**
 * A daily reflection from the Moon's position today, counted from your birth
 * Moon sign and birth star (Vedic, Lahiri). The same inputs always give the same
 * reading. It is a prompt for reflection, never a factual prediction.
 */
export function computeDailyReading(
  birthInput: BirthInput,
  rankedBlueprint: RankedThemeResult[],
  targetDate: Date = new Date(),
): DailyReading {
  const safeBirth = clampBirthInput(birthInput);
  const dateKey = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;

  const ymd = [targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()] as const;
  const natal = computeVedicMoon(safeBirth);
  const { noon, dayNumber, house, star: tone, headline, tone: toneText } = readMoon(...ymd, natal.siderealLon);
  const tomorrow = readMoon(ymd[0], ymd[1], ymd[2] + 1, natal.siderealLon);

  const phaseDeg = MoonPhase(noon);
  const illumPct = Math.round(((1 - Math.cos((phaseDeg * Math.PI) / 180)) / 2) * 100);
  const moonMeta = getMoonPhaseMeta(phaseDeg);

  const place = MOON_PLACES[house];
  const star = STAR_TONES[tone];

  let birthTimeNote: string | null = null;
  if (!safeBirth.time) {
    const early = computeVedicMoon({ ...safeBirth, time: '00:00' });
    const late = computeVedicMoon({ ...safeBirth, time: '23:59' });
    if (early.rashi !== late.rashi || early.nakshatra !== late.nakshatra) {
      birthTimeNote =
        'The Moon changed position on your birth date. Adding your birth time may change this reading.';
    }
  }

  const dasha = computeDasha(safeBirth, noon);
  const period = dasha.unsure && dasha.unsure.lordsNow.length !== 1
    ? null
    : periodAt(dasha.periods, noon)?.lord ?? null;

  // The day's theme leads; the rest follow your birth blueprint
  const areas: DailyAreaReading[] = rankedBlueprint.map((rt) => {
    const score = Math.max(38, Math.min(92, rt.score + (rt.theme.key === place.theme ? 30 : 0)));
    return {
      key: rt.theme.key,
      label: rt.theme.label,
      score,
      level: scoreToLabel(score),
      plainNote: AREA_NOTES[rt.theme.key],
    };
  });
  areas.sort((a, b) => b.score - a.score);

  return {
    dateKey,
    moonPhaseDeg: phaseDeg,
    moonPhaseName: moonMeta.name,
    moonIlluminationPct: illumPct,
    moonAdvice: moonMeta.advice,
    mainTheme: place.theme,
    mainThemeLabel: areas.find((x) => x.key === place.theme)?.label ?? place.theme,
    headline,
    simpleMeaning: place.meaning,
    why: `Today the Moon is in the ${ordinal(house + 1)} sign counted from your birth Moon sign, which astrology links with ${place.about}.`,
    expect: star.expect,
    gentleNudge: star.nudge,
    actions: pickActions(place.theme, dayNumber),
    tone: toneText,
    ahead: DAY_AHEAD[house],
    moonPath: moonPathFor(...ymd, natal.siderealLon),
    tomorrow: { headline: tomorrow.headline, tone: tomorrow.tone.title },
    period,
    birthTimeNote,
    areas,
  };
}

function ordinal(n: number): string {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}
