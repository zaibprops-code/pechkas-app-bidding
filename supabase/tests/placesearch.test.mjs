/**
 * The address search finds places by name (A166, migration 075_place_search).
 *
 * What must hold: only somebody signed in can ask; Google is sent the typed
 * words and a one-search token and NOTHING about who is asking; the key goes
 * in the request's header and comes back to nobody; words shaped like a CNIC
 * or a phone number are never sent; nothing typed is kept; the month's count
 * can never pass its limit, so Google's free amount is never passed; one
 * account cannot use it all; and whenever Google cannot be asked (no key, no
 * extension, switched off, a refusal, no network) the answer is "on": false,
 * never an error, so the phone's own search stands in. Only staff read how it
 * stands; an account's count goes with the account; and the file runs twice.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, denied, heading, migrate, ok, report, setup } from './harness.mjs';

/** Shaped like a CNIC, and written in pieces: a number of that shape never enters this repository. */
const FAKE_CNIC = ['35202', '1234567', '1'].join('-');
/** A pretend key: never a real one. */
const KEY = 'test-places-key-not-real';

await migrate();

const P = 'e5';
const AYESHA = `${P}111111-1111-4111-8111-111111111111`;
const SARA = `${P}222222-2222-4222-8222-222222222222`;
const OWNER = `${P}999999-9999-4999-8999-999999999999`;

