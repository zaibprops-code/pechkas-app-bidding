/**
 * Sign-in codes by SMS, through a company Supabase has no switch for (A172).
 *
 * Supabase makes the code and checks it, as always. With its "Send SMS Hook"
 * on, it does not hand the code to Twilio: it sends it here, signed, and this
 * file hands the text to the SMS company. One file, so it can be pasted into
 * Supabase's own editor (Edge Functions → Deploy a new function → Via Editor,
 * name "sms"), with "Verify JWT" switched OFF for it, because Supabase's own
 * request carries a signature and no sign-in.
 *
 * The app does not change: it asks Supabase for a code, as before.
 *
 * Secrets, set in Supabase (Edge Functions → Secrets), never in this file:
 *   SEND_SMS_HOOK_SECRET  the secret Supabase shows when the hook is made
 *                         ("v1,whsec_…"); only a request signed with it is read
 *   SMS_PROVIDER          which company: 'brevo' or 'sendpk'; anything else
 *                         sends nothing
 *   SMS_API_KEY           the company's key
 *   SMS_SENDER            the name the text comes from, letters and digits,
 *                         11 at most; when it is not set, 'Pechkas' (Brevo) or
 *                         SendPK's short code
 *   SMS_TEMPLATE_ID       SendPK only: the number of the approved template
 *                         whose words are the text (see `sendpk` below)
 *
 * What may be logged: that a text was refused and the company's own short
 * reason. Never the code, never the number, never a key.
 */

export type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;

/** The words of the text. The same sentence Supabase's own sender was given (docs/OWNER.md). SendPK has them as SENDPK_TEMPLATE. */
export function messageFor(code: string): string {
  return `Your Pechkas code is ${code}. Do not share it with anyone, including Pechkas.`;
}

/**
 * A Pakistani mobile number as digits with the country in front, "923001112222", or null.
 * Pechkas signs in Pakistani numbers only (pakistaniMobile() in packages/shared, tidy_mobile()
 * in the database): a text to any other country is never paid for.
 */
export function pakistani(phone: unknown): string | null {
  if (typeof phone !== 'string') return null;
  const digits = phone.replace(/[\s\-().]/g, '').replace(/^\+/, '');
  return /^923\d{9}$/.test(digits) ? digits : null;
}

/**
 * Which number this code is for.
 *
 * Supabase says it in `sms.phone`. A copy of Supabase from before that field
 * existed says only the account: `user.phone` is the number it has, and
 * `user.new_phone` a number it is changing to. With only one of them there is
 * no doubt. With both and no `sms.phone`, nothing is sent: a code for a NEW
 * number sent to the old one would let somebody claim a number that is not
 * theirs, and a sign-in code sent to a number typed long ago would go to a
 * stranger.
 */
export function numberFor(event: { user?: { phone?: unknown; new_phone?: unknown }; sms?: { phone?: unknown } }): string | null {
  const said = event.sms?.phone;
  if (typeof said === 'string' && said.trim()) return pakistani(said);
  const has = typeof event.user?.phone === 'string' ? event.user.phone.trim() : '';
  const next = typeof event.user?.new_phone === 'string' ? event.user.new_phone.trim() : '';
  if (has && next && pakistani(has) !== pakistani(next)) return null;
  return pakistani(next || has);
}

// --- Supabase's signature ------------------------------------------------------------------------

/** Supabase refuses nothing older itself; the Standard Webhooks rule is five minutes either way. */
const FRESH_SECONDS = 300;

