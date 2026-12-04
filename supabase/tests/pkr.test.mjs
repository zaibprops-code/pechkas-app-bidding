/**
 * Money is written "PKR2,800", not "Rs 2,800" (A178, migration 082).
 *
 * What must hold: everything the database writes for a person to read names
 * money as "PKR" and the figure, the same words as rupees() in
 * packages/shared: the one money helper, every refusal (also the ones that
 * type their figure themselves, inside functions this file does not touch),
 * every notification line, the settings' explanations and the quiz. And the
 * migration can be run again.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();

const AYESHA = 'd1111111-1111-4111-8111-111111111111';
const BILAL = 'd3333333-3333-4333-8333-333333333333';

for (const [id, phone, role, name] of [
  [AYESHA, '923001111111', 'customer', 'Ayesha'],
  [BILAL, '923003333333', 'pro', 'Bilal'],
]) {
  await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, $2)`, [id, phone]);
  await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, $2, $3)`, [id, role, name]);
}
await setup(`INSERT INTO public.pros (id, full_name, trades, years, sectors, status, online, last_seen_at) VALUES ($1, 'Bilal Ahmed', '{ac}', 6, '{F-11}', 'approved', true, now())`, [BILAL]);

const one = async (sql, params = []) => Object.values((await setup(sql, params)).rows[0] ?? {})[0];
async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : undefined;
}
const POST = `SELECT public.post_job(p_trade => 'ac', p_job_type => NULL, p_description => 'The AC drips water on the wall', p_offer_paisa => $1,
  p_when_kind => 'now', p_when_part => NULL, p_sector => 'F-11', p_street => 'Street 34', p_house => 'House 12',
  p_landmark => 'Behind the markaz mosque', p_lat => 33.68, p_lng => 72.99, p_gate_note => NULL,
  p_media => '[]'::jsonb)`;

heading('The one money helper');
ok('rs() writes PKR and the figure, no space', (await one(`SELECT public.rs(550000)`)) === 'PKR5,500');
ok('small and large alike', (await one(`SELECT public.rs(30000)`)) === 'PKR300' && (await one(`SELECT public.rs(1234567800)`)) === 'PKR12,345,678');

heading('Refusals');
{
  const r = await one(`SELECT public.refuse('The lowest offer is Rs 1,000: what it costs. Raise it by Rs 200, Rs 500 or Rs 1,000.', 'offer')`);
  ok('a refusal that types "Rs" itself comes out as PKR', r.why === 'The lowest offer is PKR1,000: what it costs. Raise it by PKR200, PKR500 or PKR1,000.' && r.field === 'offer', JSON.stringify(r));
  const plain = await one(`SELECT public.refuse('Please sign in again.')`);
  ok('a refusal with no money is as it was', plain.why === 'Please sign in again.' && plain.ok === false && plain.field === null);
  const word = await one(`SELECT public.refuse('Doors and PCRs 12 are unchanged.')`);
  ok('only the word "Rs" before a figure is touched', word.why === 'Doors and PCRs 12 are unchanged.', word.why);
}
{
  // A real one, from a function this migration does not redefine.
  const low = await call(AYESHA, POST, [10000]);
  ok('post_job() refuses a price below the lowest, in PKR', low?.ok === false && /PKR1,000/.test(low?.why ?? '') && !/\bRs\b/.test(low?.why ?? ''), JSON.stringify(low));
}

heading('Notifications');
{
  const lines = (await setup(`SELECT key, en FROM public.push_words`)).rows;
  const typed = lines.filter((l) => /\bRs\b/.test(l.en));
  ok('no notification line types "Rs" itself', lines.length > 50 && typed.length === 0, typed.map((l) => l.key).join(', '));
  const posted = await call(AYESHA, POST, [250000]);
  ok('Ayesha posts a job at 2,500', posted?.ok === true, JSON.stringify(posted));
  const sent = (await setup(`SELECT title, body FROM public.push_log WHERE job_id = $1`, [posted.id])).rows;
  const text = sent.map((m) => `${m.title} ${m.body}`).join('\n');
  ok('the technician is told the price in PKR', /PKR2,500/.test(text) && !/\bRs\b/.test(text), text);
}

heading('Settings and the quiz');
ok('no setting explains itself in "Rs"', Number(await one(`SELECT count(*) FROM public.settings WHERE meaning ~ '\\mRs \\d'`)) === 0);
ok('they say PKR instead', Number(await one(`SELECT count(*) FROM public.settings WHERE meaning ~ 'PKR\\d'`)) >= 3);
ok('the quiz answer names PKR1,000', /"PKR1,000"/.test(await one(`SELECT options::text FROM public.quiz_questions WHERE qkey = 'rules:fee'`)));

heading('Run again');
{
  let error = null;
  try {
    await db.exec(await readFile(join(MIGRATIONS, '082_pkr.sql'), 'utf8'));
  } catch (e) {
    error = e.message;
  }
  ok('running it a second time works', error === null, error);
  ok('and money is still PKR', (await one(`SELECT public.rs(250000)`)) === 'PKR2,500');
}

report();
