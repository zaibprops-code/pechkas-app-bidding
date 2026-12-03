/**
 * The identity server function, run under Node with a pretend database and a
 * pretend company: the database is asked first, as the technician; the
 * company's answer counts only with a good signature; only a result and a
 * reference ever reach the database; and nothing is logged.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, signedBy, canonical, BACK, DIDIT_SESSIONS } from './index.ts';

const CHECK = '11111111-2222-3333-4444-555555555555';
const env = {
  SUPABASE_URL: 'https://db.example.invalid',
  SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'server-key',
  IDENTITY_PROVIDER: 'example',
  IDENTITY_WEBHOOK_SECRET: 'shh',
};

type Call = { name: string; args: Record<string, unknown>; auth: string | null; apikey: string | null };
function pretendDb(answers: Record<string, unknown>) {
  const calls: Call[] = [];
  const f = (async (url: string, init: RequestInit) => {
    const name = String(url).split('/rpc/')[1];
    const h = new Headers(init.headers);
    calls.push({ name, args: JSON.parse(String(init.body)), auth: h.get('authorization'), apikey: h.get('apikey') });
    return new Response(JSON.stringify(answers[name] ?? null), { status: 200 });
  }) as unknown as typeof fetch;
  return { f, calls };
}

async function sign(body: string, secret = 'shh') {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)));
  return Array.from(mac, (x) => x.toString(16).padStart(2, '0')).join('');
}

const start = (auth?: string) =>
  new Request('https://x.invalid/functions/v1/identity/start', { method: 'POST', headers: auth ? { authorization: auth } : {} });
const result = (body: string, sig?: string) =>
  new Request('https://x.invalid/functions/v1/identity/result', { method: 'POST', body, headers: sig ? { 'x-example-signature': sig } : {} });

test('start: nobody signed in is turned away before anything is asked', async () => {
  const db = pretendDb({});
  const r = await handle(start(), env, db.f);
  assert.equal(r.status, 401);
  assert.equal(db.calls.length, 0);
});

test('start: the database decides first, as him, with his own token', async () => {
  const db = pretendDb({ identity_start: { ok: false, why: 'Identity checks are not available yet.' } });
  const r = await handle(start('Bearer his-token'), env, db.f);
  const body = await r.json();
  assert.equal(body.ok, false);
  assert.equal(body.why, 'Identity checks are not available yet.');
  assert.deepEqual(db.calls.map((c) => [c.name, c.auth, c.apikey]), [['identity_start', 'Bearer his-token', 'anon-key']]);
});

test('start: a refusal for too many tries is passed on with its box', async () => {
  const db = pretendDb({ identity_start: { ok: false, why: 'Try again tomorrow.', field: 'tries' } });
  const body = await (await handle(start('Bearer t'), env, db.f)).json();
  assert.equal(body.field, 'tries');
});

test('start: then the company makes a session, the server remembers it, and the app gets the page', async () => {
  const db = pretendDb({ identity_start: { ok: true, check_id: CHECK }, identity_session: { ok: true } });
  const body = await (await handle(start('Bearer t'), env, db.f)).json();
  assert.equal(body.ok, true);
  assert.match(body.url, /^https:\/\/id\.example\.invalid\//);
  const saved = db.calls.find((c) => c.name === 'identity_session')!;
  assert.equal(saved.auth, 'Bearer server-key');
  assert.equal(saved.args.p_check, CHECK);
  assert.equal(BACK, 'pechkas://identity-done');
});

test('start: with no company chosen, it says so and opens nothing', async () => {
  const db = pretendDb({ identity_start: { ok: true, check_id: CHECK } });
  const body = await (await handle(start('Bearer t'), { ...env, IDENTITY_PROVIDER: 'none' }, db.f)).json();
  assert.equal(body.ok, false);
  assert.equal(body.field, 'service');
  assert.equal(db.calls.filter((c) => c.name === 'identity_session').length, 0);
});

test('result: a wrong or missing signature changes nothing', async () => {
  const raw = JSON.stringify({ ref: CHECK, result: 'approved', id: 'EX-1' });
  for (const sig of [undefined, 'deadbeef', await sign(raw, 'not-the-secret')]) {
    const db = pretendDb({});
    const r = await handle(result(raw, sig), env, db.f);
    assert.equal(r.status, 401);
    assert.equal(db.calls.length, 0);
  }
});

test('result: a signed answer sends only the result and the reference, as the server', async () => {
  const raw = JSON.stringify({ ref: CHECK, result: 'approved', id: 'EX-1', name: 'Imran', document_number: 'not ours to keep' });
  const db = pretendDb({ identity_result: { ok: true } });
  const r = await handle(result(raw, await sign(raw)), env, db.f);
  assert.equal(r.status, 200);
  assert.deepEqual(db.calls.map((c) => c.name), ['identity_result']);
  const c = db.calls[0];
  assert.deepEqual(c.args, { p_check: CHECK, p_status: 'verified', p_reference: 'EX-1' });
  assert.equal(c.auth, 'Bearer server-key');
  assert.doesNotMatch(JSON.stringify(c.args), /Imran|not ours/);
});

test('result: declined is failed; still working is nothing yet', async () => {
  const no = JSON.stringify({ ref: CHECK, result: 'declined', id: 'EX-2' });
  const db = pretendDb({ identity_result: { ok: true } });
  await handle(result(no, await sign(no)), env, db.f);
  assert.equal(db.calls[0].args.p_status, 'failed');
  const wait = JSON.stringify({ ref: CHECK, result: 'in_review', id: 'EX-3' });
  const db2 = pretendDb({});
  assert.equal((await handle(result(wait, await sign(wait)), env, db2.f)).status, 200);
  assert.equal(db2.calls.length, 0);
});

test('result: an answer naming only the session is found through the database', async () => {
  const raw = JSON.stringify({ session: 'ex-11111111', result: 'approved', id: 'EX-4' });
  const db = pretendDb({ identity_check_of: CHECK, identity_result: { ok: true } });
  await handle(result(raw, await sign(raw)), env, db.f);
  assert.deepEqual(db.calls.map((c) => c.name), ['identity_check_of', 'identity_result']);
  assert.equal(db.calls[1].args.p_check, CHECK);
});

test('signedBy accepts the company hex, with or without sha256=', async () => {
  const s = await sign('x');
  assert.equal(await signedBy('x', s, 'shh'), true);
  assert.equal(await signedBy('x', `sha256=${s}`, 'shh'), true);
  assert.equal(await signedBy('x', s, undefined), false);
});

// --- Didit (A170) ---------------------------------------------------------------------------------

const didit = { ...env, IDENTITY_PROVIDER: 'didit', IDENTITY_API_KEY: 'didit-key', IDENTITY_WORKFLOW_ID: 'wf-1' };
const SESSION = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const now = () => String(Math.floor(Date.now() / 1000));

/** A pretend database and a pretend Didit: what Didit was sent is kept. */
function pretendDidit(answers: Record<string, unknown>, session: { status: number; body: unknown } = { status: 201, body: { session_id: SESSION, url: 'https://verify.didit.me/session/3FaJ9wLqX2Mz', status: 'Not Started' } }) {
  const db = pretendDb(answers);
  const sent: { headers: Headers; body: Record<string, unknown> }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    if (String(url) !== DIDIT_SESSIONS) return db.f(url, init);
    sent.push({ headers: new Headers(init.headers), body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify(session.body), { status: session.status });
  }) as unknown as typeof fetch;
  return { f, calls: db.calls, sent };
}

