/**
 * Things the phone app and the admin panel must agree on exactly.
 *
 * MONEY IS ALWAYS INTEGER PAISA. Never a float, never rupees with a decimal
 * point. PKR2,500 is 250000. The database stores it that way and every
 * helper here takes it that way, so a rounding argument cannot start.
 *
 * The database is still the one that decides. These helpers only show its
 * numbers on a screen and must give the same answer it gives: the tests in
 * packages/shared/test/ pin the cases where that matters.
 */

/**
 * Which edition of the phone app this code is: a whole number, raised by one
 * in the same commit as any change that older copies on people's phones
 * would get wrong. The office can then ask every copy older than this to
 * update (public.app_control.min_edition, set from the admin panel, which
 * reads this same number) — but only once this edition is in the stores,
 * or everybody would be asked for an update they cannot get.
 *
 * Copies built before editions existed never ask, so they are never stopped.
 */
export const APP_EDITION = 13;

/** What a screen shows when nobody has agreed a price. Never "PKR0". */
export const NO_PRICE = 'no price yet';

/** How money is named on every screen (A178). The database's `rs()` says the same. */
export const CURRENCY = 'PKR';

/**
 * PKR2,500 — or "no price yet" when there is no figure.
 *
 * Written the way inDrive writes money, "PKR" then the figure with no space
 * (A178, the owner, 4 December 2026: "you have used the Rs which is wrong and
 * we have to use PKR like indrive is using"). CURRENCY is the one place the
 * word is; the database's rs() writes the same.
 *
 * Grouping is done by hand, in threes, rather than through Intl: Intl's
 * Pakistani locale differs between phones, and the same price must look the
 * same on every handset and in the admin panel. Paisa only appear when there
 * are some, which in practice is never.
 */
export function rupees(paisa: number | null | undefined): string {
  if (paisa === null || paisa === undefined) return NO_PRICE;
  if (!Number.isSafeInteger(paisa)) throw new Error(`Money must be whole paisa, got ${paisa}`);
  const negative = paisa < 0;
  const abs = Math.abs(paisa);
  const whole = Math.floor(abs / 100);
  const rest = abs % 100;
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const text = rest ? `${grouped}.${String(rest).padStart(2, '0')}` : grouped;
  return `${negative ? '−' : ''}${CURRENCY}${text}`;
}

/**
 * What Pechkas takes from a job, in paisa.
 *
 * Commission is set in basis points (1000 = 10%) and rounded DOWN, so any
 * odd paisa stays with the technician, never with Pechkas.
 */
export function commission(pricePaisa: number, bps: number): number {
  if (!Number.isSafeInteger(pricePaisa) || pricePaisa < 0) throw new Error('Price must be whole, positive paisa');
  if (!Number.isSafeInteger(bps) || bps < 0 || bps > 10000) throw new Error('Commission must be 0 to 10000 basis points');
  return Math.floor((pricePaisa * bps) / 10000);
}

/** What the technician keeps: shown to him before he accepts, as rupees, not as a percentage. */
export function technicianKeeps(pricePaisa: number, bps: number): number {
  return pricePaisa - commission(pricePaisa, bps);
}

/**
 * A Pakistani mobile number, as typed, turned into the form sign-in needs:
 * "+923001234567". Returns null for anything that is not a mobile number.
 *
 * People type it every way: 0300 1234567, 0300-1234567, +92 300 1234567,
 * 92300…, or just 300…. All of those are the same phone. A landline (051…)
 * is not, because a code cannot be sent to one.
 */
export function pakistaniMobile(typed: string): string | null {
  const digits = (typed ?? '').replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(digits)) return null;
  let local: string;
  if (digits.startsWith('92')) local = digits.slice(2);
  else if (digits.startsWith('0')) local = digits.slice(1);
  else local = digits;
  return /^3\d{9}$/.test(local) ? `+92${local}` : null;
}

