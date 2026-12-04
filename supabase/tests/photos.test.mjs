/**
 * A technician is shown by his photo (migration 079_technician_photos; A173, A174).
 *
 * What must hold: her waiting screen is given the photos of the technicians
 * who are looking at her job, in the same order as their first letters, and
 * nothing for a man with no photo; she may open such a photo only while that
 * job is still open, and no other customer ever may; a man she chose stays
 * open to her; a technician reads his own photo and nobody else's; the
 * chat's header gets the photo of the man on her own job only; nobody goes
 * online without a photo; and the migration runs twice.
 */
import { as, db, denied, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();

const P = 'f9';
const AYESHA = `${P}111111-1111-4111-8111-111111111111`;
const SARA = `${P}222222-2222-4222-8222-222222222222`;
const BILAL = `${P}333333-3333-4333-8333-333333333333`; // has a photo
const KAMRAN = `${P}444444-4444-4444-8444-444444444444`; // has a photo
const ASAD = `${P}555555-5555-4555-8555-555555555555`; // approved by hand long ago: no photo

for (const [id, phone, role, name] of [
  [AYESHA, '923009111111', 'customer', 'Ayesha'],
  [SARA, '923009222222', 'customer', 'Sara'],
  [BILAL, '923009333333', 'pro', 'Bilal'],
  [KAMRAN, '923009444444', 'pro', 'Kamran'],
  [ASAD, '923009555555', 'pro', 'Asad'],
]) {
  await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, $2)`, [id, phone]);
  await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, $2, $3)`, [id, role, name]);
}
for (const [id, full] of [[BILAL, 'Bilal Ahmed'], [KAMRAN, 'Kamran Ali'], [ASAD, 'Asad Mehmood']]) {
  await setup(`INSERT INTO public.pros (id, full_name, trades, years, sectors, status, online) VALUES ($1, $2, '{ac}', 6, '{F-11}', 'approved', true)`, [id, full]);
}
await setup(`UPDATE public.settings SET value = 1000 WHERE key IN ('max_open_jobs', 'max_posts_per_day')`);
await setup(`UPDATE public.settings SET value = 100000000 WHERE key = 'credit_limit_paisa'`);
await setup(`UPDATE public.job_types SET risky = false WHERE trade = 'ac'`);
await setup(`UPDATE public.trades SET something_else_risky = false WHERE slug = 'ac'`);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : undefined;
}
let files = 0;
async function upload(who) {
  files += 1;
  const name = `${who}/file-${files}.jpg`;
  await as('authenticated', who, `INSERT INTO storage.objects (bucket_id, name) VALUES ('job-media', $1)`, [name]);
  return name;
}
async function post(customer = AYESHA) {
  const r = await call(customer, `SELECT public.post_job(p_trade => 'ac', p_job_type => NULL, p_description => 'The AC is not cooling at all',
    p_offer_paisa => 300000, p_when_kind => 'now', p_when_part => NULL, p_sector => 'F-11', p_street => 'Street 34',
    p_house => 'House 12', p_lat => 33.684, p_lng => 72.99, p_media => '[]'::jsonb)`);
  if (!r?.ok) throw new Error(`post failed: ${JSON.stringify(r)}`);
  return r.id;
}
const maySee = (who, path) => call(who, `SELECT public.customer_may_see_file($1)`, [path]);

// =============================================================================
heading('His own photo');

let bilalFace;
let kamranFace;
{
  ok('before he has one, his own photo is nothing', (await call(BILAL, `SELECT public.my_face()`)) == null);
  bilalFace = await upload(BILAL);
  kamranFace = await upload(KAMRAN);
  ok('Bilal’s photo goes in', (await call(BILAL, `SELECT public.set_my_face($1)`, [bilalFace]))?.ok === true);
  ok('Kamran’s too', (await call(KAMRAN, `SELECT public.set_my_face($1)`, [kamranFace]))?.ok === true);
  ok('he reads his own photo', (await call(BILAL, `SELECT public.my_face()`)) === bilalFace);
  ok('each reads only his own', (await call(KAMRAN, `SELECT public.my_face()`)) === kamranFace);
  ok('a customer has none', (await call(AYESHA, `SELECT public.my_face()`)) == null);
  denied('somebody not signed in cannot ask', await as('anon', null, `SELECT public.my_face()`));
  denied('nor for the photo of the man on a job', await as('anon', null, `SELECT public.job_pro_photo($1)`, [AYESHA]));
}