function bytesOf(base64: string): Uint8Array | null {
  try {
    return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/**
 * Is this request Supabase's own? (Standard Webhooks: an HMAC-SHA256 of "id.time.body" with
 * the hook's secret, in base64, sent as "v1,<signature>".) Several secrets may be given,
 * joined with "|", for the day one is changed.
 */
export async function signed(raw: string, headers: Headers, secret: string | undefined, now = Date.now()): Promise<boolean> {
  const id = headers.get('webhook-id');
  const at = Number(headers.get('webhook-timestamp'));
  const given = [...(headers.get('webhook-signature') ?? '').matchAll(/v1,([A-Za-z0-9+/=]+)/g)].map((m) => m[1]);
  if (!secret || !id || !Number.isFinite(at) || !given.length) return false;
  if (Math.abs(now / 1000 - at) > FRESH_SECONDS) return false;
  let ok = false;
  for (const one of secret.split('|')) {
    const keyBytes = bytesOf(one.trim().replace(/^v1,/, '').replace(/^whsec_/, ''));
    if (!keyBytes?.length) continue;
    const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${headers.get('webhook-timestamp')}.${raw}`)));
    const want = btoa(String.fromCharCode(...mac));
    for (const got of given) {
      // Compared without leaking where they differ.
      let diff = got.length ^ want.length;
      for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ (got.charCodeAt(i) || 0);
      if (diff === 0) ok = true;
    }
  }
  return ok;
}

// --- The companies -------------------------------------------------------------------------------
// One entry per company, written from that company's own documentation.
// 'example' exists only so the tests can run the whole path.

/** What became of one text: sent, or the company's own short reason (never the number or the code). */
export type Sent = { ok: true } | { ok: false; why: string };

/** A company is handed the number and the code; the words are its own business (Brevo is sent them, SendPK already has them). */
export type Provider = (to: string, code: string, env: Env, f: Fetch) => Promise<Sent>;

/** Where Brevo takes a text (developers.brevo.com, "Send SMS message asynchronously to a mobile number"). */
export const BREVO_SEND = 'https://api.brevo.com/v3/transactionalSMS/send';

/** Supabase waits five seconds for this whole file; the company gets four of them. */
const COMPANY_MS = 4000;

/** The name a text comes from: letters and digits, 11 at most (Brevo's rule, and the networks'). */
export function senderOf(env: Env): string {
  const s = (env.SMS_SENDER ?? '').trim();
  return /^[A-Za-z0-9]{1,11}$/.test(s) ? s : 'Pechkas';
}

/**
 * A company's reason, safe to write down: its own short code ("not_enough_credits"), and only
 * when it is plain words. Anything with a digit in it (it could be the number or the code) or
 * with the key in it is not written at all; the answer's number still is.
 */
function reason(v: unknown, status: number, key?: string): string {
  const plain = typeof v === 'string' && /^[A-Za-z][A-Za-z_ -]{0,59}$/.test(v.trim()) && !(key && v.includes(key));
  return `${plain ? (v as string).trim() : 'no reason given'} (answer ${status})`;
}

/** Where SendPK takes a text (sendpk.com/api.php, "Fixed / OTP SMS"). */
export const SENDPK_SEND = 'https://sendpk.com/api/sms.php';
/** SendPK's shared short code for sign-in codes, the sender when SMS_SENDER is not set. */
export const SENDPK_SHORT_CODE = '8584';
/**
 * The words SendPK must have approved as the template (its dashboard: SMS Templates →
 * Fixed-SMS-Templates). The same sentence as messageFor(), with SendPK's own mark where the
 * code goes. SendPK keeps the words; this file sends only the code.
 */
export const SENDPK_TEMPLATE = 'Your Pechkas code is #otp#. Do not share it with anyone, including Pechkas.';

/** SendPK answers "OK ID:…" or a number; these are its own meanings for the numbers (its "Status Codes"). */
const SENDPK_SAYS: Record<string, string> = {
  '1': 'the key is wrong or expired, or the account is disabled',
  '2': 'the key is empty',
  '4': 'the sender is empty',
  '5': 'the number is empty',
  '6': 'the message is empty',
  '7': 'SendPK does not accept the number',
  '8': 'not enough credit',
  '9': 'the text was rejected',
  '12': 'the request was rejected',
};

/** What SendPK's answer means, safe to write down: its number, our words for it, and its own words only when they are plain. */
export function sendpkAnswer(body: string, key?: string): Sent {
  const said = body.trim();
  if (/^OK\b/i.test(said)) return { ok: true };
  const m = /^(\d{1,3})\b[\s:.,-]*(.*)$/s.exec(said);
  if (!m) return { ok: false, why: 'an answer that was not understood' };
  const more = m[2].trim();
  const plain = /^[A-Za-z][A-Za-z _.,'()-]{0,79}$/.test(more) && !(key && more.includes(key));
  return { ok: false, why: `${SENDPK_SAYS[m[1]] ?? 'refused'} (SendPK code ${m[1]})${plain ? `: ${more}` : ''}` };
}

const PROVIDERS: Record<string, Provider> = {
  /**
   * Brevo (A172, the owner, 4 December 2026): one request per text, the key in
   * the `api-key` header. Brevo is told the number, the words and the sender's
   * name, and nothing else about the person. "transactional" and no stop word,
   * so it is sent at any hour.
   */
  async brevo(to, code, env, f) {
    if (!env.SMS_API_KEY) return { ok: false, why: 'SMS_API_KEY is not set' };
    const text = messageFor(code);
    const r = await f(BREVO_SEND, {
      method: 'POST',
      headers: { 'api-key': env.SMS_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: senderOf(env), recipient: to, content: text, type: 'transactional', tag: 'sign-in-code' }),
      signal: AbortSignal.timeout(COMPANY_MS),
    });
    if (r.status >= 200 && r.status < 300) return { ok: true };
    const b = (await r.json().catch(() => null)) as { code?: unknown } | null;
    return { ok: false, why: reason(b?.code, r.status, env.SMS_API_KEY) };
  },
  /**
   * SendPK's short-code route for sign-in codes (the owner, 4 December 2026): a
   * Pakistani company, the text comes from its shared short code. The words
   * are a template SendPK approved beforehand (SENDPK_TEMPLATE); each request
   * names the template and sends only the code. One POST, so the key is not
   * in an address SendPK's server writes down. SendPK is told the number and
   * the code, and nothing else about the person.
   */
  async sendpk(to, code, env, f) {
    if (!env.SMS_API_KEY) return { ok: false, why: 'SMS_API_KEY is not set' };
    const template = (env.SMS_TEMPLATE_ID ?? '').trim();
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(template)) return { ok: false, why: 'SMS_TEMPLATE_ID is not set' };
    const sender = /^[A-Za-z0-9]{1,11}$/.test((env.SMS_SENDER ?? '').trim()) ? (env.SMS_SENDER as string).trim() : SENDPK_SHORT_CODE;
    const r = await f(SENDPK_SEND, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ api_key: env.SMS_API_KEY, sender, mobile: to, template_id: template, message: JSON.stringify({ otp: code }) }).toString(),
      signal: AbortSignal.timeout(COMPANY_MS),
    });
    const body = await r.text().catch(() => '');
    if (r.status < 200 || r.status >= 300) return { ok: false, why: `no answer that could be read (answer ${r.status})` };
    return sendpkAnswer(body, env.SMS_API_KEY);
  },
  async example(to, code, env, f) {
    const text = messageFor(code);
    const r = await f('https://sms.example.invalid/send', { method: 'POST', headers: { key: env.SMS_API_KEY ?? '' }, body: JSON.stringify({ to, text }) });
    return r.status === 200 ? { ok: true } : { ok: false, why: reason('refused', r.status, env.SMS_API_KEY) };
  },
};

// --- Supabase's request --------------------------------------------------------------------------

/** Every answer is JSON: Supabase reads nothing else. */
function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

/**
 * A refusal Supabase passes on to the app. It must be answer 200 with an `error` inside: any
 * other answer becomes "Unexpected status code returned from hook". The words are plain, and
 * the app turns them into its own sentence (explainAuthError() in packages/shared).
 */
function refuse(http_code: number, message: string) {
  return reply(200, { error: { http_code, message } });
}

export async function handle(req: Request, env: Env, f: Fetch = fetch, log: (line: string) => void = console.error): Promise<Response> {
  if (req.method !== 'POST') return reply(405, { error: { http_code: 405, message: 'Not here.' } });
  const raw = await req.text();
  if (!(await signed(raw, req.headers, env.SEND_SMS_HOOK_SECRET))) {
    log('sms: a request without Supabase\'s signature was turned away. Is SEND_SMS_HOOK_SECRET the secret shown on the hook?');
    return reply(401, { error: { http_code: 401, message: 'Not signed.' } });
  }
  let event: { user?: { phone?: unknown; new_phone?: unknown }; sms?: { otp?: unknown; phone?: unknown } };
  try {
    event = JSON.parse(raw);
  } catch {
    return refuse(500, 'The SMS could not be sent.');
  }
  const code = typeof event.sms?.otp === 'string' && /^\d{4,10}$/.test(event.sms.otp) ? event.sms.otp : null;
  if (!code) {
    log('sms: Supabase sent no code.');
    return refuse(500, 'The SMS could not be sent.');
  }
  const to = numberFor(event);
  if (!to) return refuse(422, 'That is not a valid phone number for an SMS from Pechkas.');
  const provider = PROVIDERS[env.SMS_PROVIDER ?? ''];
  if (!provider) {
    log('sms: no company is connected. Set the secret SMS_PROVIDER.');
    return refuse(500, 'The SMS could not be sent.');
  }
  let sent: Sent;
  try {
    sent = await provider(to, code, env, f);
  } catch {
    sent = { ok: false, why: 'the company did not answer in time' };
  }
  if (!sent.ok) {
    log(`sms: ${env.SMS_PROVIDER} did not take the text: ${sent.why}`);
    return refuse(500, 'The SMS could not be sent.');
  }
  return reply(200, {});
}

// Supabase runs this file with Deno; the tests import handle() under Node.
const D = (globalThis as { Deno?: { serve(h: (r: Request) => Promise<Response>): void; env: { toObject(): Env } } }).Deno;
if (D) D.serve((req) => handle(req, D.env.toObject()));
