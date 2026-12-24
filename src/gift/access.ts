/**
 * A private first-sign-in gift. The words are in gift.ts.
 * RELEASED was turned on once the giver approved it. Set it to false to hide the
 * gift again: then only the giver's own account sees it, as a preview.
 */
export const RELEASED = true;

/** Fingerprints of the two accounts, so no address is written in the public code. */
const RECIPIENT = '15f9c8a2769095442c8b7684e35cd312dbafe0f306c35149a70d693b537b35af';
const GIVER = 'd4e0aca62a95c0115818ddb13451646d95e8f6f7d724a63347b10e8e8325ef1d';

export type GiftRole = 'recipient' | 'preview';

async function fingerprint(email: string): Promise<string> {
  const [local, domain = ''] = email.trim().toLowerCase().split('@');
  // Gmail ignores dots, so the same person may be written either way
  const address = `${domain === 'gmail.com' ? local.replaceAll('.', '') : local}@${domain}`;
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(address)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function giftRoleFor(email: string, released = RELEASED): Promise<GiftRole | null> {
  try {
    const print = await fingerprint(email);
    if (print === GIVER) return 'preview';
    return print === RECIPIENT && released ? 'recipient' : null;
  } catch {
    return null;
  }
}

const seenKey = (userId: string) => `oracle-globe-gift-${userId}`;

export function giftSeen(userId: string): boolean {
  try {
    return localStorage.getItem(seenKey(userId)) !== null;
  } catch {
    return false;
  }
}

/** Used when the account is deleted, so nothing of hers stays behind. */
export function clearGift(userId: string): void {
  try {
    localStorage.removeItem(seenKey(userId));
    localStorage.removeItem(`oracle-globe-studio-${userId}`);
  } catch {
    // Storage is blocked, so nothing was kept
  }
}

export function markGiftSeen(userId: string): void {
  try {
    localStorage.setItem(seenKey(userId), new Date().toISOString());
  } catch {
    // Private browsing: it will simply play again next time
  }
}
