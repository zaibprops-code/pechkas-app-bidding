/**
 * Search learns the words people use (A165, migration 074_search_words).
 *
 * What must hold: nothing is kept until the switch is on; what is kept has
 * no person, no digits, and only words short enough to be a search; one
 * account cannot fill the record; old phrases are forgotten; only staff read
 * the record or change Search; an added phrase reaches every signed-in phone
 * and the app's own search then finds the job; taking it away works; an
 * account's count goes with the account; and the file runs twice.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, denied, heading, migrate, ok, report, setup } from './harness.mjs';
import { MISS_MAX, MISS_WORDS, missWords, readSearchAnswer, searchJobs, searchTidy } from '../../packages/shared/src/work.ts';

/** Shaped like a CNIC, and written in pieces: a number of that shape never enters this repository. */
const FAKE_CNIC = ['35202', '1234567', '1'].join('-');

await migrate();

const P = 'e4';
const AYESHA = `${P}111111-1111-4111-8111-111111111111`;
const SARA = `${P}222222-2222-4222-8222-222222222222`;
const NADIA = `${P}333333-3333-4333-8333-333333333333`;
const OWNER = `${P}999999-9999-4999-8999-999999999999`;
const CLERK = `${P}888888-8888-4888-8888-888888888888`;

for (const [id, phone, email, name] of [
  [AYESHA, '923007411111', null, 'Ayesha'],
  [SARA, '923007412222', null, 'Sara'],
  [NADIA, '923007413333', null, 'Nadia'],
  [OWNER, null, 'owner@example.com', null],
  [CLERK, null, 'clerk@example.com', null],
]) {
  await setup(`INSERT INTO auth.users (id, phone, email) VALUES ($1, $2, $3)`, [id, phone, email]);
  if (name) await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'customer', $2)`, [id, name]);
}
await setup(`SELECT public.make_owner('owner@example.com', 'Zohaib')`);
await setup(`INSERT INTO public.staff (id, name, role, active) VALUES ($1, 'Former clerk', 'office', false)`, [CLERK]);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return { ...r, value: r.rows[0] ? Object.values(r.rows[0])[0] : undefined };
}
const miss = (who, words) => call(who, `SELECT public.search_missed($1)`, [words]);
const rows = async (sql, params = []) => (await setup(sql, params)).rows;
const misses = () => rows(`SELECT words, times, status FROM public.search_misses ORDER BY words`);
const page = async (who = OWNER) => (await call(who, `SELECT public.admin_search_misses()`)).value;
const TAP = (await rows(`SELECT id FROM public.job_types WHERE trade = 'plumber' AND name ILIKE '%tap%' ORDER BY sort LIMIT 1`))[0].id;
const GEYSER = (await rows(`SELECT id FROM public.job_types WHERE trade = 'plumber' AND name ILIKE 'Geyser repair%' LIMIT 1`))[0].id;

// =============================================================================
heading('Nothing is kept until it is switched on');

{
  ok('the file leaves it off', (await rows(`SELECT value FROM public.settings WHERE key = 'search_keep_words'`))[0].value == 0);
  const r = await miss(AYESHA, 'chilamchi tapak rahi');
  ok('the call itself is fine', r.error === null, r.error);
  ok('and nothing was kept', (await misses()).length === 0);
  ok('not even a count', (await rows(`SELECT 1 FROM public.search_miss_counts`)).length === 0);
  const p = await page();
  ok('the office page says it is off', p.on === false && p.open.length === 0);
  const told = (await call(AYESHA, `SELECT public.search_words()`)).value;
  ok('phones are told it is off, so they send nothing', told.keep === false && JSON.stringify(told.words) === '{}', JSON.stringify(told));
  ok('and gives the jobs to choose from', p.jobs.length > 50 && p.jobs.every((j) => j.id && j.name && j.trade));

  const stranger = await call(AYESHA, `SELECT public.admin_set_setting('search_keep_words', 1)`);
  ok('a customer cannot switch it on', stranger.value?.ok === false);
  const on = await call(OWNER, `SELECT public.admin_set_setting('search_keep_words', 1)`);
  ok('the office can', on.value?.ok === true, JSON.stringify(on.value ?? on.error));
  ok('and phones are told it is on', readSearchAnswer((await call(AYESHA, `SELECT public.search_words()`)).value)?.keep === true);
  ok('only to on or off', (await call(OWNER, `SELECT public.admin_set_setting('search_keep_words', 2)`)).value?.ok === false);
  for (const key of ['search_words_days', 'search_miss_per_day']) {
    ok(`${key} is locked`, (await call(OWNER, `SELECT public.admin_set_setting($1, 5)`, [key])).value?.ok === false);
  }
}

// =============================================================================
heading('What is kept: the words, tidied, and how often');

{
  await miss(AYESHA, '  Chilamchi TAPAK-rahi!  0300-1234567 ');
  let m = await misses();
  ok('the words are kept tidied, the phone number gone', m.length === 1 && m[0].words === 'chilamchi tapak rahi' && m[0].times === 1, JSON.stringify(m));
  await miss(SARA, 'chilamchi tapak rahi');
  m = await misses();
  ok('typed again by somebody else: one line, counted twice', m.length === 1 && m[0].times === 2);

  const cols = (await rows(`SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'search_misses' ORDER BY column_name`));
  ok('the record has no person in it', cols.map((c) => c.column_name).join(',') === 'decided_at,first_day,last_day,status,times,words' && !cols.some((c) => c.data_type === 'uuid'), JSON.stringify(cols));
  ok('days, never a time of day', cols.filter((c) => /_day$/.test(c.column_name)).every((c) => c.data_type === 'date'));

  for (const [what, words] of [
    ['a CNIC', FAKE_CNIC],
    ['a number alone', '03001234567'],
    ['one letter', 'x'],
    ['a sentence', 'a'.repeat(MISS_MAX + 1)],
    ['too many words', 'a b c d e f g'],
    ['nothing', '   '],
    ['no words at all', null],
  ]) {
    const r = await miss(SARA, words);
    ok(`${what}: not kept, and no error`, r.error === null && (await misses()).length === 1, r.error);
  }
  ok('the longest phrase the phone may send is kept', (await miss(SARA, 'b'.repeat(MISS_MAX))).error === null && (await misses()).length === 2);
  ok(`and ${MISS_WORDS} words`, (await miss(SARA, 'a b c d e f')).error === null && (await misses()).length === 3);
  await setup(`DELETE FROM public.search_misses WHERE words <> 'chilamchi tapak rahi'`);

  // The phone and the database tidy the same way, so what is added later is found as typed.
  for (const text of ['  Chilamchi TAPAK-rahi!  0300-1234567 ', 'AC 1.5 ton', 'wi-fi  nahi', FAKE_CNIC, 'پنکھا kharab']) {
    const d = (await rows(`SELECT public.search_tidy($1) AS t`, [text]))[0].t ?? '';
    ok(`tidied alike: ${JSON.stringify(text)}`, d === searchTidy(text), `${d} / ${searchTidy(text)}`);
    const keep = (await rows(`SELECT public.search_keepable(public.search_tidy($1)) AS k`, [text]))[0].k;
    ok(`kept alike: ${JSON.stringify(text)}`, keep === (missWords(text) !== null));
  }
}

// =============================================================================
heading('Nobody can read it, and strangers cannot write it');

{
  for (const fn of [`public.search_missed('abc def')`, `public.search_words()`, `public.admin_search_misses()`, `public.admin_search_add('abc', ${TAP})`, `public.admin_search_set_aside('abc')`, `public.admin_search_remove('abc')`]) {
    denied(`not signed in: ${fn.split('(')[0]}`, await as('anon', null, `SELECT ${fn}`));
  }
  for (const fn of [`public.search_tidy('abc')`, `public.search_keepable('abc')`]) {
    denied(`a helper is nobody's to call: ${fn.split('(')[0]}`, await as('authenticated', AYESHA, `SELECT ${fn}`));
  }
  for (const table of ['search_misses', 'search_miss_counts', 'search_added']) {
    denied(`a customer cannot read ${table}`, await as('authenticated', AYESHA, `SELECT * FROM public.${table}`));
    denied(`nor a stranger`, await as('anon', null, `SELECT * FROM public.${table}`));
    denied(`nor write it`, await as('authenticated', AYESHA, `DELETE FROM public.${table}`));
  }
  ok('the office page is not a customer\'s', (await page(AYESHA)) === null);
  ok('nor a switched-off login\'s', (await page(CLERK)) === null);
  for (const [what, sql] of [
    ['add', `SELECT public.admin_search_add('chilamchi', ${TAP})`],
    ['set aside', `SELECT public.admin_search_set_aside('chilamchi tapak rahi')`],
    ['remove', `SELECT public.admin_search_remove('chilamchi')`],
  ]) {
    ok(`a customer cannot ${what}`, (await call(AYESHA, sql)).value?.ok === false);
    ok(`nor a switched-off login`, (await call(CLERK, sql)).value?.ok === false);
  }
  ok('and nothing changed', (await misses())[0].status === 'open' && (await rows(`SELECT 1 FROM public.search_added`)).length === 0);
}