/** An answer as Didit sends it: the time, and the signature over the whole answer in Didit's own order. */
async function fromDidit(body: Record<string, unknown>, o: { secret?: string; at?: string; test?: boolean; raw?: boolean; previous?: boolean } = {}) {
  const raw = JSON.stringify(body);
  const headers: Record<string, string> = { 'x-timestamp': o.at ?? now() };
  const name = (o.raw ? 'x-signature' : 'x-signature-v2') + (o.previous ? '-previous' : '');
  headers[name] = await sign(o.raw ? raw : canonical(body), o.secret ?? 'shh');
  if (o.test) headers['x-didit-test-webhook'] = 'true';
  return new Request('https://x.invalid/functions/v1/identity/result', { method: 'POST', body: raw, headers });
}
const approved = (more: Record<string, unknown> = {}) => ({
  webhook_type: 'status.updated',
  timestamp: 1774970000,
  environment: 'live',
  session_id: SESSION,
  status: 'Approved',
  vendor_data: CHECK,
  // What Didit read from his card comes too. None of it may go further.
  decision: { id_verifications: [{ status: 'Approved', document_type: 'Identity Card', full_name: 'Imran Example', document_number: 'not ours to keep', score: 96.0 }] },
  ...more,
});

test('didit start: Didit is sent our number for the check and nothing about him', async () => {
  const d = pretendDidit({ identity_start: { ok: true, check_id: CHECK }, identity_session: { ok: true } });
  const body = await (await handle(start('Bearer t'), didit, d.f)).json();
  assert.deepEqual(body, { ok: true, url: 'https://verify.didit.me/session/3FaJ9wLqX2Mz' });
  assert.equal(d.sent.length, 1);
  assert.equal(d.sent[0].headers.get('x-api-key'), 'didit-key');
  assert.deepEqual(d.sent[0].body, { workflow_id: 'wf-1', callback: 'pechkas://identity-done', vendor_data: CHECK, expected_details: { expected_document_types: ['ID'] } });
  const saved = d.calls.find((c) => c.name === 'identity_session')!;
  assert.deepEqual(saved.args, { p_check: CHECK, p_session: SESSION });
});

