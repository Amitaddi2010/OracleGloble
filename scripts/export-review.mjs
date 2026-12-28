// Writes every reading text to one spreadsheet file for an astrologer to review.
// Usage: npm run export:review
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { DAY_AHEAD, DAY_TONES } from '../src/engine/dayAhead.ts';
import { ACTIONS, MOON_PLACES, STAR_TONES } from '../src/engine/dailyContent.ts';

const rows = [['Set', 'Item', 'Field', 'Current text', 'OK? (yes/no)', 'Suggested change']];
const add = (set, item, field, text) => rows.push([set, item, field, text, '', '']);

MOON_PLACES.forEach((p, i) => {
  const item = `Moon ${i + 1} from birth Moon sign`;
  add('Daily: Moon position', item, 'About', p.about);
  add('Daily: Moon position', item, 'Meaning', p.meaning);
  const d = DAY_AHEAD[i];
  add('Daily: Moon position', item, 'Work and study', d.work);
  add('Daily: Moon position', item, 'Love and family', d.people);
  add('Daily: Moon position', item, 'Energy and mood', d.energy);
  add('Daily: Moon position', item, 'Good for', d.goodFor.join('; '));
  add('Daily: Moon position', item, 'Go easy on', d.goEasyOn.join('; '));
  p.headlines.forEach((h, n) => add('Daily: Moon position', item, `Headline ${n + 1}`, h));
});
for (const t of Object.values(DAY_TONES)) add('Daily: day label', t.title, 'Text', t.text);
STAR_TONES.forEach((s, i) => {
  add('Daily: birth star', `Step ${i + 1} of 9`, 'What to expect', s.expect);
  add('Daily: birth star', `Step ${i + 1} of 9`, 'Nudge', s.nudge);
});
for (const [habit, list] of Object.entries(ACTIONS)) {
  list.forEach((text, i) => add('Daily: action', `${habit} ${i + 1}`, 'Action', text));
}
const houses = JSON.parse(readFileSync('src/data/planetHouses.json', 'utf8'));
for (const [planet, list] of Object.entries(houses.planets)) {
  for (const note of list) {
    const item = `${planet} in house ${note.house}`;
    add('House wheel', item, 'Gentle note (written for app)', note.reflection);
    if (note.classical) add('House wheel', item, `Paraphrase of ch. XX st. ${note.verse}`, note.classical);
  }
}
const { traditions } = JSON.parse(readFileSync('src/data/traditions.json', 'utf8'));
for (const t of traditions) {
  for (const e of t.entries) add(`Sign meanings: ${t.shortName}`, e.sign, 'Meaning', e.interpretation);
}
const dasha = JSON.parse(readFileSync('src/data/dashaThemes.json', 'utf8'));
for (const [lord, text] of Object.entries(dasha.lords)) {
  add('Dasha', `${lord} period`, 'Theme', text.theme);
  add('Dasha', `${lord} period`, 'About', text.about);
  add('Dasha', `${lord} period`, 'Question', text.ask);
}

const csv = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\r\n');
mkdirSync('review', { recursive: true });
// The leading mark lets Excel read the accents and apostrophes correctly
writeFileSync('review/reading-text-review.csv', `\uFEFF${csv}\r\n`);
console.log(`${rows.length - 1} lines written to review/reading-text-review.csv`);
