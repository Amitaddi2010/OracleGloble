import { describe, expect, it } from 'vitest';
import positivity from '../data/positivity.json';
import rituals from '../data/rituals.json';
import traditions from '../data/traditions.json';

const BANNED_PREDICTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'claim of accuracy', regex: /\baccura(te|cy)\b/i },
  { label: 'death/mortality prediction', regex: /\b(die|death|fatal|lifespan|mortality)\b/i },
  { label: 'medical/health prediction', regex: /\b(cure|diagnos|cancer|disease|illness|pregnant prediction|medical prognosis)\b/i },
  { label: 'money/wealth prediction', regex: /\b(lottery|stock market|rich|wealthy|millionaire|guaranteed income|financial fortune)\b/i },
  { label: 'emoji character', regex: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u },
];

describe('Editorial guardrails & data integrity lint', () => {
  it('contains zero banned prediction claims, accuracy claims, or emoji in traditions.json', () => {
    for (const trad of traditions.traditions) {
      for (const entry of trad.entries) {
        const text = `${entry.interpretation} ${entry.sourceNote ?? ''}`;
        for (const rule of BANNED_PREDICTION_PATTERNS) {
          expect(text, `[${trad.key}/${entry.id}] violated ${rule.label}`).not.toMatch(rule.regex);
        }
      }
    }
  });

  it('contains zero banned prediction claims or emoji in rituals.json', () => {
    for (const w of rituals.weekdays) {
      const text = `${w.meditationTitle} ${w.meditationPrompt} ${w.suryaFocus} ${w.colorNote}`;
      for (const rule of BANNED_PREDICTION_PATTERNS) {
        expect(text, `[weekday/${w.dayName}] violated ${rule.label}`).not.toMatch(rule.regex);
      }
    }
    expect(rituals.safetyNote).toMatch(/safety/i);
  });

  it('contains zero banned prediction claims or emoji in positivity.json', () => {
    Object.entries(positivity.themeReframes).forEach(([k, v]) => {
      const text = `${v.quietMotif} ${v.positiveLens} ${v.mindsetTweak} ${v.encouragement}`;
      for (const rule of BANNED_PREDICTION_PATTERNS) {
        expect(text, `[reframe/${k}] violated ${rule.label}`).not.toMatch(rule.regex);
      }
    });
    for (const w of positivity.weekdayCare) {
      const text = `${w.foodTip} ${w.helpOthers} ${w.animalCare} ${w.mindsetTip} ${w.meditationTip}`;
      for (const rule of BANNED_PREDICTION_PATTERNS) {
        expect(text, `[care/${w.dayName}] violated ${rule.label}`).not.toMatch(rule.regex);
      }
    }
    expect(positivity.animalSafetyNote).toMatch(/species-safe/i);
  });

  it('keeps Celtic Tree explicitly marked modernInvention and Numerology flagged without invented sources', () => {
    const celtic = traditions.traditions.find((t) => t.key === 'celtic')!;
    expect(celtic.modernInvention).toBe(true);
    const numerology = traditions.traditions.find((t) => t.key === 'numerology')!;
    for (const entry of numerology.entries) {
      expect(entry.source).toBeNull();
      expect(entry.sourceStatus).toBe('flagged_no_source');
    }
  });
});