/**
 * What the number box shows while somebody types after the fixed "+92":
 * digits only, grouped 3-3-4 ("300 111 2222"), at most ten. A leading 0, or
 * a pasted 92 / +92, is dropped, because "+92" is already in front of the
 * box; whatever comes out is still read by pakistaniMobile(), the one rule.
 */
export function typedMobile(typed: string): string {
  let d = (typed ?? '').replace(/\D/g, '');
  if (d.startsWith('92') && d.length > 10) d = d.slice(2);
  d = d.replace(/^0+/, '').slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ');
}

/** "+923001234567" → "0300 1234567", the way people read their own number. */
export function showMobile(e164: string): string {
  const local = e164.replace(/^\+?92/, '0');
  return /^03\d{9}$/.test(local) ? `${local.slice(0, 4)} ${local.slice(4)}` : e164;
}

/**
 * Why a sign-in code could not be sent, in plain words, from what Supabase
 * said. The app used to say "check your signal" for every failure, which
 * sent the owner looking at his phone's signal when Supabase had refused
 * the number. The sentence is for whoever is holding the phone; Supabase's
 * own words go underneath (see `authErrorDetails`), so a screenshot is
 * enough to tell what is wrong.
 */
export function explainAuthError(message: string | null | undefined, status?: number | null): string {
  const m = message ?? '';
  if (status === 0 || /network request failed|failed to fetch|fetch failed|network|timeout|timed out/i.test(m)) {
    return 'Pechkas could not be reached. Check your internet connection, then try again.';
  }
  // Supabase allows one code a minute per address, and says how long is left.
  // That is a few seconds, not "a few minutes", and the code already sent
  // still works — so say both.
  const soon = /after (\d+) seconds?/i.exec(m);
  if (soon) {
    const n = Number(soon[1]);
    return `A code was sent a moment ago, and it still works. You can ask for another in ${n} ${n === 1 ? 'second' : 'seconds'}.`;
  }
  if (/rate|too many/i.test(m) || status === 429) return 'Too many codes asked for. Wait a few minutes and try again.';
  if (/sign ?ups? (are |is )?(not allowed|disabled)/i.test(m)) return 'New accounts cannot be made right now. Please try again later.';
  if (/unsupported phone provider|phone (provider|logins?|signups?) (is |are )?disabled/i.test(m)) {
    return 'Signing in with a mobile number is switched off right now. Please try again later.';
  }
  // Twilio's own refusal comes through Supabase as "... is not a valid phone number".
  if (/invalid.*phone|phone.*invalid|not a valid phone/i.test(m)) return 'That number was not accepted. Check it and try again.';
  if (/email (provider|logins?|signups?) (is |are )?disabled/i.test(m)) return 'Signing in with an email is switched off right now. Please try again later.';
  if (/invalid.*email|email.*invalid/i.test(m)) return 'That email address was not accepted. Check it and try again.';
  // Supabase's words when its email sender (Resend, through SMTP) refuses or is not set up.
  if (/email|smtp|magic link/i.test(m)) return 'A code could not be emailed right now. Please try again later.';
  if (/sms|twilio|messagebird|vonage|textlocal|send/i.test(m)) return 'A code could not be sent to this number right now.';
  return 'The code could not be sent. Please try again.';
}

/**
 * What a sign-in link from an email brought back to the app.
 *
 * Supabase's email holds a link as well as the code. Tapped on the phone, it
 * goes to Supabase and comes back as pechkas://auth-callback?code=… — a
 * one-time code that only THIS phone can trade for a session, because the
 * other half of it (the PKCE verifier) never left the phone. A link carrying
 * a finished session (#access_token=…) is never accepted: any website can
 * open a pechkas:// address, and that would sign somebody into an account a
 * stranger chose — whose job list the stranger can read.
 */
export type SignInLink = { kind: 'code'; code: string } | { kind: 'error'; why: string } | { kind: 'none' };