// =============================================================================
heading('Her waiting screen: the photos of who is looking');

const job = await post(AYESHA);
{
  ok('before anybody looks, she may not open his photo', (await maySee(AYESHA, bilalFace)) === false);
  let s = await call(AYESHA, `SELECT public.job_search($1)`, [job]);
  ok('and no photos are given', JSON.stringify(s.faces) === '[]' && JSON.stringify(s.viewing_faces) === '[]', JSON.stringify(s));

  await call(BILAL, `SELECT public.pro_saw_job($1)`, [job]);
  await setup(`UPDATE public.job_views SET first_at = now() - interval '20 seconds', last_at = now() - interval '20 seconds' WHERE job_id = $1 AND pro_id = $2`, [job, BILAL]);
  await call(ASAD, `SELECT public.pro_saw_job($1)`, [job]);
  await setup(`UPDATE public.job_views SET first_at = now() - interval '10 seconds', last_at = now() - interval '10 seconds' WHERE job_id = $1 AND pro_id = $2`, [job, ASAD]);
  await call(KAMRAN, `SELECT public.pro_saw_job($1)`, [job]);

  s = await call(AYESHA, `SELECT public.job_search($1)`, [job]);
  ok('three have seen it, the latest first', JSON.stringify(s.letters) === JSON.stringify(['K', 'A', 'B']), JSON.stringify(s.letters));
  ok('their photos come in the same order, with nothing for the man who has none',
    JSON.stringify(s.faces) === JSON.stringify([kamranFace, null, bilalFace]), JSON.stringify(s.faces));
  ok('the viewers’ letters and photos line up too', JSON.stringify(s.viewing_letters) === JSON.stringify(['K', 'A', 'B'])
    && JSON.stringify(s.viewing_faces) === JSON.stringify([kamranFace, null, bilalFace]), JSON.stringify(s));
  ok('still never a name', !/Bilal|Kamran|Asad|Ahmed|Mehmood/.test(JSON.stringify(s)));
  ok('she may open the photo of a man who is looking', (await maySee(AYESHA, bilalFace)) === true && (await maySee(AYESHA, kamranFace)) === true);
  ok('another customer may not', (await maySee(SARA, bilalFace)) === false);
  ok('another customer gets no search either', (await call(SARA, `SELECT public.job_search($1)`, [job])) == null);
  ok('she may not open any other file of his', (await maySee(AYESHA, await upload(BILAL))) === false);

  await setup(`UPDATE public.job_views SET last_at = now() - interval '5 minutes' WHERE job_id = $1 AND pro_id = $2`, [job, BILAL]);
  s = await call(AYESHA, `SELECT public.job_search($1)`, [job]);
  ok('a man who closed the job is no longer among the viewers’ photos',
    JSON.stringify(s.viewing_faces) === JSON.stringify([kamranFace, null]), JSON.stringify(s.viewing_faces));
  ok('but stays among those who have seen it', JSON.stringify(s.faces) === JSON.stringify([kamranFace, null, bilalFace]));
}

// =============================================================================
heading('Only while her job is open');

