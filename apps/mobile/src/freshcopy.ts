/**
 * When a waiting update of the app may start by itself.
 *
 * An update is fetched while the app is open and, left alone, starts only
 * the NEXT time the app is opened from nothing. On a phone that keeps apps
 * open for days that can be never: the owner tested a fault a day after its
 * fix was sent and still saw the fault, twice (4 and 5 December 2026).
 *
 * So the app starts the waiting update itself, but only where nothing can be
 * lost: on a screen with nothing half done on it, and either just after the
 * app was opened or on coming back to it after a while away. Never in the
 * middle of a form, a sign-in, the camera, a chat or a job's own screen, and
 * never the same update twice (if it could not start, the phone's own next
 * opening tries it).
 *
 * No phone in this file, so the rule can be tested (`freshcopy.test.ts`).
 */

/** Just opened: this long after the app started, a restart looks like part of opening. */
export const JUST_OPENED_MS = 20_000;
/** Back after at least this long away: a restart looks like the app opening again. */
export const AWAY_BEFORE_RESTART_MS = 60_000;
/** While the app stays open, look for a new update when it comes to the front, this often at most. */
export const LOOK_EVERY_MS = 10 * 60_000;

/**
 * Screens with nothing half done on them: home, the welcome screen, "How
 * will you use Pechkas?", My jobs, Settings, and the technician's first
 * screen (his job in progress is the database's; it is drawn again).
 */
export function resting(segments: readonly string[]): boolean {
  const first = segments[0] ?? '';
  const second = segments[1] ?? '';
  if (first === 'pro') return second === '';
  return (first === '' || first === 'start' || first === 'choose' || first === 'jobs' || first === 'me') && second === '';
}

export type CopyMoment = {
  /** The update fetched and waiting, if any. */
  pendingId: string | null;
  /** The update this phone already started by itself once. */
  triedId: string | null;
  segments: readonly string[];
  /** How long the app has been running. */
  openMs: number;
  /** How long the app was out of sight before it came back just now; null when it did not just come back. */
  awayMs: number | null;
};

export function startsNow(m: CopyMoment): boolean {
  if (!m.pendingId || m.pendingId === m.triedId) return false;
  if (!resting(m.segments)) return false;
  if (m.awayMs !== null && m.awayMs >= AWAY_BEFORE_RESTART_MS) return true;
  return m.openMs <= JUST_OPENED_MS;
}