export function readSignInLink(link: string | null | undefined): SignInLink {
  if (!link) return { kind: 'none' };
  const [beforeHash, hash = ''] = link.split('#', 2);
  const query = beforeHash.includes('?') ? beforeHash.slice(beforeHash.indexOf('?') + 1) : '';
  const q = new URLSearchParams(query);
  const h = new URLSearchParams(hash);
  const get = (k: string) => q.get(k) ?? h.get(k);
  const error = get('error_code') ?? get('error');
  if (error) {
    const said = get('error_description') ?? error;
    if (/expired|invalid/i.test(`${error} ${said}`)) {
      return { kind: 'error', why: 'This link has expired or was already used. Ask for a new code.' };
    }
    return { kind: 'error', why: `The link did not work: ${said}` };
  }
  const code = q.get('code');
  if (code && /^[A-Za-z0-9-]{8,}$/.test(code)) return { kind: 'code', code };
  return { kind: 'none' };
}

/** Why trading a link's code for a session failed, in plain words. */
export function explainLinkError(message: string | null | undefined): string {
  const m = message ?? '';
  if (/network|fetch|timeout/i.test(m)) return 'Pechkas could not be reached. Check your internet connection, then tap the link again.';
  if (/flow state|verifier|expired|invalid|not found/i.test(m)) {
    return 'This link is from an older email, or was opened on a different phone. Use the newest email, on the phone you asked from — or type its code.';
  }
  return 'The link did not work. Type the code from the email instead, or ask for a new one.';
}

/** "Supabase said: … (400) · abcd.supabase.co", for the small print under that sentence. */
export function authErrorDetails(message: string | null | undefined, status: number | null | undefined, url: string): string {
  let host = '';
  try {
    host = new URL(url).host;
  } catch {
    host = url ? 'an address that is not a web address' : 'no address';
  }
  return `Details: ${message || 'no message'}${status ? ` (${status})` : ''} · ${host}`;
}

/**
 * How many digits a sign-in code has: the same for email and for a text
 * message, so the code screen always shows the same row of boxes.
 *
 * Supabase decides the real length — Authentication → Sign In / Providers →
 * Email → "Email OTP Length", and the same under Phone for text messages.
 * Both must say 6. The code screen used to guess, starting with six boxes and
 * adding more as digits arrived, up to ten; with Supabase set to 8 that meant
 * a row that grew while somebody typed. docs/OWNER.md has the steps.
 */
export const CODE_DIGITS = 6;

/**
 * What was typed or pasted into the code boxes: the digits only, never more
 * than CODE_DIGITS. If there were more — an email from a Supabase still set
 * to a longer code, or a code pasted with something else stuck to it —
 * `extra` says how many digits arrived, so the screen can say so rather than
 * quietly cut a code short and then call it wrong.
 */
export function readCode(text: string | null | undefined): { digits: string; extra: number | null } {
  const all = (text ?? '').replace(/\D/g, '');
  return { digits: all.slice(0, CODE_DIGITS), extra: all.length > CODE_DIGITS ? all.length : null };
}

/**
 * The first name Google gave, to fill in the welcome screen's box — which
 * the person can still change. Google sends `given_name` and the whole
 * `full_name`/`name`; nothing is guessed beyond the first word, and anything
 * that is not plainly a name (empty, or longer than the box allows) gives
 * nothing, so the box is simply empty as before.
 */
export function firstNameFrom(meta: Record<string, unknown> | null | undefined): string {
  const pick = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const given = pick(meta?.given_name);
  const whole = pick(meta?.full_name) || pick(meta?.name);
  const name = given || whole.split(/\s+/)[0] || '';
  return name.length >= 1 && name.length <= 40 && !/[@\d]/.test(name) ? name : '';
}