{
  const other = await post(SARA);
  await call(BILAL, `SELECT public.pro_saw_job($1)`, [other]);
  ok('Sara may open his photo while her own job is open', (await maySee(SARA, bilalFace)) === true);
  ok('Sara cancels', (await call(SARA, `SELECT public.cancel_job($1, NULL)`, [other]))?.ok === true);
  ok('and his photo closes to her again', (await maySee(SARA, bilalFace)) === false);
  const s = await call(SARA, `SELECT public.job_search($1)`, [other]);
  ok('a job that is over gives no photos', (s?.faces ?? []).every((f) => f === null) && JSON.stringify(s?.viewing_faces ?? []) === '[]', JSON.stringify(s));
}
{
  ok('nobody on her job yet: the chat has no photo', (await call(AYESHA, `SELECT public.job_pro_photo($1)`, [job])) == null);
  const o = await call(KAMRAN, `SELECT public.make_offer($1, 300000, 30, NULL)`, [job]);
  ok('Kamran offers', o?.ok === true, JSON.stringify(o));
  const offer = (await setup(`SELECT id FROM public.offers WHERE job_id = $1 AND pro_id = $2`, [job, KAMRAN])).rows[0].id;
  ok('while his offer waits and he looked, his photo is open to her', (await maySee(AYESHA, kamranFace)) === true);
  const c = await call(AYESHA, `SELECT public.choose_offer($1)`, [offer]);
  ok('she chooses him', c?.ok === true, JSON.stringify(c));
  ok('the man she chose stays open to her', (await maySee(AYESHA, kamranFace)) === true);
  ok('the man who only looked closes', (await maySee(AYESHA, bilalFace)) === false);
  ok('the chat’s header gets the photo of the man on her job', (await call(AYESHA, `SELECT public.job_pro_photo($1)`, [job])) === kamranFace);
  ok('another customer gets nothing for her job', (await call(SARA, `SELECT public.job_pro_photo($1)`, [job])) == null);
  ok('nor does a technician', (await call(BILAL, `SELECT public.job_pro_photo($1)`, [job])) == null);
}

// =============================================================================
heading('Nobody goes online without a photo');

{
  await setup(`UPDATE public.pros SET online = false WHERE id IN ($1, $2)`, [ASAD, BILAL]);
  let r = await call(ASAD, `SELECT public.pro_set_online(true)`);
  ok('no photo: he cannot go online', r?.ok === false && r.field === 'photo', JSON.stringify(r));
  ok('and the refusal says why', /photo/i.test(r?.why ?? ''));
  ok('he is still offline', (await setup(`SELECT online FROM public.pros WHERE id = $1`, [ASAD])).rows[0].online === false);
  ok('going offline never needs one', (await call(ASAD, `SELECT public.pro_set_online(false)`))?.ok === true);
  r = await call(BILAL, `SELECT public.pro_set_online(true)`);
  ok('with a photo, the next thing asked for is where he is', r?.ok === false && r.field === 'location', JSON.stringify(r));
  await call(BILAL, `SELECT public.pro_here(33.693, 72.99, 12)`);
  ok('then he goes online', (await call(BILAL, `SELECT public.pro_set_online(true)`))?.online === true);
  await call(ASAD, `SELECT public.pro_here(33.693, 72.99, 12)`);
  ok('a position alone is not enough', (await call(ASAD, `SELECT public.pro_set_online(true)`))?.field === 'photo');
  ok('his photo goes in', (await call(ASAD, `SELECT public.set_my_face($1)`, [await upload(ASAD)]))?.ok === true);
  ok('and now he goes online', (await call(ASAD, `SELECT public.pro_set_online(true)`))?.online === true);
}

// =============================================================================
heading('Running twice');

{
  const { readFile } = await import('node:fs/promises');
  await db.exec(await readFile(new URL('../migrations/079_technician_photos.sql', import.meta.url), 'utf8'));
  ok('the migration runs a second time', (await call(BILAL, `SELECT public.my_face()`)) === bilalFace);
  ok('and is recorded once', Number((await setup(`SELECT count(*) AS n FROM public.applied_migrations WHERE name = '079_technician_photos'`)).rows[0].n) === 1);
  const fns = (await setup(`SELECT proname, count(*)::int AS n FROM pg_proc WHERE pronamespace = 'public'::regnamespace
    AND proname IN ('job_search', 'customer_may_see_file', 'my_face', 'job_pro_photo', 'pro_set_online') GROUP BY proname`)).rows;
  ok('each function exists once', fns.length === 5 && fns.every((f) => f.n === 1), JSON.stringify(fns));
}

report();