// =============================================================================
heading('One account cannot fill the record, and old phrases are forgotten');

{
  for (let i = 0; i < 25; i++) await miss(NADIA, `noise ${String.fromCharCode(97 + i)}${String.fromCharCode(97 + i)}`);
  const kept = (await rows(`SELECT count(*)::int AS n FROM public.search_misses WHERE words LIKE 'noise %'`))[0].n;
  ok('twenty a day from one account, no more', kept === 20, String(kept));
  ok('somebody else is not stopped by her', (await miss(AYESHA, 'hamam garam')).error === null && (await misses()).some((m) => m.words === 'hamam garam'));
  const counts = await rows(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'search_miss_counts' ORDER BY 1`);
  ok('the count has no words in it', counts.map((c) => c.column_name).join(',') === 'day,n,user_id');

  await setup(`INSERT INTO public.search_miss_counts (user_id, day, n) VALUES ($1, public.pk_day(now()) - 1, 20)`, [SARA]);
  await setup(`INSERT INTO public.search_misses (words, times, first_day, last_day, status) VALUES
    ('old open', 3, public.pk_day(now()) - 400, public.pk_day(now()) - 181, 'open'),
    ('still young', 3, public.pk_day(now()) - 400, public.pk_day(now()) - 180, 'open'),
    ('old aside', 3, public.pk_day(now()) - 400, public.pk_day(now()) - 300, 'not_a_job')`);
  await miss(SARA, 'another one');
  ok('yesterday\'s counts are deleted', (await rows(`SELECT 1 FROM public.search_miss_counts WHERE day < public.pk_day(now())`)).length === 0);
  ok('yesterday\'s limit does not hold today', (await misses()).some((m) => m.words === 'another one'));
  const now = (await misses()).map((m) => m.words);
  ok('a phrase nobody typed for 180 days is forgotten', !now.includes('old open') && now.includes('still young'));
  ok('one set aside stays set aside', now.includes('old aside'));
  await setup(`DELETE FROM public.search_misses WHERE words LIKE 'noise %' OR words IN ('still young', 'old aside', 'another one')`);
}

// =============================================================================
heading('The office teaches Search a word');

{
  await miss(SARA, 'chilamchi tapak rahi');
  await miss(AYESHA, 'dhobi ghat');
  let p = await page();
  ok('on, and the list is most typed first', p.on === true && p.open[0].words === 'chilamchi tapak rahi' && p.open[0].times === 3, JSON.stringify(p.open));
  ok('each line: words, times, days', p.open.every((x) => x.words && x.times > 0 && /^\d{4}-\d\d-\d\d$/.test(x.first_day) && /^\d{4}-\d\d-\d\d$/.test(x.last_day)));
  ok('and nothing else about anybody', p.open.every((x) => Object.keys(x).sort().join(',') === 'first_day,last_day,times,words'));

  for (const [what, words, job, field] of [
    ['digits only', '12345', TAP, 'words'],
    ['nothing', '  ', TAP, 'words'],
    ['a sentence', 'a'.repeat(41), TAP, 'words'],
    ['no job', 'chilamchi', null, 'job'],
    ['a job that does not exist', 'chilamchi', 999999, 'job'],
  ]) {
    const r = await call(OWNER, `SELECT public.admin_search_add($1, $2)`, [words, job]);
    ok(`refused: ${what}`, r.value?.ok === false && r.value?.field === field, JSON.stringify(r.value ?? r.error));
  }

  const add = await call(OWNER, `SELECT public.admin_search_add('Chilamchi TAPAK rahi!', $1)`, [TAP]);
  ok('Add: the words mean the tap job', add.value?.ok === true && add.value.words === 'chilamchi tapak rahi', JSON.stringify(add.value ?? add.error));
  p = await page();
  ok('it leaves the list', !p.open.some((x) => x.words === 'chilamchi tapak rahi'));
  ok('and is among the added, with its job', p.added.length === 1 && p.added[0].job_type_id === TAP && p.added[0].trade === 'Plumber' && /tap/i.test(p.added[0].job), JSON.stringify(p.added));

  const words = readSearchAnswer((await call(AYESHA, `SELECT public.search_words()`)).value)?.words;
  ok('every signed-in phone gets it', JSON.stringify(words) === JSON.stringify({ [TAP]: ['chilamchi tapak rahi'] }), JSON.stringify(words));
  // The app's own search, on the database's own list of jobs, as the phone runs it.
  const types = await rows(`SELECT id, trade, name FROM public.job_types ORDER BY id`);
  const names = Object.fromEntries((await rows(`SELECT slug, name FROM public.trades`)).map((t) => [t.slug, t.name]));
  const find = (q, added) => searchJobs(q, types, (s) => names[s] ?? s, added).jobs.map((j) => j.id);
  ok('before: the app\'s search did not know the word', find('chilamchi').length === 0);
  ok('after: the same search finds the tap job', find('chilamchi', words)[0] === TAP);
  ok('and the whole phrase, typed any way', find('Chilamchi tapak-rahi', words)[0] === TAP);

  await miss(SARA, 'chilamchi tapak rahi');
  ok('a phone that has not fetched it yet does not put it back on the list', !(await page()).open.some((x) => x.words === 'chilamchi tapak rahi'));

  const hand = await call(OWNER, `SELECT public.admin_search_add('hamam', $1)`, [GEYSER]);
  ok('a word typed by hand, that nobody searched', hand.value?.ok === true && (await page()).added.length === 2);
  await call(OWNER, `SELECT public.admin_search_add('hamam', $1)`, [TAP]);
  ok('added again for another job: it moves, never two', (await rows(`SELECT job_type_id FROM public.search_added WHERE words = 'hamam'`)).map((r) => r.job_type_id).join() === String(TAP));
  await call(OWNER, `SELECT public.admin_search_add('hamam', $1)`, [GEYSER]);
  const both = (await call(SARA, `SELECT public.search_words()`)).value.words;
  ok('two jobs, each with its words', both[TAP].join() === 'chilamchi tapak rahi' && both[GEYSER].join() === 'hamam', JSON.stringify(both));
}

// =============================================================================
heading('Not a job, and taking a word away');

{
  const aside = await call(OWNER, `SELECT public.admin_search_set_aside('Dhobi ghat')`);
  ok('Not a job', aside.value?.ok === true, JSON.stringify(aside.value ?? aside.error));
  let p = await page();
  ok('it leaves the list and is kept apart', !p.open.some((x) => x.words === 'dhobi ghat') && p.set_aside.some((x) => x.words === 'dhobi ghat'));
  await miss(SARA, 'dhobi ghat');
  ok('typed again, it stays set aside', !(await page()).open.some((x) => x.words === 'dhobi ghat'));
  ok('twice is refused', (await call(OWNER, `SELECT public.admin_search_set_aside('dhobi ghat')`)).value?.ok === false);
  ok('words that were never there are refused', (await call(OWNER, `SELECT public.admin_search_set_aside('never typed')`)).value?.ok === false);
  ok('put back', (await call(OWNER, `SELECT public.admin_search_set_aside('dhobi ghat', true)`)).value?.ok === true && (await page()).open.some((x) => x.words === 'dhobi ghat'));

  const gone = await call(OWNER, `SELECT public.admin_search_remove('chilamchi tapak rahi')`);
  ok('an added word is taken out of Search', gone.value?.ok === true);
  p = await page();
  ok('people typed it, so it is back on the list', p.open.some((x) => x.words === 'chilamchi tapak rahi') && p.added.length === 1);
  ok('and phones stop getting it', (await call(AYESHA, `SELECT public.search_words()`)).value.words[TAP] === undefined);
  ok('removing what is not there is refused', (await call(OWNER, `SELECT public.admin_search_remove('chilamchi tapak rahi')`)).value?.ok === false);
  await call(OWNER, `SELECT public.admin_search_remove('hamam')`);
  ok('with none added, phones get an empty list, not nothing', JSON.stringify((await call(AYESHA, `SELECT public.search_words()`)).value.words) === '{}');
}

// =============================================================================
heading('Switched off again, deleted accounts, deleted jobs');

{
  await call(OWNER, `SELECT public.admin_set_setting('search_keep_words', 0)`);
  const before = JSON.stringify(await misses());
  await miss(AYESHA, 'after it was switched off');
  ok('off again: nothing more is kept', JSON.stringify(await misses()) === before);
  ok('and phones are told to stop sending', (await call(AYESHA, `SELECT public.search_words()`)).value.keep === false);
  ok('what was kept can still be read and added', (await page()).open.length > 0 && (await page()).on === false);
  await call(OWNER, `SELECT public.admin_set_setting('search_keep_words', 1)`);

  ok('Nadia has a count today', (await rows(`SELECT 1 FROM public.search_miss_counts WHERE user_id = $1`, [NADIA])).length === 1);
  await setup(`DELETE FROM auth.users WHERE id = $1`, [NADIA]);
  ok('her count goes with her account', (await rows(`SELECT 1 FROM public.search_miss_counts WHERE user_id = $1`, [NADIA])).length === 0);
  ok('the words stay: they were never hers by name', (await misses()).some((m) => m.words === 'dhobi ghat'));

  const made = (await rows(`INSERT INTO public.job_types (trade, name, list_paisa, sort) VALUES ('plumber', 'A job for this test only', NULL, 999) RETURNING id`))[0].id;
  await call(OWNER, `SELECT public.admin_search_add('test only words', $1)`, [made]);
  await setup(`DELETE FROM public.job_types WHERE id = $1`, [made]);
  ok('a job that is deleted takes its words with it', (await rows(`SELECT 1 FROM public.search_added WHERE words = 'test only words'`)).length === 0);
}

// =============================================================================
heading('Running the file again');

{
  let error = null;
  try {
    await db.exec(await readFile(join(MIGRATIONS, '074_search_words.sql'), 'utf8'));
  } catch (e) {
    error = e.message;
  }
  ok('the file runs a second time', error === null, error);
  ok('and leaves the switch as the office set it', (await rows(`SELECT value FROM public.settings WHERE key = 'search_keep_words'`))[0].value == 1);
  ok('and what was kept', (await misses()).some((m) => m.words === 'dhobi ghat'));
}

report();