/**
 * Which of Pechkas' sectors a place is in, read from what the phone's own
 * map service says about the pin (Android's geocoder, Apple's on iPhone):
 * `texts` are its lines, most precise first (district, name, street, the
 * whole address, then the city). Only a name on `sectors` can come back —
 * never one the list does not have — and null when none is there, so the
 * customer taps it instead. "F-11/2", "F 11 Markaz" and "f‑11" are all F-11;
 * "F-1" is never read out of "F-11", nor "G-1" out of "G-13".
 */
export function sectorIn(texts: readonly (string | null | undefined)[], sectors: readonly string[]): string | null {
  const grid = sectors.filter((s) => /^[A-Z]-\d{1,2}$/.test(s));
  // Longest first, so a longer name is never cut short by a shorter one inside it.
  const named = sectors.filter((s) => !grid.includes(s)).sort((a, b) => b.length - a.length);
  const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const also: Record<string, string[]> = { DHA: ['Defence Housing Authority', 'Defense Housing Authority'] };
  for (const raw of texts) {
    const text = (raw ?? '').replace(/[‐-―]/g, '-');
    if (!text.trim()) continue;
    for (const s of grid) {
      const [letter, number] = s.split('-');
      if (new RegExp(`(?<![A-Za-z0-9])${letter}\\s*-?\\s*${number}(?![0-9])`, 'i').test(text)) return s;
    }
    for (const s of named) {
      for (const name of [s, ...(also[s] ?? [])]) {
        if (new RegExp(`(?<![A-Za-z0-9])${escape(name)}(?![A-Za-z0-9])`, 'i').test(text)) return s;
      }
    }
  }
  return null;
}

/**
 * The street the phone's map service names for a pin, to fill the Street box
 * so the customer need not type it — or '' when it names none worth showing:
 * nothing, a Plus Code ("8M4R+2V"), the sector itself, or something too long
 * for the box. The customer can always correct it.
 */
export function streetIn(street: string | null | undefined, sector: string | null): string {
  const s = (street ?? '').trim();
  if (!s || s.length > 60) return '';
  if (/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{0,3}\b/i.test(s)) return '';
  if (sector && sectorIn([s], [sector]) === sector && s.replace(/[\s-]/g, '').length <= sector.replace(/[\s-]/g, '').length + 3) return '';
  return s;
}

/**
 * When a job is wanted: as soon as possible, or a day of the coming week
 * (today and the six after it) in a two-hour window. The database keeps the
 * same seven windows (post_job(), window_text()), and both work on
 * Pakistan's clock, UTC+5 all year, whatever the phone's own clock says.
 */
export const WINDOWS = [8, 10, 12, 14, 16, 18, 20] as const;
export const DAYS_AHEAD = 6;

/**
 * Jobs run 7am to 10pm, Pakistan time, as built (A116). **The office may change
 * both hours (A168)**: the database's day_opens_hour (5 to 10) and
 * day_closes_hour (20 to 23), which a phone reads with `day_hours()`. These
 * three numbers are only what a screen says until it has asked. A job is for
 * today until an hour before the day closes, and after that for tomorrow;
 * before the day opens it is for today, from the opening. A chosen technician
 * counts as late LATE_GRACE_MINUTES after he was due (Google's minutes when
 * she chose him), which is locked: the terms say it.
 */
export const DAY_OPENS_HOUR = 7;
export const DAY_CLOSES_HOUR = 22;
export const LAST_POST_HOUR = DAY_CLOSES_HOUR - 1;
export const LATE_GRACE_MINUTES = 15;

/** The hours jobs run: hours of Pakistan's clock. `closes` may be 24, midnight at the end of the day. */
export type DayHours = { opens: number; closes: number; last_post: number };
export const DAY_HOURS: DayHours = { opens: DAY_OPENS_HOUR, closes: DAY_CLOSES_HOUR, last_post: LAST_POST_HOUR };

/**
 * What `day_hours()` answered, or null when it is not three whole hours in
 * order: an answer the app cannot trust changes nothing on a screen.
 */