for (const [id, phone, email, name] of [
  [AYESHA, '923007511111', null, 'Ayesha'],
  [SARA, '923007512222', null, 'Sara'],
  [OWNER, null, 'owner@example.com', null],
]) {
  await setup(`INSERT INTO auth.users (id, phone, email) VALUES ($1, $2, $3)`, [id, phone, email]);
  if (name) await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'customer', $2)`, [id, name]);
}
await setup(`SELECT public.make_owner('owner@example.com', 'Zohaib')`);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return { ...r, value: r.rows[0] ? Object.values(r.rows[0])[0] : undefined };
}
const rows = async (sql, params = []) => (await setup(sql, params)).rows;
const TOKEN = '0f8fad5b-d9cb-469f-a165-70867728950e';
const suggest = (who, words, token = TOKEN) => call(who, `SELECT public.place_suggest($1, $2)`, [words, token]);
const point = (who, place, token = TOKEN) => call(who, `SELECT public.place_point($1, $2)`, [place, token]);
const sent = () => rows(`SELECT method, uri, headers, content FROM extensions.http_sent ORDER BY id`);
const clear = () => setup(`DELETE FROM extensions.http_sent`);
const month = async (kind) => (await rows(`SELECT n FROM public.place_search_months WHERE kind = $1`, [kind]))[0]?.n ?? 0;
const status = async () => (await rows(`SELECT public.place_search_status() AS s`))[0].s;

// What Google would answer.
const RIWAQ = 'ChIJriwaq00000000000000000001';
const SUGGESTIONS = JSON.stringify({
  suggestions: [
    { placePrediction: { place: `places/${RIWAQ}`, placeId: RIWAQ, text: { text: 'Riwaq, Street 1, F-6, Islamabad, Pakistan' },
        structuredFormat: { mainText: { text: 'Riwaq' }, secondaryText: { text: 'Street 1, F-6, Islamabad, Pakistan' } } } },
    { placePrediction: { placeId: 'ChIJriwaq00000000000000000002', text: { text: 'Riwaq Hall, G-9, Islamabad, Pakistan' } } },
    { queryPrediction: { text: { text: 'riwaq restaurants' } } },
    { placePrediction: { placeId: 'bad id!', text: { text: 'Not a real id' } } },
  ],
});
await setup(`INSERT INTO extensions.http_answers (uri_like, status, content) VALUES ('%places:autocomplete', 200, $1)`, [SUGGESTIONS]);
await setup(`INSERT INTO extensions.http_answers (uri_like, status, content) VALUES ('%/v1/places/%', 200, $1)`,
  [JSON.stringify({ location: { latitude: 33.7294, longitude: 73.0931 } })]);

// =============================================================================
heading('Before there is a key');

{
  ok('the file leaves the switch on', (await rows(`SELECT value FROM public.settings WHERE key = 'place_search'`))[0].value == 1);
  const r = await suggest(AYESHA, 'riwaq');
  ok('asking is not an error', r.error === null && r.value?.ok === true, r.error ?? JSON.stringify(r.value));
  ok('it says the name search is off, so the phone looks the words up itself', r.value?.on === false && r.value?.places === undefined, JSON.stringify(r.value));
  ok('nothing was sent to anybody', (await sent()).length === 0);
  ok('and nothing was counted', (await month('suggest')) === 0 && (await rows(`SELECT 1 FROM public.place_search_counts`)).length === 0);
  const s = await status();
  ok('the status says there is no key', s.key === false && s.ready === false && s.http === true && s.on === true, JSON.stringify(s));
  const t = (await rows(`SELECT public.place_search_try() AS t`))[0].t;
  ok('and trying it says so in plain words', t.ok === false && /no Google key/.test(t.said) && /google_places_key/.test(t.said), JSON.stringify(t));
}

// =============================================================================
heading('The key');

await setup(`INSERT INTO vault.decrypted_secrets (name, decrypted_secret) VALUES ('google_routes_key', $1)`, [`${KEY}-routes`]);
ok('with no key of its own it uses the one the minutes use', (await rows(`SELECT public.places_key() AS k`))[0].k === `${KEY}-routes`);
await setup(`INSERT INTO vault.decrypted_secrets (name, decrypted_secret) VALUES ('google_places_key', $1)`, [KEY]);
ok('its own key comes first', (await rows(`SELECT public.places_key() AS k`))[0].k === KEY);
denied('nobody signed in can read the key', await as('authenticated', AYESHA, `SELECT public.places_key()`));
denied('nor a stranger', await as('anon', null, `SELECT public.places_key()`));

// =============================================================================
heading('Suggestions as she types');

{
  denied('a stranger cannot ask', await as('anon', null, `SELECT public.place_suggest('riwaq', $1)`, [TOKEN]));
  const r = await suggest(AYESHA, '  riwaq   ');
  ok('she gets places', r.value?.ok === true && r.value?.on === true && Array.isArray(r.value?.places), r.error ?? JSON.stringify(r.value));
  const p = r.value?.places ?? [];
  ok('each with its id, its name and where it is, without "Pakistan"', p[0]?.id === RIWAQ && p[0]?.name === 'Riwaq' && p[0]?.where === 'Street 1, F-6, Islamabad', JSON.stringify(p[0]));
  ok('a place with no short name uses its whole line', p[1]?.name === 'Riwaq Hall, G-9, Islamabad, Pakistan' && p[1]?.where === '', JSON.stringify(p[1]));
  ok('a search suggestion and an id of the wrong shape are left out', p.length === 2, JSON.stringify(p));
  ok('the key is not in the answer', !JSON.stringify(r.value).includes(KEY));

  const s = await sent();
  ok('one request went to Google', s.length === 1 && s[0].method === 'POST' && s[0].uri === 'https://places.googleapis.com/v1/places:autocomplete', JSON.stringify(s.map((x) => x.uri)));
  ok('the key is in the header', s[0].headers['X-Goog-Api-Key'] === KEY);
  ok('and nowhere else in the request', !s[0].uri.includes(KEY) && !s[0].content.includes(KEY));
  const body = JSON.parse(s[0].content);
  ok('Google is sent the words, tidied', body.input === 'riwaq', s[0].content);
  ok('the one-search token', body.sessionToken === TOKEN);
  ok('Pakistan, in English, in and around Islamabad only', JSON.stringify(body.includedRegionCodes) === '["pk"]' && body.languageCode === 'en'
    && body.locationRestriction?.rectangle?.low?.latitude < 33.5 && body.locationRestriction?.rectangle?.high?.latitude > 33.8, s[0].content);
  ok('and nothing else', JSON.stringify(Object.keys(body).sort()) === JSON.stringify(['includedRegionCodes', 'input', 'languageCode', 'locationRestriction', 'sessionToken']), JSON.stringify(Object.keys(body)));
  const all = JSON.stringify(s);
  ok('never who is asking: no account, no number, no name', !all.includes(AYESHA) && !all.includes('923007511111') && !/ayesha/i.test(all), all);
  ok('it asks only for what the list shows', /placeId/.test(s[0].headers['X-Goog-FieldMask']) && /mainText/.test(s[0].headers['X-Goog-FieldMask']));
  ok('one ask is counted for the month', (await month('suggest')) === 1);
  ok('and one for her today, as a count', JSON.stringify(await rows(`SELECT user_id, n FROM public.place_search_counts`)) === JSON.stringify([{ user_id: AYESHA, n: 1 }]));
}

// =============================================================================
heading('What is never sent');

await clear();
{
  const before = await month('suggest');
  const tries = [
    ['two letters', 'ri'],
    ['more than 80 letters', 'a'.repeat(81)],
    ['something shaped like a CNIC', `my card ${FAKE_CNIC}`],
    ['a phone number', 'call 03001234567'],
  ];
  for (const [what, words] of tries) {
    const r = await suggest(AYESHA, words);
    ok(`${what}: no places, and no error`, r.value?.ok === true && r.value?.on === true && r.value?.places?.length === 0, r.error ?? JSON.stringify(r.value));
  }
  const bad = await suggest(AYESHA, 'riwaq', 'not a token!');
  ok('a token of the wrong shape: no places', bad.value?.on === true && bad.value?.places?.length === 0, JSON.stringify(bad.value));
  ok('none of them went to Google', (await sent()).length === 0, JSON.stringify(await sent()));
  ok('and none was counted', (await month('suggest')) === before);
  const house = await suggest(AYESHA, 'house 12 street 70 e-11');
  ok('a house and a street are fine', house.value?.places?.length === 2 && (await sent()).length === 1, JSON.stringify(house.value));
}

// =============================================================================
heading('Nothing typed is kept');

{
  const tables = await rows(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'place_search%' ORDER BY 1`);
  ok('three tables: counts by month, counts by account, and how it stands', JSON.stringify(tables.map((t) => t.table_name)) === JSON.stringify(['place_search_counts', 'place_search_months', 'place_search_state']));
  const cols = await rows(`SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name LIKE 'place_search%'`);
  ok('none has a column for words, a place or a token', !cols.some((c) => /word|input|query|place_id|token|session|lat|lng/.test(c.column_name)), JSON.stringify(cols.map((c) => c.column_name)));
  const everything = JSON.stringify(await rows(`SELECT (SELECT jsonb_agg(m) FROM public.place_search_months m) AS a, (SELECT jsonb_agg(c) FROM public.place_search_counts c) AS b, (SELECT jsonb_agg(s) FROM public.place_search_state s) AS c`));
  ok('and "riwaq" is nowhere in them', !/riwaq/i.test(everything), everything);
  for (const t of ['place_search_months', 'place_search_counts', 'place_search_state']) {
    denied(`${t} cannot be read by somebody signed in`, await as('authenticated', AYESHA, `SELECT * FROM public.${t}`));
  }
}

