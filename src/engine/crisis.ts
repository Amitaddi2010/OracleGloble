/**
 * Spots journal entries that mention self-harm or suicide, so the app can point
 * to real help instead of giving an upbeat reframe. This is a simple phrase
 * check: it errs towards showing help, and it cannot catch every wording.
 */
const CRISIS_PATTERNS: readonly RegExp[] = [
  /suicid/,
  /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting) my ?self\b/,
  /\bself[\s-]?harm/,
  /\b(end|ending|take|taking) (my|my own) life\b/,
  /\b(want|wanted|wanting|wish|going) (to )?(die|be dead)\b/,
  /\bwanna die\b/,
  /\bwish i (was|were) (dead|never born)\b/,
  /\b(don'?t|do not) (want|wish) to (live|be alive|exist|wake up)\b/,
  /\b(no reason|nothing left) to live\b/,
  /\bbetter off (dead|without me)\b/,
  /\bend it all\b/,
  /\boverdos(e|ing)\b/,
  /\b(khudkushi|aatmahatya|atmahatya)\b/,
  /\bmarna chaht[ai]\b/,
];

export function isCrisisMessage(text: string): boolean {
  const normalized = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalized));
}

export const CRISIS_SUPPORT_MESSAGE =
  'It sounds like you are carrying something very painful. You deserve support from a real person, and this app cannot give it. ' +
  'In India, call Tele-MANAS on 14416 (free, 24/7). In the US, call or text 988. Elsewhere, findahelpline.com lists local lines. ' +
  'If you are in immediate danger, call your emergency number (112 or 911) now. If you can, tell someone near you how you are feeling.';
