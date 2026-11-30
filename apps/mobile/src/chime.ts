/**
 * When the offer sound plays (src/sound.ts plays it). Kept apart from the
 * player so the rule can be tested without a phone.
 */
export const GAP_MS = 3000;

/**
 * May the offer sound play at `now`, given when it last played (0: never)?
 * The same sound for every offer (the owner, A157: people learn a sound by
 * hearing the same one every time), but never twice within GAP_MS, so offers
 * that arrive together are one sound.
 */
export function mayChime(now: number, lastAt: number): boolean {
  return !lastAt || now - lastAt >= GAP_MS;
}
