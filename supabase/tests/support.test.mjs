/**
 * Pechkas Support (A137, migration pechkas_support): Pechkas has no physical
 * office, so nothing the database says to a person calls the people who
 * answer them "the office".
 *
 * What must hold: no function's sentences, no notification word and no quiz
 * answer says "the office", "the Pechkas office" or "the office's"; the
 * functions that were rewritten still work and still refuse what they
 * refused (writing to Pechkas Support, a refusal that names it); the names
 * inside the database (write_to_office, office_answer) are untouched; a
 * notification already sent reads the new way; and the migration runs twice.
 */
import { as, db, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();

const OLD = /\b(the|The) (Pechkas )?office\b|Pechkas office/;

const P = 'e9';
const AYESHA = `${P}111111-1111-4111-8111-111111111111`;
await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, '923007713131')`, [AYESHA]);
await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'customer', 'Ayesha')`, [AYESHA]);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : r.error;
}

async function sweep() {
  const fns = (await setup(`SELECT p.proname, p.prosrc FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.prokind = 'f'`)).rows;
  const words = (await setup(`SELECT key, en FROM public.push_words`)).rows;
  const quiz = (await setup(`SELECT qkey, en, options::text AS options FROM public.quiz_questions`)).rows;
  return {
    fns: fns.filter((f) => OLD.test(f.prosrc)).map((f) => f.proname),
    words: words.filter((w) => OLD.test(w.en ?? '')).map((w) => w.key),
    quiz: quiz.filter((q) => OLD.test(q.en) || OLD.test(q.options)).map((q) => q.qkey),
    count: fns.length,
  };
}

// =============================================================================
heading('Nothing says "the office"');

{
  const s = await sweep();
  ok('no function says it', s.fns.length === 0, s.fns);
  ok('no notification word says it', s.words.length === 0, s.words);
  ok('no quiz answer says it', s.quiz.length === 0, s.quiz);
  const said = (await setup(`SELECT en FROM public.push_words WHERE key IN ('office_answer.title', 'office_wrote.title')`)).rows.map((r) => r.en);
  ok('the answer notification names Pechkas Support', said.includes('Pechkas Support has answered you') && said.includes('Pechkas Support has written to you'), said);
  const quiz = (await setup(`SELECT options::text AS o FROM public.quiz_questions WHERE qkey = 'rules:code'`)).rows[0]?.o ?? '';
  ok('the quiz answer reads "When Pechkas Support tells you"', quiz.includes('When Pechkas Support tells you'), quiz);
}

// =============================================================================
heading('The rewritten functions still work');

{
  const r = await call(AYESHA, `SELECT public.write_to_office(NULL, 'Can I change my number?')`);
  ok('writing to Pechkas Support works, the function keeps its name', r?.ok === true, r);
  const short = await call(AYESHA, `SELECT public.write_to_office(NULL, 'Hi')`);
  ok('and still refuses too short a message', short?.ok === false, short);
  const mine = await call(AYESHA, `SELECT public.my_reports(NULL)`);
  ok('the message is in her list', Array.isArray(mine) && mine.length === 1 && mine[0].kind === 'message', mine);
}

// =============================================================================
heading('A notification already sent');

{
  await setup(`INSERT INTO public.push_log (kind, user_id, phones, title, body) VALUES ('office_answer', $1, 0, 'The Pechkas office has answered you', 'Open the Pechkas app to read it.')`, [AYESHA]);
  const { readFile } = await import('node:fs/promises');
  await db.exec(await readFile(new URL('../migrations/20261220000000_pechkas_support.sql', import.meta.url), 'utf8'));
  const t = (await setup(`SELECT title FROM public.push_log WHERE user_id = $1 AND kind = 'office_answer'`, [AYESHA])).rows[0]?.title;
  ok('reads "Pechkas Support has answered you" in the inbox', t === 'Pechkas Support has answered you', t);
}

// =============================================================================
heading('Running twice');

{
  const before = await sweep();
  const { readFile } = await import('node:fs/promises');
  await db.exec(await readFile(new URL('../migrations/20261220000000_pechkas_support.sql', import.meta.url), 'utf8'));
  const after = await sweep();
  ok('the migration runs a second time and changes nothing', after.fns.length === 0 && after.count === before.count);
  const r = await call(AYESHA, `SELECT public.write_to_office(NULL, 'And one more question, please.')`);
  ok('and writing still works', r?.ok === true, r);
}

report();
