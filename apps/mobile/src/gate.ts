/**
 * Where the app sends somebody who is on a screen they may not be on yet.
 * `Gate` in `app/_layout.tsx` asks this and does nothing else, so the rule
 * can be tested without a phone (`gate.test.ts`).
 *
 * Like every big app: nothing opens until you have signed in. A phone with
 * nobody signed in goes to the welcome screen; a signed-in phone that lands
 * on the welcome or sign-in screen goes to its own home; an account that has
 * not finished setting up goes to finish it: "How will you use Pechkas?"
 * when it has no mode yet, the welcome screen when an email account still
 * has no mobile number.
 */

/**
 * Screens anybody may see without an account: the welcome screen, the steps
 * of signing in, and the safety page — its emergency numbers are offered on
 * the "paused" and "please update" screens to everybody, signed in or not.
 */
export const OPEN = new Set(['start', 'sign-in', 'verify', 'auth-callback', 'legal', 'safety', 'goodbye']);

/**
 * Screens a signed-in account may be on before it has a mode and a number.
 *
 * Every screen the steps of setting up can OPEN must be here, or the gate
 * takes the person out of the middle of what they were doing: `record` is
 * Pechkas' own camera, where a new technician takes his photo before his
 * account has a mode (the owner's phone, 4 December 2026: tapping the photo
 * tile threw him back to "How will you use Pechkas?"); `help` is the form's
 * Help button; `safety` is Help's last row.
 */
export const SETTING_UP = new Set(['choose', 'welcome', 'verify', 'auth-callback', 'legal', 'record', 'help', 'safety']);

/**
 * A new technician gives his name in the application itself (A153), so an
 * account with no mode yet may be on the technician's start and form, and on
 * the page the form opens for his CNIC photos (A171).
 */
export const onTheForm = (segments: readonly string[]) =>
  segments[0] === 'pro' && (segments[1] === 'start' || segments[1] === 'apply' || segments[1] === 'cnic');

/** What the gate needs to know about an account; null while it is not known yet. */
export type GateAccount = { role?: string | null; needs_phone?: boolean } | null | undefined;

/** `home` is the account's own first screen (`routeFor()`); null moves nobody. */
export type GateSends = 'start' | 'home' | 'choose' | 'welcome' | null;

export function gateSends(segments: readonly string[], signedIn: boolean, account: GateAccount): GateSends {
  const first = segments[0] ?? '';
  if (!signedIn) return OPEN.has(first) ? null : 'start';
  // Wait for the account: its own home depends on who this is.
  if (first === 'start' || first === 'sign-in') return account ? 'home' : null;
  if (!account) return null;
  if ((!account.role || account.needs_phone) && !SETTING_UP.has(first) && !onTheForm(segments)) return account.role ? 'welcome' : 'choose';
  return null;
}