// =============================================================================
heading('Where a tapped place is');

await clear();
{
  denied('a stranger cannot ask', await as('anon', null, `SELECT public.place_point($1, $2)`, [RIWAQ, TOKEN]));
  const r = await point(AYESHA, RIWAQ);
  ok('she gets the spot', r.value?.ok === true && r.value?.on === true && r.value?.lat === 33.7294 && r.value?.lng === 73.0931, r.error ?? JSON.stringify(r.value));
  const s = await sent();
  ok('asked with the same token, which ends the search at Google', s.length === 1 && s[0].method === 'GET' && s[0].uri === `https://places.googleapis.com/v1/places/${RIWAQ}?sessionToken=${TOKEN}`, s[0]?.uri);
  ok('for the spot only: the cheapest look-up', s[0].headers['X-Goog-FieldMask'] === 'location');
  ok('the key in the header, not in the address', s[0].headers['X-Goog-Api-Key'] === KEY && !s[0].uri.includes(KEY));
  ok('nothing about her', !JSON.stringify(s).includes(AYESHA));
  ok('one look-up is counted for the month', (await month('detail')) === 1);
  const bad = await point(AYESHA, 'places/../secret');
  ok('an id of the wrong shape is never sent', bad.value?.on === false && (await sent()).length === 1, JSON.stringify(bad.value));

  await setup(`INSERT INTO extensions.http_answers (uri_like, status, content) VALUES ('%/v1/places/%', 200, '{"location":{}}')`);
  const empty = await point(AYESHA, RIWAQ);
  ok('an answer with no spot is "off", not a place at 0, 0', empty.value?.ok === true && empty.value?.on === false && empty.value?.lat === undefined, JSON.stringify(empty.value));
  await setup(`DELETE FROM extensions.http_answers WHERE content = '{"location":{}}'`);
}