test('didit start: a refusal, or no key or workflow, opens nothing', async () => {
  for (const [e, s] of [
    [didit, { status: 401, body: { detail: 'no' } }],
    [didit, { status: 400, body: { detail: 'no credits' } }],
    [didit, { status: 201, body: { session_id: SESSION, url: 'javascript:alert(1)' } }],
    [{ ...didit, IDENTITY_WORKFLOW_ID: undefined }, undefined],
    [{ ...didit, IDENTITY_API_KEY: undefined }, undefined],
  ] as const) {
    const d = pretendDidit({ identity_start: { ok: true, check_id: CHECK } }, s as never);
    const body = await (await handle(start('Bearer t'), e, d.f)).json();
    assert.equal(body.ok, false);
    assert.equal(body.field, 'service');
    assert.equal(d.calls.filter((c) => c.name === 'identity_session').length, 0);
  }
});

test('didit result: Approved sends verified and Didit\'s session as the reference, nothing it read', async () => {
  const d = pretendDidit({ identity_result: { ok: true } });
  const r = await handle(await fromDidit(approved()), didit, d.f);
  assert.equal(r.status, 200);
  assert.deepEqual(d.calls.map((c) => [c.name, c.args, c.auth]), [['identity_result', { p_check: CHECK, p_status: 'verified', p_reference: SESSION }, 'Bearer server-key']]);
  assert.doesNotMatch(JSON.stringify(d.calls), /Imran|not ours/);
});

test('didit result: the exact bytes signed, and the old secret for a day after it is changed, also count', async () => {
  for (const o of [{ raw: true }, { previous: true }, { raw: true, previous: true }]) {
    const d = pretendDidit({ identity_result: { ok: true } });
    assert.equal((await handle(await fromDidit(approved(), o), didit, d.f)).status, 200);
    assert.equal(d.calls.length, 1);
  }
});

test('didit result: Declined is failed', async () => {
  const d = pretendDidit({ identity_result: { ok: true } });
  await handle(await fromDidit(approved({ status: 'Declined' })), didit, d.f);
  assert.equal(d.calls[0].args.p_status, 'failed');
});

test('didit result: a wrong secret, no time, or an old answer sent again changes nothing', async () => {
  const old = String(Math.floor(Date.now() / 1000) - 301);
  for (const o of [{ secret: 'not-the-secret' }, { at: '' }, { at: 'soon' }, { at: old }]) {
    const d = pretendDidit({ identity_result: { ok: true } });
    assert.equal((await handle(await fromDidit(approved(), o), didit, d.f)).status, 401);
    assert.equal(d.calls.length, 0);
  }
  // An answer changed on the way: the signature is over the whole of it.
  const d = pretendDidit({ identity_result: { ok: true } });
  const real = await fromDidit(approved({ status: 'Declined' }));
  const forged = new Request(real.url, { method: 'POST', headers: real.headers, body: JSON.stringify(approved()) });
  assert.equal((await handle(forged, didit, d.f)).status, 401);
  assert.equal(d.calls.length, 0);
});

test('didit result: every status that decides nothing is accepted and changes nothing', async () => {
  for (const status of ['Not Started', 'In Progress', 'In Review', 'Resubmitted', 'Awaiting User', 'Abandoned', 'Expired', 'Kyc Expired']) {
    const d = pretendDidit({ identity_result: { ok: true } });
    assert.equal((await handle(await fromDidit(approved({ status })), didit, d.f)).status, 200);
    assert.equal(d.calls.length, 0, status);
  }
  // Another kind of event, and the console's "Try Webhook" with its made-up people.
  for (const req of [await fromDidit(approved({ webhook_type: 'data.updated' })), await fromDidit(approved(), { test: true })]) {
    const d = pretendDidit({ identity_result: { ok: true } });
    assert.equal((await handle(req, didit, d.f)).status, 200);
    assert.equal(d.calls.length, 0);
  }
});

test('didit result: test mode approves anybody, so it counts only while IDENTITY_SANDBOX says yes', async () => {
  const d = pretendDidit({ identity_result: { ok: true } });
  assert.equal((await handle(await fromDidit(approved({ environment: 'sandbox' })), didit, d.f)).status, 200);
  assert.equal(d.calls.length, 0);
  const t = pretendDidit({ identity_result: { ok: true } });
  await handle(await fromDidit(approved({ environment: 'sandbox' })), { ...didit, IDENTITY_SANDBOX: 'yes' }, t.f);
  assert.deepEqual(t.calls[0].args, { p_check: CHECK, p_status: 'verified', p_reference: `test-${SESSION}` });
});

test('canonical writes keys in order at every depth, as Didit signs them', () => {
  assert.equal(canonical({ b: 1, a: { d: [{ z: 1, y: 'José' }], c: 95.0 } }), '{"a":{"c":95,"d":[{"y":"José","z":1}]},"b":1}');
});

test('the function never logs', async () => {
  const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('./index.ts', import.meta.url), 'utf8'));
  assert.doesNotMatch(src, /console\./);
});
