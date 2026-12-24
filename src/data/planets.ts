import sunImg from '../assets/planets/sun.webp';
import moonImg from '../assets/planets/moon.webp';
import marsImg from '../assets/planets/mars.webp';
import mercuryImg from '../assets/planets/mercury.webp';
import jupiterImg from '../assets/planets/jupiter.webp';
import venusImg from '../assets/planets/venus.webp';
import saturnImg from '../assets/planets/saturn.webp';
import type { TraditionKey } from '../engine/types';

export interface ClassicalPlanet {
  id: 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';
  name: string;
  sanskrit: string;
  weekdayIndex: number; // 0 = Sun .. 6 = Sat
  weekdayLabel: string;
  symbol: string;
  motif: string;
  image: string;
}

export const CLASSICAL_PLANETS: ClassicalPlanet[] = [
  {
    id: 'sun',
    name: 'Sun',
    sanskrit: 'Surya',
    weekdayIndex: 0,
    weekdayLabel: 'Sunday',
    symbol: '☉',
    motif: 'Vital clarity, purpose & daylight focus',
    image: sunImg,
  },
  {
    id: 'moon',
    name: 'Moon',
    sanskrit: 'Chandra',
    weekdayIndex: 1,
    weekdayLabel: 'Monday',
    symbol: '☽',
    motif: 'Tidal reflection, memory & quiet calm',
    image: moonImg,
  },
  {
    id: 'mars',
    name: 'Mars',
    sanskrit: 'Mangala',
    weekdayIndex: 2,
    weekdayLabel: 'Tuesday',
    symbol: '♂',
    motif: 'Steady courage, initiative & discipline',
    image: marsImg,
  },
  {
    id: 'mercury',
    name: 'Mercury',
    sanskrit: 'Budha',
    weekdayIndex: 3,
    weekdayLabel: 'Wednesday',
    symbol: '☿',
    motif: 'Lucid inquiry, language & curious craft',
    image: mercuryImg,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    sanskrit: 'Brihaspati',
    weekdayIndex: 4,
    weekdayLabel: 'Thursday',
    symbol: '♃',
    motif: 'Wide perspective, study & generosity',
    image: jupiterImg,
  },
  {
    id: 'venus',
    name: 'Venus',
    sanskrit: 'Shukra',
    weekdayIndex: 5,
    weekdayLabel: 'Friday',
    symbol: '♀',
    motif: 'Graceful proportion, art & fellowship',
    image: venusImg,
  },
  {
    id: 'saturn',
    name: 'Saturn',
    sanskrit: 'Shani',
    weekdayIndex: 6,
    weekdayLabel: 'Saturday',
    symbol: '♄',
    motif: 'Patient structure, endurance & stillness',
    image: saturnImg,
  },
];

export function getPlanetByWeekday(weekdayIndex: number): ClassicalPlanet {
  const idx = ((weekdayIndex % 7) + 7) % 7;
  return CLASSICAL_PLANETS[idx];
}

/** Symbolic planetary visual pairing for the six traditions gallery */
export const TRADITION_PLANET_MAP: Record<TraditionKey, ClassicalPlanet['id']> = {
  western: 'sun',
  vedic: 'moon',
  chinese: 'jupiter',
  numerology: 'mercury',
  mayan: 'venus',
  celtic: 'saturn',
};

export function getPlanetById(id: ClassicalPlanet['id']): ClassicalPlanet {
  return CLASSICAL_PLANETS.find((p) => p.id === id) ?? CLASSICAL_PLANETS[0];
}