// =============================================================================
heading('When Google cannot be asked, the phone\'s own search stands in');

await clear();
{
  // Google refuses: the service is not switched on for the key.
  const REFUSAL = JSON.stringify({ error: { code: 403, message: `Places API (New) has not been used in project 1234 before or it is disabled. key=${KEY}`, status: 'PERMISSION_DENIED' } });
  await setup(`INSERT INTO extensions.http_answers (uri_like, status, content) VALUES ('%places:autocomplete', 403, $1)`, [REFUSAL]);
  const r = await suggest(AYESHA, 'riwaq');
  ok('a refusal is "off", never an error', r.error === null && r.value?.ok === true && r.value?.on === false, r.error ?? JSON.stringify(r.value));
  const s = await status();
  ok('what Google said is written down for the owner', s.trouble?.status === 403 && /has not been used/.test(s.trouble?.said) && s.trouble?.kind === 'suggest', JSON.stringify(s.trouble));
  ok('without the key, even when Google repeats it', !JSON.stringify(s).includes(KEY) && /\[key\]/.test(s.trouble.said), JSON.stringify(s));
  const t = (await rows(`SELECT public.place_search_try() AS t`))[0].t;
  ok('trying it says what Google said', t.ok === false && t.status === 403 && /Google did not accept/.test(t.said) && /has not been used/.test(t.said) && !t.said.includes(KEY), JSON.stringify(t));
  await setup(`DELETE FROM extensions.http_answers WHERE status = 403`);

  // No network.
  await setup(`INSERT INTO extensions.http_fail VALUES (true)`);
  const n = await suggest(AYESHA, 'riwaq');
  ok('no network is "off", never an error', n.error === null && n.value?.ok === true && n.value?.on === false, n.error ?? JSON.stringify(n.value));
  const np = await point(AYESHA, RIWAQ);
  ok('the same for a tapped place', np.error === null && np.value?.on === false, np.error ?? JSON.stringify(np.value));
  ok('and it is written down', (await status()).trouble?.status === 0, JSON.stringify((await status()).trouble));
  await setup(`DELETE FROM extensions.http_fail`);

  // An answer that is not what Google sends.
  await setup(`INSERT INTO extensions.http_answers (uri_like, status, content) VALUES ('%places:autocomplete', 200, 'not json at all')`);
  const j = await suggest(AYESHA, 'riwaq');
  ok('an unreadable answer is no places', j.error === null && j.value?.on === true && j.value?.places?.length === 0, j.error ?? JSON.stringify(j.value));
  await setup(`DELETE FROM extensions.http_answers WHERE content = 'not json at all'`);

  // Working again.
  const again = await suggest(AYESHA, 'riwaq');
  ok('and when Google answers again, so does the search', again.value?.places?.length === 2, JSON.stringify(again.value));
  ok('the trouble is no longer shown', (await status()).trouble === null, JSON.stringify((await status()).trouble));

  // Switched off by Pechkas Support.
  await clear();
  const off = await call(OWNER, `SELECT public.admin_set_setting('place_search', 0)`);
  ok('Pechkas Support can switch it off', off.error === null && off.value?.ok !== false, off.error ?? JSON.stringify(off.value));
  const o = await suggest(AYESHA, 'riwaq');
  ok('switched off: "off", and Google is not asked', o.value?.on === false && (await sent()).length === 0, JSON.stringify(o.value));
  ok('nor for a tapped place', (await point(AYESHA, RIWAQ)).value?.on === false && (await sent()).length === 0);
  await call(OWNER, `SELECT public.admin_set_setting('place_search', 1)`);
  ok('and on again', (await suggest(AYESHA, 'riwaq')).value?.on === true);
}

// =============================================================================
heading('It can never pass the free amount');

