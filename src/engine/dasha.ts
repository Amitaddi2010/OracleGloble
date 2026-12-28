/**
 * Vimshottari dasha: a 120-year cycle of nine planetary periods, entered at the
 * point set by the Moon's place within its nakshatra at birth.
 */
import { computeKundli } from './kundli';
import { birthInstant } from './birthTime';
import type { BirthInput } from './types';

/** Period lords in order from Ketu, who rules the first nakshatra, with their years. */
export const DASHA_YEARS = [
  { id: 'ketu', years: 7 },
  { id: 'venus', years: 20 },
  { id: 'sun', years: 6 },
  { id: 'moon', years: 10 },
  { id: 'mars', years: 7 },
  { id: 'rahu', years: 18 },
  { id: 'jupiter', years: 16 },
  { id: 'saturn', years: 19 },
  { id: 'mercury', years: 17 },
] as const;

export type DashaLord = (typeof DASHA_YEARS)[number]['id'];

const CYCLE = 120;
const YEAR_MS = 365.25 * 86400000;

export interface DashaPeriod {
  lord: DashaLord;
  start: Date;
  end: Date;
}

export interface MainPeriod extends DashaPeriod {
  /** Sub-periods (antardasha), without any that ended before birth */
  subs: DashaPeriod[];
}

export interface DashaTimeline {
  nakshatra: string;
  birth: Date;
  /** The rest of the 120-year cycle, starting at birth */
  periods: MainPeriod[];
  /** Null with a full birth time and place: otherwise how far the dates could move */
  unsure: { years: number; lordsNow: DashaLord[] } | null;
}

/** Years already spent in the 120-year cycle when the Moon is at this sidereal longitude. */
export function cyclePosition(moonLon: number): number {
  const star = moonLon / (360 / 27);
  const lord = Math.floor(star) % 9;
  const before = DASHA_YEARS.slice(0, lord).reduce((sum, d) => sum + d.years, 0);
  return before + (star % 1) * DASHA_YEARS[lord].years;
}

/** Walks the nine lords from the given one, sharing out a span in proportion to their years. */
function share(first: number, start: number, spanMs: number): DashaPeriod[] {
  let from = start;
  return DASHA_YEARS.map((_, i) => {
    const { id, years } = DASHA_YEARS[(first + i) % 9];
    const to = from + (spanMs * years) / CYCLE;
    const period = { lord: id, start: new Date(from), end: new Date(to) };
    from = to;
    return period;
  });
}

function lordAt(position: number): DashaLord {
  let left = ((position % CYCLE) + CYCLE) % CYCLE;
  return DASHA_YEARS.find((d) => (left -= d.years) < 0)!.id;
}

/** The period running at an instant. Undefined before birth or after the cycle. */
export function periodAt<T extends DashaPeriod>(periods: T[], when: Date): T | undefined {
  return periods.find((p) => p.start <= when && when < p.end);
}

export function computeDasha(input: BirthInput, now: Date): DashaTimeline {
  const birth = birthInstant(input);
  const moon = computeKundli(input).grahas.find((g) => g.id === 'moon')!;
  const position = cyclePosition(moon.lon);
  const birthMs = birth.getTime();

  // The lord running at birth, then the eight that follow
  const round = share(0, birthMs - position * YEAR_MS, CYCLE * YEAR_MS);
  const current = round.findIndex((p) => p.end > birth);
  const periods = share(current, round[current].start.getTime(), CYCLE * YEAR_MS).map((p, i) => {
    const subs = share((current + i) % 9, p.start.getTime(), p.end.getTime() - p.start.getTime());
    const clip = <T extends DashaPeriod>(x: T): T => (x.start < birth ? { ...x, start: birth } : x);
    return { ...clip(p), subs: subs.filter((s) => s.end > birth).map(clip) };
  });

  let unsure: DashaTimeline['unsure'] = null;
  if (!input.time || !input.place) {
    // The Moon covers most of a nakshatra in a day, so try the whole day around the time used
    const lived = (now.getTime() - birthMs) / YEAR_MS;
    const lords = new Set<DashaLord>();
    let years = 0;
    for (let hours = -12; hours <= 12; hours += 2) {
      const drift = hours * MOON_DEGREES_PER_HOUR;
      const other = cyclePosition((moon.lon + drift + 360) % 360);
      const gap = Math.abs(other - position);
      years = Math.max(years, Math.min(gap, CYCLE - gap));
      if (lived >= 0 && lived < CYCLE) lords.add(lordAt(other + lived));
    }
    unsure = { years: Math.ceil(years), lordsNow: [...lords] };
  }

  return { nakshatra: moon.nakshatra, birth, periods, unsure };
}

/** Mean daily motion of the Moon, 13.18 degrees. */
const MOON_DEGREES_PER_HOUR = 13.176 / 24;
