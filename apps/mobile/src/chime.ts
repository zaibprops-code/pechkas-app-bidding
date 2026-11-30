/**
 * When the offer sound plays, and which version (src/sound.ts plays it). Kept
 * apart from the player so the rule can be tested without a phone.
 */
export const GAP_MS = 3000;
export const SHORT_WITHIN_MS = 60_000;

/**
 * Which sound a chime at `now` plays, given when the last one played (0:
 * never). The whole sound the first time; only its ending while one played
 * within SHORT_WITHIN_MS; none at all within GAP_MS of the last.
 */
export function chimeKind(now: number, lastAt: number): 'full' | 'short' | null {
  if (lastAt && now - lastAt < GAP_MS) return null;
  return lastAt && now - lastAt < SHORT_WITHIN_MS ? 'short' : 'full';
}
