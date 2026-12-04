/**
 * The SMS server function (A172), run under Node with a pretend SMS company:
 * only Supabase's own signed request is read; the code goes to the number it
 * is for, and to a Pakistani mobile only; a refusal reaches the app as words
 * it already knows; and nothing written down ever holds a code, a number or a
 * key.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handle, signed, numberFor, pakistani, messageFor, senderOf, BREVO_SEND } from './index.ts';
import { pakistaniMobile, explainAuthError } from '../../../packages/shared/src/index.ts';

const SECRET_BYTES = 'the-hook-secret-bytes';
const SECRET = `v1,whsec_${btoa(SECRET_BYTES)}`;
const KEY = 'company-key-abc';
const env = { SEND_SMS_HOOK_SECRET: SECRET, SMS_PROVIDER: 'brevo', SMS_API_KEY: KEY };

// Made-up numbers and a made-up code.
const HERS = '923001112222';
const NEW = '923334445555';
const CODE = '481216';

/** Sign a body the way Supabase does (Standard Webhooks). */
async function sign(body: string, opts: { secret?: string; at?: number; id?: string } = {}) {
  const id = opts.id ?? 'msg_1';
  const at = String(opts.at ?? Math.floor(Date.now() / 1000));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(opts.secret ?? SECRET_BYTES), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${at}.${body}`)));
  return { 'webhook-id': id, 'webhook-timestamp': at, 'webhook-signature': `v1,${btoa(String.fromCharCode(...mac))}`, 'content-type': 'application/json' };
}

type Call = { url: string; headers: Headers; body: Record<string, unknown> };
/** The pretend company: remembers every request, answers as told. */
function company(answer: () => Response | Promise<Response> = () => new Response(JSON.stringify({ messageId: 1 }), { status: 201 })) {
  const calls: Call[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), headers: new Headers(init.headers), body: JSON.parse(String(init.body)) });
    return answer();
  }) as unknown as typeof fetch;
  return { f, calls };
}

async function ask(event: unknown, o: { env?: Record<string, string | undefined>; f?: typeof fetch; headers?: Record<string, string> } = {}) {
  const body = JSON.stringify(event);
  const lines: string[] = [];
  const c = company();
  const r = await handle(
    new Request('https://x.invalid/functions/v1/sms', { method: 'POST', body, headers: o.headers ?? (await sign(body)) }),
    o.env ?? env,
    o.f ?? c.f,
    (l) => lines.push(l),
  );
  return { r, body: await r.json(), lines, calls: c.calls };
}

const signIn = { user: { id: 'u1', phone: HERS }, sms: { otp: CODE, phone: HERS } };

test('a sign-in code goes to her number through Brevo, and Supabase is told it went', async () => {
  const c = company();
  const { r, body, lines } = await ask(signIn, { f: c.f });
  assert.equal(r.status, 200);
  assert.deepEqual(body, {});
  assert.match(r.headers.get('content-type') ?? '', /application\/json/);
  assert.equal(c.calls.length, 1);
  assert.equal(c.calls[0].url, BREVO_SEND);
  assert.equal(c.calls[0].headers.get('api-key'), KEY);
  assert.deepEqual(c.calls[0].body, { sender: 'Pechkas', recipient: HERS, content: messageFor(CODE), type: 'transactional', tag: 'sign-in-code' });
  assert.deepEqual(lines, [], 'nothing is written down when a text goes');
});

test('Brevo is told the number, the words and the sender: nothing else about her', async () => {
  const c = company();
  await ask({ user: { id: 'u1', phone: HERS, email: 'someone@example.invalid', user_metadata: { first_name: 'Sara' } }, sms: { otp: CODE, phone: HERS } }, { f: c.f });
  const sent = JSON.stringify(c.calls[0].body);
  assert.doesNotMatch(sent, /u1|example\.invalid|Sara/);
});

test('a request that is not signed by Supabase is turned away, and no text is sent', async () => {
  const body = JSON.stringify(signIn);
  for (const headers of [
    { 'content-type': 'application/json' },
    await sign(body, { secret: 'somebody-elses-secret' }),
    await sign(body + ' ', {}),
    await sign(body, { at: Math.floor(Date.now() / 1000) - 3600 }),
  ]) {
    const c = company();
    const lines: string[] = [];
    const r = await handle(new Request('https://x.invalid/functions/v1/sms', { method: 'POST', body, headers }), env, c.f, (l) => lines.push(l));
    assert.equal(r.status, 401);
    assert.equal(c.calls.length, 0);
    assert.equal(lines.length, 1);
  }
});

test('with no hook secret set, nothing is read at all', async () => {
  const body = JSON.stringify(signIn);
  const c = company();
  const r = await handle(new Request('https://x.invalid/functions/v1/sms', { method: 'POST', body, headers: await sign(body) }), { ...env, SEND_SMS_HOOK_SECRET: undefined }, c.f, () => {});
  assert.equal(r.status, 401);
  assert.equal(c.calls.length, 0);
});

test('the signature: Supabase may send several, and the secret may be several joined with |', async () => {
  const body = '{"a":1}';
  const h = await sign(body);
  assert.equal(await signed(body, new Headers(h), SECRET), true);
  assert.equal(await signed(body, new Headers({ ...h, 'webhook-signature': `v1,AAAA, ${h['webhook-signature']}` }), SECRET), true);
  assert.equal(await signed(body, new Headers(h), `v1,whsec_${btoa('an-old-secret')}|${SECRET}`), true);
  assert.equal(await signed(body, new Headers(h), `v1,whsec_${btoa('an-old-secret')}`), false);
  assert.equal(await signed(body, new Headers(h), 'not base64 at all !!'), false);
  assert.equal(await signed('{"a":2}', new Headers(h), SECRET), false);
});

test('a number being changed: the code goes to the NEW number, never the one the account has', async () => {
  const c = company();
  await ask({ user: { id: 'u1', phone: HERS, new_phone: NEW }, sms: { otp: CODE, phone: NEW } }, { f: c.f });
  assert.equal(c.calls[0].body.recipient, NEW);
  // An email account checking its number has no number yet.
  const d = company();
  await ask({ user: { id: 'u2', phone: '', new_phone: NEW }, sms: { otp: CODE, phone: NEW } }, { f: d.f });
  assert.equal(d.calls[0].body.recipient, NEW);
});

test('a sign-in with an old, unfinished change on the account still goes to her own number', async () => {
  const c = company();
  await ask({ user: { id: 'u1', phone: HERS, new_phone: NEW }, sms: { otp: CODE, phone: HERS } }, { f: c.f });
  assert.equal(c.calls[0].body.recipient, HERS);
});

test('a Supabase that does not say which number: sent only when there is no doubt', () => {
  assert.equal(numberFor({ user: { phone: HERS }, sms: {} }), HERS);
  assert.equal(numberFor({ user: { phone: '', new_phone: NEW }, sms: {} }), NEW);
  assert.equal(numberFor({ user: { phone: `+${HERS}`, new_phone: HERS }, sms: {} }), HERS);
  // Both, and different: it could be a sign-in or a change, so nothing is sent.
  assert.equal(numberFor({ user: { phone: HERS, new_phone: NEW }, sms: {} }), null);
  assert.equal(numberFor({ sms: {} }), null);
});

test('in doubt about the number, no text is sent and the app is told', async () => {
  const c = company();
  const { body } = await ask({ user: { id: 'u1', phone: HERS, new_phone: NEW }, sms: { otp: CODE } }, { f: c.f });
  assert.equal(c.calls.length, 0);
  assert.equal(body.error.http_code, 422);
});

test('only a Pakistani mobile is ever texted', async () => {
  for (const phone of ['14155550123', '+447700900123', '92511234567', '9230011122', '', '923001112222x']) {
    const c = company();
    const { r, body } = await ask({ user: { id: 'u1', phone }, sms: { otp: CODE, phone } }, { f: c.f });
    assert.equal(c.calls.length, 0, phone);
    assert.equal(r.status, 200);
    assert.equal(body.error.http_code, 422);
    assert.equal(explainAuthError(body.error.message, 422), 'That number was not accepted. Check it and try again.');
  }
});

test('what counts as a Pakistani mobile is what the app counts', () => {
  for (const n of ['+923001112222', '923001112222', '+92 300 111 2222', '92-333-4445555', '+92511234567', '+14155550123', '03001112222', '3001112222', '923001112222x', '']) {
    const here = pakistani(n);
    const app = pakistaniMobile(n);
    // The app also takes a number typed without the country; Supabase always sends it with one.
    if (/^\+?92/.test(n.replace(/[\s-]/g, ''))) assert.equal(here ? `+${here}` : null, app, n);
    else assert.equal(here, null, n);
  }
  assert.equal(pakistani(undefined), null);
  assert.equal(pakistani(923001112222), null);
});

test('the company refusing: the app hears its own plain sentence, the record hears the reason', async () => {
  // Brevo's own words may repeat the number: they are never passed on or written down.
  const c = company(() => new Response(JSON.stringify({ code: 'not_enough_credits', message: `Not enough credits to text ${HERS}` }), { status: 400 }));
  const { r, body, lines } = await ask(signIn, { f: c.f });
  assert.equal(r.status, 200, 'Supabase reads a refusal only from answer 200');
  assert.equal(body.error.message, 'The SMS could not be sent.');
  assert.equal(explainAuthError(body.error.message, body.error.http_code), 'A code could not be sent to this number right now.');
  assert.equal(lines.length, 1);
  assert.match(lines[0], /brevo did not take the text: not_enough_credits \(answer 400\)/);
});

test('the company not answering is a refusal too, not a crash', async () => {
  const f = (async () => {
    throw new Error(`timed out sending ${CODE} to ${HERS}`);
  }) as unknown as typeof fetch;
  const { r, body, lines } = await ask(signIn, { f });
  assert.equal(r.status, 200);
  assert.equal(body.error.message, 'The SMS could not be sent.');
  assert.match(lines[0], /did not answer in time/);
});

test('no company connected, or no key: nothing is sent and the record says which secret is missing', async () => {
  const none = await ask(signIn, { env: { ...env, SMS_PROVIDER: undefined } });
  assert.equal(none.calls.length, 0);
  assert.match(none.lines[0], /SMS_PROVIDER/);
  assert.ok(none.body.error.message);
  const twilio = await ask(signIn, { env: { ...env, SMS_PROVIDER: 'toString' } });
  assert.equal(twilio.calls.length, 0);
  const nokey = await ask(signIn, { env: { ...env, SMS_API_KEY: undefined } });
  assert.equal(nokey.calls.length, 0);
  assert.match(nokey.lines[0], /SMS_API_KEY is not set/);
});

test('no code from Supabase, or something that is not a code: nothing is sent', async () => {
  for (const otp of [undefined, '', 'abcdef', '12', '123456; DROP']) {
    const c = company();
    const { body } = await ask({ user: { phone: HERS }, sms: { otp, phone: HERS } }, { f: c.f });
    assert.equal(c.calls.length, 0);
    assert.ok(body.error.message);
  }
});

test('nothing written down ever holds a code, a number or a key', async () => {
  const all: string[] = [];
  const answers = [
    () => new Response(JSON.stringify({ code: `bad ${HERS} ${CODE} ${KEY}`, message: 'x' }), { status: 400 }),
    () => new Response('not json', { status: 500 }),
    () => new Response(JSON.stringify({ code: 12345678 }), { status: 402 }),
    () => new Response(JSON.stringify({ code: `key ${KEY} refused` }), { status: 401 }),
    () => new Response(JSON.stringify({ code: 'api-key not found' }), { status: 401 }),
  ];
  for (const a of answers) all.push(...(await ask(signIn, { f: company(a).f })).lines);
  all.push(...(await ask(signIn, { env: { ...env, SMS_PROVIDER: 'nobody' } })).lines);
  all.push(...(await ask({ user: { phone: HERS }, sms: { phone: HERS } })).lines);
  assert.ok(all.length >= 7);
  assert.ok(all.some((l) => l.includes('api-key not found (answer 401)')), 'a plain reason is kept');
  for (const l of all) {
    assert.doesNotMatch(l, /\d{4,}/, l);
    assert.ok(!l.includes(KEY), l);
  }
  // And the file writes through the one door the tests watch.
  const src = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
  assert.equal(src.match(/console\./g)?.length, 1, 'console is named once: as the default of handle()');
  // A written line may name the company and its short reason, and nothing else that changes.
  const put = src.split('\n').filter((l) => /\blog\(/.test(l)).flatMap((l) => [...l.matchAll(/\$\{([^}]+)\}/g)].map((m) => m[1]));
  for (const p of put) assert.ok(['env.SMS_PROVIDER', 'sent.why'].includes(p), p);
});

test('the text is one SMS, says the code, and warns never to share it', () => {
  const m = messageFor(CODE);
  assert.ok(m.includes(CODE));
  assert.ok(m.length <= 160);
  assert.match(m, /^[A-Za-z0-9 .,]+$/, 'plain letters only: no character that would make it two texts');
  assert.match(m, /Do not share/);
  assert.doesNotMatch(m, /stop/i, 'a stop word would make Brevo treat it as marketing, held at night');
});

test('the sender name: the secret when it is a name the networks take, Pechkas otherwise', () => {
  assert.equal(senderOf({}), 'Pechkas');
  assert.equal(senderOf({ SMS_SENDER: 'PechkasApp' }), 'PechkasApp');
  assert.equal(senderOf({ SMS_SENDER: 'Pechkas Home Repairs' }), 'Pechkas');
  assert.equal(senderOf({ SMS_SENDER: 'x'.repeat(12) }), 'Pechkas');
});

test('anything but a POST is turned away', async () => {
  const r = await handle(new Request('https://x.invalid/functions/v1/sms'), env, company().f, () => {});
  assert.equal(r.status, 405);
});
