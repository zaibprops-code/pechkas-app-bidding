/**
 * An offer counts a short time once she is looking at it (A176, migration 081).
 *
 * What must hold: until her phone says the offers are on her screen, an offer
 * waits `offer_minutes` as it always did, so one that came by notification or
 * at 7am is still there when she opens the app. The moment she looks, it has
 * `offer_seconds` left, never more than it already had. Only she can start
 * that clock, on her own open job. An offer that comes again, or whose price
 * he changes, is unseen again. Her looking changes nothing about him. And the
 * migration can be run a second time.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, denied, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();

const AYESHA = 'd1111111-1111-4111-8111-111111111111'; // customer, F-11
const SARA = 'd2222222-2222-4222-8222-222222222222'; // another customer
const BILAL = 'd3333333-3333-4333-8333-333333333333'; // AC, F-11
const ASAD = 'd4444444-4444-4444-8444-444444444444'; // AC, F-11
const OWNER = 'd9999999-9999-4999-8999-999999999999';

for (const [id, phone, role, name] of [
  [AYESHA, '923001111111', 'customer', 'Ayesha'],
  [SARA, '923002222222', 'customer', 'Sara'],
  [BILAL, '923003333333', 'pro', 'Bilal'],
  [ASAD, '923004444444', 'pro', 'Asad'],
]) {
  await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, $2)`, [id, phone]);
  await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, $2, $3)`, [id, role, name]);
}
for (const [id, full] of [[BILAL, 'Bilal Ahmed'], [ASAD, 'Asad Mehmood']]) {
  await setup(`INSERT INTO public.pros (id, full_name, trades, years, sectors, status, online, last_seen_at) VALUES ($1, $2, '{ac}', 6, '{F-11}', 'approved', true, now())`, [id, full]);
}
await setup(`INSERT INTO auth.users (id, email) VALUES ($1, 'owner@example.com')`, [OWNER]);
await setup(`SELECT public.make_owner('owner@example.com', 'The Owner')`);

async function call(role, who, sql, params = []) {
  const r = await as(role, who, sql, params);
  return { ...r, value: r.rows[0] ? Object.values(r.rows[0])[0] : undefined };
}

const POST = `SELECT public.post_job(p_trade => 'ac', p_job_type => NULL, p_description => $1, p_offer_paisa => 250000,
  p_when_kind => 'now', p_when_part => NULL, p_sector => 'F-11', p_street => 'Street 34', p_house => 'House 12',
  p_landmark => 'Behind the markaz mosque', p_lat => 33.68, p_lng => 72.99, p_gate_note => NULL,
  p_media => '[]'::jsonb)`;
const OFFER = `SELECT public.make_offer($1, $2, $3, $4)`;
const SEEN = `SELECT public.offers_seen($1)`;
const row = async (job, pro) =>
  (await setup(
    `SELECT id, status, seen_at, created_at, from_lat,
            round(extract(epoch FROM expires_at - now()))::int AS left_s
     FROM public.offers WHERE job_id = $1 AND pro_id = $2`,
    [job, pro],
  )).rows[0];

// Bilal's phone has said where he is, so his offer carries it.
await setup(`INSERT INTO public.pro_positions (pro_id, lat, lng, accuracy, at) VALUES ($1, 33.69, 72.98, 10, now())`, [BILAL]);

const job = (await call('authenticated', AYESHA, POST, ['AC not cooling at all'])).value;
const saras = (await call('authenticated', SARA, POST, ['Water dripping from the indoor unit'])).value;
ok('two customers post a job each', job?.ok && saras?.ok, JSON.stringify([job, saras]));
ok('Bilal offers on Ayesha\'s', (await call('authenticated', BILAL, OFFER, [job.id, 250000, 15, null])).value?.ok === true);
ok('Asad offers on Ayesha\'s', (await call('authenticated', ASAD, OFFER, [job.id, 280000, 25, null])).value?.ok === true);
ok('Bilal offers on Sara\'s too', (await call('authenticated', BILAL, OFFER, [saras.id, 250000, 15, null])).value?.ok === true);

// =============================================================================
heading('Until she looks, an offer waits as before');

{
  const b = await row(job.id, BILAL);
  ok('nobody has seen Bilal\'s offer', b.seen_at === null);
  ok('it waits 10 minutes', b.left_s > 590 && b.left_s <= 600, String(b.left_s));
  const list = (await call('authenticated', AYESHA, `SELECT public.job_offers($1)`, [job.id])).value ?? [];
  ok('reading her offers the old way does not start the clock', list.length === 2 && (await row(job.id, BILAL)).seen_at === null);
  ok('the short time is 60 seconds as built', Number((await setup(`SELECT value FROM public.settings WHERE key = 'offer_seconds'`)).rows[0]?.value) === 60);
}

// =============================================================================
heading('Who may start the clock');

denied('a stranger cannot', await as('anon', null, SEEN, [job.id]));
{
  const hers = (await call('authenticated', SARA, SEEN, [job.id])).value;
  ok('another customer gets an empty list, as for a job with no offers', hers?.ok === true && Array.isArray(hers.offers) && hers.offers.length === 0, JSON.stringify(hers));
  const his = (await call('authenticated', BILAL, SEEN, [job.id])).value;
  ok('a technician too', his?.ok === true && his.offers.length === 0, JSON.stringify(his));
  ok('and neither started anything', (await row(job.id, BILAL)).seen_at === null && (await row(job.id, ASAD)).seen_at === null);
}

// =============================================================================
heading('She looks');

// Bilal has driven on since he offered: her looking must not read his place again.
await setup(`UPDATE public.pro_positions SET lat = 33.684, lng = 72.986, at = now() WHERE pro_id = $1`, [BILAL]);
const before = await row(job.id, BILAL);
{
  const r = (await call('authenticated', AYESHA, SEEN, [job.id])).value;
  ok('her phone is answered', r?.ok === true, JSON.stringify(r));
  ok('with the seconds', r?.seconds === 60);
  ok('with the database\'s time', Math.abs(new Date(r?.now).getTime() - Date.now()) < 60000, String(r?.now));
  ok('and with both offers', r?.offers?.length === 2 && r.offers.every((o) => o.pro_first_name && o.expires_at), JSON.stringify(r?.offers));
  const ends = r.offers.map((o) => (new Date(o.expires_at).getTime() - new Date(r.now).getTime()) / 1000);
  ok('each already showing the short time', ends.every((s) => s > 50 && s <= 60), JSON.stringify(ends));
}
{
  const b = await row(job.id, BILAL);
  const a = await row(job.id, ASAD);
  ok('both offers are marked seen', b.seen_at !== null && a.seen_at !== null);
  ok('and have 60 seconds left', b.left_s > 50 && b.left_s <= 60 && a.left_s > 50 && a.left_s <= 60, JSON.stringify([b.left_s, a.left_s]));
  ok('they are the same offers, in the same place in her list', b.id === before.id && String(b.created_at) === String(before.created_at));
  ok('nothing about where Bilal was changed', b.from_lat === before.from_lat && b.from_lat !== null, JSON.stringify([before.from_lat, b.from_lat]));
  ok('Bilal\'s offer on Sara\'s job was not touched', (await row(saras.id, BILAL)).seen_at === null && (await row(saras.id, BILAL)).left_s > 590);
}
{
  await setup(`UPDATE public.offers SET expires_at = now() + interval '40 seconds' WHERE job_id = $1 AND pro_id = $2`, [job.id, BILAL]);
  const r = (await call('authenticated', AYESHA, SEEN, [job.id])).value;
  ok('looking again gives no more time', r?.ok === true && (await row(job.id, BILAL)).left_s <= 40, String((await row(job.id, BILAL)).left_s));
}
{
  const feed = (await call('authenticated', BILAL, `SELECT public.pro_feed()`)).value;
  const mine = (feed?.jobs ?? []).find((j) => j.id === job.id)?.my_offer;
  const left = (new Date(mine?.expires_at).getTime() - Date.now()) / 1000;
  ok('Bilal\'s own screen is given the short time too', mine?.live === true && left < 70, JSON.stringify(mine));
}

// =============================================================================
heading('An offer with less time than that keeps what it had');

await setup(`UPDATE public.offers SET expires_at = now() + interval '20 seconds' WHERE job_id = $1 AND pro_id = $2`, [saras.id, BILAL]);
await call('authenticated', SARA, SEEN, [saras.id]);
{
  const b = await row(saras.id, BILAL);
  ok('seen, and not given more', b.seen_at !== null && b.left_s <= 20 && b.left_s > 10, String(b.left_s));
}

// =============================================================================
heading('What is new to her is unseen again');

ok('Bilal changes his price while it waits', (await call('authenticated', BILAL, OFFER, [job.id, 260000, 15, null])).value?.ok === true);
{
  const b = await row(job.id, BILAL);
  ok('the offer is unseen again', b.seen_at === null);
  ok('and waits for her as a fresh one does', b.left_s > 590, String(b.left_s));
  await call('authenticated', AYESHA, SEEN, [job.id]);
  const after = await row(job.id, BILAL);
  ok('she looks: 60 seconds for the new price', after.seen_at !== null && after.left_s > 50 && after.left_s <= 60, String(after.left_s));
}
{
  const id = (await row(job.id, BILAL)).id;
  ok('she says No thanks', (await call('authenticated', AYESHA, `SELECT public.decline_offer($1)`, [id])).value?.ok === true);
  ok('he offers again', (await call('authenticated', BILAL, OFFER, [job.id, 240000, 15, null])).value?.ok === true);
  const b = await row(job.id, BILAL);
  ok('the offer that came back is unseen', b.status === 'pending' && b.seen_at === null && b.left_s > 590, JSON.stringify(b));
}
{
  await setup(`UPDATE public.offers SET expires_at = now() - interval '1 second' WHERE job_id = $1 AND pro_id = $2`, [job.id, ASAD]);
  await call('authenticated', AYESHA, SEEN, [job.id]);
  const a = await row(job.id, ASAD);
  ok('an offer that has run out is left alone', a.left_s < 0);
  ok('Asad sends it again', (await call('authenticated', ASAD, OFFER, [job.id, 280000, 25, null])).value?.ok === true);
  ok('and it is unseen, with its full wait', (await row(job.id, ASAD)).seen_at === null && (await row(job.id, ASAD)).left_s > 590);
}

// =============================================================================
heading('She can still choose');

{
  await call('authenticated', AYESHA, SEEN, [job.id]);
  const id = (await row(job.id, BILAL)).id;
  ok('inside the short time she chooses Bilal', (await call('authenticated', AYESHA, `SELECT public.choose_offer($1)`, [id])).value?.ok === true);
  const r = (await call('authenticated', AYESHA, SEEN, [job.id])).value;
  ok('once the job is taken there is nothing to see', r?.ok === true && r.offers.length === 0, JSON.stringify(r));
}
{
  const id = (await row(saras.id, BILAL)).id;
  await setup(`UPDATE public.offers SET expires_at = now() - interval '1 second' WHERE id = $1`, [id]);
  ok('after the short time has run out the offer cannot be chosen', (await call('authenticated', SARA, `SELECT public.choose_offer($1)`, [id])).value?.ok === false);
}

// =============================================================================
heading('The short time is Pechkas Support\'s to set');

{
  const SET = `SELECT public.admin_set_setting($1, $2)`;
  ok('14 seconds is refused', (await call('authenticated', OWNER, SET, ['offer_seconds', 14])).value?.ok === false);
  ok('601 too', (await call('authenticated', OWNER, SET, ['offer_seconds', 601])).value?.ok === false);
  ok('a technician cannot change it', (await call('authenticated', BILAL, SET, ['offer_seconds', 30])).value?.ok === false);
  ok('20 seconds is accepted', (await call('authenticated', OWNER, SET, ['offer_seconds', 20])).value?.ok === true);
  const again = (await call('authenticated', SARA, POST, ['The outdoor unit is very loud'])).value;
  ok('Asad offers on a new job', (await call('authenticated', ASAD, OFFER, [again.id, 250000, 20, null])).value?.ok === true);
  const r = (await call('authenticated', SARA, SEEN, [again.id])).value;
  ok('and she is given 20 seconds', r?.seconds === 20 && (await row(again.id, ASAD)).left_s <= 20 && (await row(again.id, ASAD)).left_s > 10, JSON.stringify(r?.seconds));
}

// =============================================================================
heading('The owner runs migrations by hand');

{
  let error = null;
  try {
    await db.exec(await readFile(join(MIGRATIONS, '081_offer_seconds.sql'), 'utf8'));
  } catch (e) {
    error = e.message;
  }
  ok('running it a second time works', error === null, error);
  ok('and keeps the time he set', Number((await setup(`SELECT value FROM public.settings WHERE key = 'offer_seconds'`)).rows[0]?.value) === 20);
  ok('and keeps what she had seen', (await row((await setup(`SELECT id FROM public.jobs WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 1`, [SARA])).rows[0].id, ASAD)).seen_at !== null);
}

report();