{
  ok('the month stops at 9,000 of each, under Google\'s free 10,000',
    JSON.stringify(await rows(`SELECT key, value FROM public.settings WHERE key IN ('place_suggest_month', 'place_detail_month') ORDER BY key`)) === JSON.stringify([{ key: 'place_detail_month', value: 9000 }, { key: 'place_suggest_month', value: 9000 }]));
  const locked = await call(OWNER, `SELECT public.admin_set_setting('place_suggest_month', 100000)`);
  ok('nobody can raise it from the panel: it is locked', locked.error !== null || locked.value?.ok === false, JSON.stringify(locked.value));
  ok('nor the limit for one account', (await call(OWNER, `SELECT public.admin_set_setting('place_search_per_day', 100000)`)).value?.ok === false);

  // Two asks from the limit.
  await setup(`UPDATE public.place_search_months SET n = 8998 WHERE kind = 'suggest'`);
  await clear();
  ok('the last two asks of the month go', (await suggest(SARA, 'centaurus')).value?.on === true && (await suggest(SARA, 'centaurus mall')).value?.on === true);
  const over = await suggest(SARA, 'centaurus mall islamabad');
  ok('the next one is "off", for the month', over.value?.ok === true && over.value?.on === false && over.value?.limit === 'month', JSON.stringify(over.value));
  ok('and was not sent', (await sent()).length === 2);
  ok('the count stops exactly at the limit', (await month('suggest')) === 9000);
  for (let i = 0; i < 5; i += 1) await suggest(SARA, 'centaurus mall');
  ok('however often it is asked', (await month('suggest')) === 9000 && (await sent()).length === 2);
  const t = (await rows(`SELECT public.place_search_try() AS t`))[0].t;
  ok('trying it says the month is used up, and asks nothing', t.ok === false && /limit has been reached/.test(t.said) && (await sent()).length === 2, JSON.stringify(t));
  ok('a tapped place has its own count, still open', (await point(SARA, RIWAQ)).value?.on === true);
  await setup(`UPDATE public.place_search_months SET n = 9000 WHERE kind = 'detail'`);
  ok('until that is used up too', (await point(SARA, RIWAQ)).value?.limit === 'month');

  // A new month.
  await setup(`UPDATE public.place_search_months SET month = month - 40`);
  ok('next month it works again', (await suggest(SARA, 'centaurus')).value?.on === true && (await month('suggest')) >= 1);
  ok('by Google\'s own month (Pacific time)', (await rows(`SELECT public.google_month('2026-12-01T05:00:00Z') AS m`))[0].m.toISOString().slice(0, 10) === '2026-11-01'
    && (await rows(`SELECT public.google_month('2026-12-01T09:00:00Z') AS m`))[0].m.toISOString().slice(0, 10) === '2026-12-01');
}

// =============================================================================
heading('One account cannot use it all');

await clear();
{
  await setup(`DELETE FROM public.place_search_counts`);
  await setup(`INSERT INTO public.place_search_counts (user_id, day, n) VALUES ($1, public.pk_day(now()), 79)`, [SARA]);
  ok('her 80th ask of the day goes', (await suggest(SARA, 'faisal mosque')).value?.on === true);
  const over = await suggest(SARA, 'faisal mosque');
  ok('the 81st is "off", for the day', over.value?.on === false && over.value?.limit === 'day', JSON.stringify(over.value));
  ok('a tapped place counts in the same 80', (await point(SARA, RIWAQ)).value?.limit === 'day');
  ok('neither was sent', (await sent()).length === 1);
  const before = await month('suggest');
  await suggest(SARA, 'faisal mosque');
  ok('nor counted against the month', (await month('suggest')) === before);
  ok('somebody else is not affected', (await suggest(AYESHA, 'faisal mosque')).value?.on === true);

  await setup(`UPDATE public.place_search_counts SET day = day - 1 WHERE user_id = $1`, [SARA]);
  ok('tomorrow she can search again', (await suggest(SARA, 'faisal mosque')).value?.on === true);
  ok('and yesterday\'s count is gone', (await rows(`SELECT 1 FROM public.place_search_counts WHERE day < public.pk_day(now())`)).length === 0);

  await setup(`DELETE FROM auth.users WHERE id = $1`, [SARA]);
  ok('deleting the account deletes its count', (await rows(`SELECT 1 FROM public.place_search_counts WHERE user_id = $1`, [SARA])).length === 0);
}

// =============================================================================
heading('How it stands, for the owner');

