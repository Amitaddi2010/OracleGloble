export type ThemeKey = 'career' | 'growth' | 'connection' | 'creativity' | 'calm';

export type TraditionKey =
  | 'western'
  | 'vedic'
  | 'chinese'
  | 'numerology'
  | 'mayan'
  | 'celtic';

export interface BirthPlace {
  name: string;
  lat: number;
  lon: number;
  /** IANA time zone, e.g. Asia/Kolkata */
  tz: string;
}

export type SourceStatus = 'verified' | 'modern_invention' | 'flagged_no_source';

export type ThemeWeights = Record<ThemeKey, number>;

export interface ThemeMeta {
  key: ThemeKey;
  label: string;
  roman: string;
  latin: string;
  description: string;
  glyph: string;
  color: string;
  /** Spherical coordinates (radians) on the globe */
  latDeg: number;
  lonDeg: number;
  positiveActions: string[];
}

export interface TraditionEntry {
  id: string;
  sign: string;
  subtitle?: string;
  dateRule: string;
  themes: ThemeKey[];
  weights: ThemeWeights;
  interpretation: string;
  source: string | null;
  sourceStatus: SourceStatus;
  sourceNote?: string;
}

export interface TraditionDef {
  key: TraditionKey;
  name: string;
  shortName: string;
  roman: string;
  eraNote: string;
  modernInvention: boolean;
  modernInventionLabel?: string;
  boundaryNote: string;
  weightDisclaimer: string;
  nodeLatDeg: number;
  nodeLonDeg: number;
  entries: TraditionEntry[];
}

export interface TraditionsDatabase {
  schemaVersion: string;
  editorialDisclaimer: string;
  themes: ThemeMeta[];
  traditions: TraditionDef[];
}

export interface MatchedTraditionResult {
  tradition: TraditionDef;
  entry: TraditionEntry;
  boundaryFlag: string | null;
  computedDetail: string;
  userWeight: number;
}

export interface ThemeContributionRow {
  traditionKey: TraditionKey;
  traditionName: string;
  sign: string;
  entryWeight: number;
  userWeight: number;
  contribution: number;
  modernInvention: boolean;
  sourceStatus: SourceStatus;
}

export interface RankedThemeResult {
  theme: ThemeMeta;
  rank: number;
  score: number; // 0 to 100 weighted agreement index
  rawSum: number;
  maxPossible: number;
  agreeingCount: number; // traditions with entryWeight >= 7
  leadingTraditions: string[];
  divergingTraditions: string[];
  whyThisRank: string;
  positiveAction: string;
  contributions: ThemeContributionRow[];
}

export interface WeekdayRitual {
  weekdayIndex: number; // 0 = Sunday .. 6 = Saturday
  dayName: string;
  planetaryRuler: string;
  colorName: string;
  colorHex: string;
  colorNote: string;
  meditationTitle: string;
  meditationMinutes: number;
  meditationPrompt: string;
  suryaFocus: string;
  suryaSteps: string[];
  safetyNote: string;
}

export interface BirthInput {
  month: number; // 1-12
  day: number; // 1-31
  year: number; // 1900-2100
  /** Birth place. When set, `time` is local clock time there */
  place?: BirthPlace;
  /** Optional HH:MM: local time at `place`, or UTC when no place is set */
  time?: string;
}