export function readDayHours(data: unknown): DayHours | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const hour = (v: unknown, most = 23) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most ? v : null);
  const opens = hour(d.opens);
  const closes = hour(d.closes, 24);
  const last = hour(d.last_post);
  if (opens === null || closes === null || last === null) return null;
  return opens < last && last <= closes ? { opens, closes, last_post: last } : null;
}

/** An hour of the day as the screens say it: 7 is "7am", 22 is "10pm". The database's hour_text() says the same. */
export function hourText(hour: number): string {
  // 24 is midnight at the end of the day: "12am", as 0 is.
  const h = ((Math.trunc(hour) % 24) + 24) % 24;
  return `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;
}

/** The day an as-soon-as-possible job is for, posted at `now`: today until `lastPost`, the database's hour. */
export function asapDay(now: { date: string; hour: number } = pkNow(), lastPost: number = LAST_POST_HOUR): string {
  return now.hour < lastPost ? now.date : addDays(now.date, 1);
}

/**
 * What one tap of − or + changes a price by, on Post a job and in the
 * technician's offer sheet: PKR50 (the owner's choice; it was PKR100). The
 * database only asks for whole rupees, so any step that is whole rupees works.
 */
export const PRICE_STEP_PAISA = 5000;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const clock = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;

/** "8–10am", "10am–12pm", "12–2pm": the window starting at `from`. */
export function windowLabel(from: number): string {
  const to = from + 2;
  const sameHalf = (from < 12) === (to < 12) && to !== 12;
  return sameHalf ? `${from % 12 === 0 ? 12 : from % 12}–${clock(to)}` : `${clock(from)}–${clock(to)}`;
}

/** Today's date and the hour, in Pakistan. */
export function pkNow(at: Date = new Date()): { date: string; hour: number } {
  const pk = new Date(at.getTime() + 5 * 60 * 60 * 1000);
  return { date: pk.toISOString().slice(0, 10), hour: pk.getUTCHours() };
}

/**
 * A moment as a clock on Pakistan's time, "3:45pm", whatever the phone's own
 * time zone (Pakistan keeps no summer time, so it is always five hours on).
 */
export function pkClock(iso: string): string {
  const pk = new Date(new Date(iso).getTime() + 5 * 60 * 60 * 1000);
  const h = pk.getUTCHours();
  const m = String(pk.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 === 0 ? 12 : h % 12}:${m}${h < 12 ? 'am' : 'pm'}`;
}

/** The date `n` days after `date` (both "YYYY-MM-DD"). */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Today", "Tomorrow", or "Sat 1 Nov". */
export function dayLabel(date: string, today: string = pkNow().date): string {
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  const d = new Date(`${date}T00:00:00Z`);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** The windows that may still be chosen on `date`: on today, only those not yet started. */
export function openWindows(date: string, now: { date: string; hour: number } = pkNow()): number[] {
  return WINDOWS.filter((w) => date !== now.date || w > now.hour);
}

export type WhenFields = {
  when_kind: 'now' | 'today' | 'tomorrow' | 'later';
  when_part?: 'morning' | 'afternoon' | 'evening' | null;
  when_date?: string | null;
  when_from?: number | null;
};

/**
 * When a job is wanted, in the screens' words: "As soon as possible",
 * "Today, 10am–12pm", "Sat 1 Nov, 6–8pm". A job posted before days could be
 * booked has no window: "Today, evening", read from its date when it has one,
 * so a job posted for tomorrow does not still say tomorrow the day after.
 */
export function whenLabel(j: WhenFields, today: string = pkNow().date): string {
  if (j.when_kind === 'now') return 'As soon as possible';
  const day = j.when_date ? dayLabel(j.when_date, today) : j.when_kind === 'tomorrow' ? 'Tomorrow' : 'Today';
  if (j.when_from !== null && j.when_from !== undefined) return `${day}, ${windowLabel(j.when_from)}`;
  return j.when_part ? `${day}, ${j.when_part}` : day;
}