await clear();
{
  const t = (await rows(`SELECT public.place_search_try() AS t`))[0].t;
  ok('trying it in the SQL editor says it works', t.ok === true && /It works/.test(t.said) && /2 places/.test(t.said), JSON.stringify(t));
  const s = await sent();
  ok('it asked for a place everybody knows, with nothing about anybody', s.length === 1 && JSON.parse(s[0].content).input === 'Faisal Mosque', s[0]?.content);
  denied('a customer cannot read how it stands', await as('authenticated', AYESHA, `SELECT public.place_search_status()`));
  denied('nor try it', await as('authenticated', AYESHA, `SELECT public.place_search_try()`));
  ok('through the panel\'s door a customer gets nothing', (await call(AYESHA, `SELECT public.admin_place_search()`)).value === null && (await call(AYESHA, `SELECT public.admin_place_search_try()`)).value === null);
  ok('and Google was not asked for her', (await sent()).length === 1);
  const page = (await call(OWNER, `SELECT public.admin_place_search()`)).value;
  ok('the owner reads it all', page?.ready === true && page.key === true && page.http === true && page.on === true && page.suggest_limit === 9000 && page.detail_limit === 9000
    && page.per_day === 80 && /^\d{4}-\d{2}$/.test(page.month) && page.suggests >= 1 && page.ok_at, JSON.stringify(page));
  ok('never the key', !JSON.stringify(page).includes(KEY));
  const tried = (await call(OWNER, `SELECT public.admin_place_search_try()`)).value;
  ok('and can try it from the panel', tried?.ok === true, JSON.stringify(tried));
}

// =============================================================================
heading('A database without the extension');

{
  // As if the http extension could not be switched on: its stand-in is taken away.
  await db.exec(`ALTER TYPE extensions.http_request RENAME TO http_request_gone`);
  await clear();
  ok('the search says "off"', (await suggest(AYESHA, 'riwaq')).value?.on === false && (await sent()).length === 0);
  const s = await status();
  ok('the status says the extension is missing', s.http === false && s.ready === false && s.key === true, JSON.stringify(s));
  const t = (await rows(`SELECT public.place_search_try() AS t`))[0].t;
  ok('and trying it says where to switch it on', t.ok === false && /http extension is not on/.test(t.said) && /Extensions/.test(t.said), JSON.stringify(t));
  await db.exec(`ALTER TYPE extensions.http_request_gone RENAME TO http_request`);
  ok('with it back, the search works', (await suggest(AYESHA, 'riwaq')).value?.on === true);
}

// =============================================================================
heading('The words of the functions');

{
  const defs = await rows(`SELECT p.proname, pg_get_functiondef(p.oid) AS def FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND (p.proname LIKE 'place%' OR p.proname IN ('google_places', 'google_month', 'http_schema', 'admin_place_search', 'admin_place_search_try'))`);
  ok('every one of them is here', defs.length === 15, `${defs.length}: ${defs.map((d) => d.proname).join(', ')}`);
  const definer = defs.filter((d) => /SECURITY DEFINER/.test(d.def));
  ok('each that runs with the owner\'s rights has an empty search path', definer.length >= 10 && definer.every((d) => /SET search_path TO ''/.test(d.def)), definer.filter((d) => !/SET search_path TO ''/.test(d.def)).map((d) => d.proname).join(', '));
  ok('none says "the office"', !defs.some((d) => /the office/i.test(d.def)));
}

// =============================================================================
heading('Running the file again');

{
  const before = { months: await rows(`SELECT * FROM public.place_search_months ORDER BY 1, 2`), state: await rows(`SELECT ok_at FROM public.place_search_state`) };
  await setup(`UPDATE public.settings SET value = 0 WHERE key = 'place_search'`);
  await db.exec(await readFile(join(MIGRATIONS, '075_place_search.sql'), 'utf8'));
  ok('the counts are kept', JSON.stringify(await rows(`SELECT * FROM public.place_search_months ORDER BY 1, 2`)) === JSON.stringify(before.months));
  ok('a switch the owner turned off stays off', (await rows(`SELECT value FROM public.settings WHERE key = 'place_search'`))[0].value == 0);
  ok('there is still one line of how it stands', (await rows(`SELECT 1 FROM public.place_search_state`)).length === 1);
  ok('the limits are still locked', (await rows(`SELECT 1 FROM public.setting_limits WHERE key IN ('place_search_per_day', 'place_suggest_month', 'place_detail_month')`)).length === 0);
  ok('and the switch is still Pechkas Support\'s', JSON.stringify(await rows(`SELECT lo, hi FROM public.setting_limits WHERE key = 'place_search'`)) === JSON.stringify([{ lo: 0, hi: 1 }]));
}

report();
