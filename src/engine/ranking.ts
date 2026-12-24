import { TRADITIONS_DB } from './astroCalc';
import ritualsRaw from '../data/rituals.json';
import type {
  BirthInput,
  MatchedTraditionResult,
  RankedThemeResult,
  ThemeContributionRow,
  ThemeKey,
  WeekdayRitual,
} from './types';

interface RitualsData {
  safetyNote: string;
  suryaNamaskarBase: string[];
  weekdays: Array<{
    weekdayIndex: number;
    dayName: string;
    planetaryRuler: string;
    colorName: string;
    colorHex: string;
    colorNote: string;
    meditationTitle: string;
    meditationMinutes: number;
    meditationPrompt: string;
    suryaFocus: string;
  }>;
}

const RITUALS_DATA = ritualsRaw as RitualsData;

/**
 * Compute weighted agreement ranking across the 6 traditions for all 5 themes.
 * Score formula (0–100 normalized agreement index):
 *   score = ( Σ (entryWeight_i × userWeight_i) / Σ (10 × userWeight_i) ) × 100
 * Never labeled "accuracy" — strictly weighted symbolic agreement.
 */
export function rankThemes(
  matches: MatchedTraditionResult[],
  birthInput: BirthInput,
): RankedThemeResult[] {
  const totalUserWeight = matches.reduce((sum, m) => sum + m.userWeight, 0);
  const maxPossible = totalUserWeight * 10;

  const rows: RankedThemeResult[] = TRADITIONS_DB.themes.map((theme) => {
    const contributions: ThemeContributionRow[] = matches.map((m) => {
      const entryWeight = m.entry.weights[theme.key];
      const contribution = entryWeight * m.userWeight;
      return {
        traditionKey: m.tradition.key,
        traditionName: m.tradition.shortName,
        sign: m.entry.sign,
        entryWeight,
        userWeight: m.userWeight,
        contribution: Number(contribution.toFixed(2)),
        modernInvention: m.tradition.modernInvention,
        sourceStatus: m.entry.sourceStatus,
      };
    });

    const rawSum = contributions.reduce((sum, c) => sum + c.contribution, 0);
    const score = maxPossible > 0 ? Math.round((rawSum / maxPossible) * 100) : 0;

    const sortedContrib = [...contributions].sort((a, b) => b.entryWeight - a.entryWeight);
    const agreeing = sortedContrib.filter((c) => c.entryWeight >= 7);
    const diverging = sortedContrib.filter((c) => c.entryWeight <= 4);

    const leadingTraditions = agreeing.slice(0, 3).map((c) => `${c.traditionName} (${c.sign})`);
    const divergingTraditions = diverging.map((c) => `${c.traditionName} (${c.sign})`);

    const whyThisRank = buildWhyThisRank(theme.label, agreeing.length, sortedContrib, diverging);

    // Deterministic positive action selection tied to date + theme
    const actionIdx =
      (birthInput.year + birthInput.month + birthInput.day + theme.roman.length) %
      theme.positiveActions.length;

    return {
      theme,
      rank: 1,
      score,
      rawSum: Number(rawSum.toFixed(2)),
      maxPossible: Number(maxPossible.toFixed(2)),
      agreeingCount: agreeing.length,
      leadingTraditions,
      divergingTraditions,
      whyThisRank,
      positiveAction: theme.positiveActions[actionIdx],
      contributions,
    };
  });

  // Sort highest agreement score first; break ties deterministically by rawSum then theme label
  rows.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.rawSum !== a.rawSum) return b.rawSum - a.rawSum;
    return a.theme.label.localeCompare(b.theme.label);
  });

  rows.forEach((row, idx) => {
    row.rank = idx + 1;
  });

  return rows;
}

function buildWhyThisRank(
  themeLabel: string,
  agreeingCount: number,
  sorted: ThemeContributionRow[],
  diverging: ThemeContributionRow[],
): string {
  const top = sorted.slice(0, 2);
  const topPhrase = top.map((c) => `${c.traditionName} (${c.sign}, ${c.entryWeight}/10)`).join(' and ');

  if (agreeingCount >= 5) {
    return `${agreeingCount} of 6 traditions emphasize ${themeLabel.toLowerCase()} (7+/10), led by ${topPhrase}.`;
  }
  if (agreeingCount >= 3) {
    const contrast =
      diverging.length > 0
        ? ` ${diverging[0].traditionName} (${diverging[0].entryWeight}/10) pulls least toward it.`
        : '';
    return `${agreeingCount} of 6 traditions lean toward ${themeLabel.toLowerCase()}, headed by ${topPhrase}.${contrast}`;
  }
  if (agreeingCount >= 1) {
    return `Only ${agreeingCount} of 6 traditions place strong emphasis on ${themeLabel.toLowerCase()} — chiefly ${topPhrase} — keeping this lower on the shared index.`;
  }
  return `No tradition scores ${themeLabel.toLowerCase()} at 7 or above for this date; ${topPhrase} remain the modest leaders.`;
}

/** Get daily ritual for a given JS weekday index (0 = Sunday .. 6 = Saturday). */
export function getWeekdayRitual(weekdayIndex: number): WeekdayRitual {
  const idx = ((weekdayIndex % 7) + 7) % 7;
  const entry = RITUALS_DATA.weekdays[idx];
  return {
    ...entry,
    suryaSteps: RITUALS_DATA.suryaNamaskarBase,
    safetyNote: RITUALS_DATA.safetyNote,
  };
}

/** Get a concise theme-keyed color label helper */
export function getThemeColor(key: ThemeKey): string {
  return TRADITIONS_DB.themes.find((t) => t.key === key)?.color ?? '#1f2440';
}
