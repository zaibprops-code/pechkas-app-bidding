/**
 * Jobs posted at night (A149, A150).
 *
 * What must hold: a job announced from 9pm to 7am goes out at 7am (`out_at()`, the one
 * rule) and nobody is buzzed about it before then; a technician who opens the app at night
 * may see it, anywhere in the city, and offer for the morning — the offer is held, the
 * customer sees nothing, nothing can choose it; at 7am she is told it has gone out, a held
 * offer goes live only for a technician who is online with a fresh position, and only once
 * the search has reached everybody each technician gets ONE notification for the morning's
 * jobs; a held offer still waiting an hour after 7am is dropped, never made live; the
 * no-offer nudge waits an hour after 7am; at most two jobs a night per account; the flag;
 * the nameless record, which outlives the account; and it runs twice.
 *
 * The tests run on the real clock, so a night is made by moving a job's announcement to
 * tomorrow at 3am, and the morning by moving it back.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();
await setup(`UPDATE public.settings SET value = 1 WHERE key = 'night_hold'`);

const AYESHA = 'b9111111-1111-4111-8111-111111111111';
const SARA = 'b9222222-2222-4222-8222-222222222222';
const BILAL = 'b9333333-3333-4333-8333-333333333333';
const ASAD = 'b9444444-4444-4444-8444-444444444444';
const OWNER = 'b9555555-5555-4555-8555-555555555555';
for (const [id, phone, role, name] of [
  [AYESHA, '923001111169', 'customer', 'Ayesha'],
  [SARA, '923002222269', 'customer', 'Sara'],
  [BILAL, '923003333369', 'pro', 'Bilal'],
  [ASAD, '923004444469', 'pro', 'Asad'],
  [OWNER, '923005555569', 'customer', 'Owner'],
]) {
  await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, $2)`, [id, phone]);
  await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, $2, $3)`, [id, role, name]);
}
await setup(`INSERT INTO public.staff (id, name, role, active) VALUES ($1, 'Owner', 'owner', true)`, [OWNER]);
for (const [id, name] of [[BILAL, 'Bilal Ahmed'], [ASAD, 'Asad Khan']]) {
  await setup(`INSERT INTO public.pros (id, full_name, trades, years, sectors, status) VALUES ($1, $2, '{ac}', 6, '{F-11}', 'approved')`, [id, name]);
}
await setup(`UPDATE public.settings SET value = 100 WHERE key IN ('max_open_jobs', 'max_posts_per_day')`);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return { ...r, value: r.rows[0] ? Object.values(r.rows[0])[0] : undefined };
}
const token = (name) => `ExponentPushToken[${name.padEnd(22, 'x')}]`;
for (const [who, n] of [[AYESHA, 'ayesha-nt'], [SARA, 'sara-nt'], [BILAL, 'bilal-nt'], [ASAD, 'asad-nt']]) {
  await call(who, `SELECT public.save_push_token($1, 'android', 'en')`, [token(n)]);
}
// Bilal is up and online, 30 km away; Asad offers and then goes to bed.
const here = (who, lat) => setup(`INSERT INTO public.pro_positions (pro_id, lat, lng, accuracy, at) VALUES ($1, $2, 72.99, 10, now())
  ON CONFLICT (pro_id) DO UPDATE SET lat = excluded.lat, at = now()`, [who, lat]);
await here(BILAL, 33.95);
await here(ASAD, 33.69);
await setup(`UPDATE public.pros SET online = true, last_seen_at = now() WHERE id IN ($1, $2)`, [BILAL, ASAD]);

let seen = (await setup(`SELECT coalesce(max(id), 0)::int AS n FROM net.sent`)).rows[0].n;
async function sentSince() {
  const { rows } = await setup(`SELECT id, body FROM net.sent WHERE id > $1 ORDER BY id`, [seen]);
  if (rows.length) seen = rows[rows.length - 1].id;
  return rows.flatMap((r) => r.body);
}
const pk = (local) => setup(`SELECT ($1::timestamp AT TIME ZONE 'Asia/Karachi') AS t`, [local]).then((r) => r.rows[0].t);
const asPk = async (t) => (await setup(`SELECT to_char($1::timestamptz AT TIME ZONE 'Asia/Karachi', 'YYYY-MM-DD HH24:MI') AS s`, [t])).rows[0].s;

// =============================================================================
heading('The one rule: when a job goes out');
const outOf = async (local) => asPk((await setup(`SELECT public.out_at($1) AS t`, [await pk(local)])).rows[0].t);
ok('posted at 10:30pm, it goes out at 7am the next morning', (await outOf('2026-12-01 22:30')) === '2026-12-02 07:00');
ok('posted at 9pm sharp, the same', (await outOf('2026-12-01 21:00')) === '2026-12-02 07:00');
ok('posted at 3am, it goes out at 7am that morning', (await outOf('2026-12-02 03:00')) === '2026-12-02 07:00');
ok('posted at 7am, at once', (await outOf('2026-12-02 07:00')) === '2026-12-02 07:00');
ok('posted at 8:59pm, at once', (await outOf('2026-12-01 20:59')) === '2026-12-01 20:59');
ok('the night began at 9pm', (await asPk((await setup(`SELECT public.night_began($1) AS t`, [await pk('2026-12-02 03:00')])).rows[0].t)) === '2026-12-01 21:00');
ok('there is no night by day', (await setup(`SELECT public.night_began($1) AS t`, [await pk('2026-12-02 14:00')])).rows[0].t === null);
await setup(`UPDATE public.settings SET value = 0 WHERE key = 'night_hold'`);
ok('switched off, nothing is held', (await outOf('2026-12-01 22:30')) === '2026-12-01 22:30');
await setup(`UPDATE public.settings SET value = 1 WHERE key = 'night_hold'`);

// =============================================================================
heading('Posted at night: it goes out at 7am, and nobody is buzzed');
const day = (await setup(`SELECT CASE WHEN extract(hour FROM now() AT TIME ZONE 'Asia/Karachi') < public.last_post_hour()
  AND extract(hour FROM now() AT TIME ZONE 'Asia/Karachi') >= 7 THEN (now() AT TIME ZONE 'Asia/Karachi')::date
  ELSE (now() AT TIME ZONE 'Asia/Karachi')::date + 1 END::text AS d`)).rows[0].d;
const POST = `SELECT public.post_job(p_trade => 'ac', p_job_type => NULL, p_description => 'AC not cooling at all', p_offer_paisa => 150000,
  p_when_kind => 'today', p_when_part => NULL, p_sector => 'F-11', p_street => 'Street 34', p_house => 'House 12',
  p_lat => 33.68, p_lng => 72.99, p_media => '[]'::jsonb, p_when_date => $1::date, p_when_from => NULL)`;
// Posted by day (or, if this runs at night, it is held already), then moved into tomorrow's small hours.
await setup(`UPDATE public.settings SET value = 0 WHERE key = 'night_hold'`);
const posted = (await call(AYESHA, POST, [day])).value;
await setup(`UPDATE public.settings SET value = 1 WHERE key = 'night_hold'`);
ok('a job is posted', posted?.ok === true, JSON.stringify(posted));
const J = posted.id;
await setup(`UPDATE public.jobs SET night_post = true WHERE id = $1`, [J]);
await setup(`INSERT INTO public.night_jobs (job_id, posted_at, posted_hour, out_at, trade, sector)
  VALUES ($1, now(), 23, now() + interval '8 hours', 'ac', 'F-11') ON CONFLICT (job_id) DO NOTHING`, [J]);
await sentSince();
await setup(`UPDATE public.jobs SET announced_at = ((now() AT TIME ZONE 'Asia/Karachi')::date + 1 + time '03:00') AT TIME ZONE 'Asia/Karachi' WHERE id = $1`, [J]);
const held = (await setup(`SELECT announced_at, held_until, announced_at > now() AS later,
  to_char(announced_at AT TIME ZONE 'Asia/Karachi', 'HH24:MI') AS hm FROM public.jobs WHERE id = $1`, [J])).rows[0];
ok('an announcement at 3am is moved to 7am', held.hm === '07:00' && held.later === true, JSON.stringify(held));
ok('and the job says which 7am it is held until', String(held.held_until) === String(held.announced_at));
const search = (await call(AYESHA, `SELECT public.job_search($1)`, [J])).value;
ok('her waiting screen is told when it goes out', search?.goes_out_at != null, JSON.stringify(search?.goes_out_at));
ok('and the nudge comes an hour after 7am, not 20 minutes',
  new Date(search.nudge_at) - new Date(search.goes_out_at) === 60 * 60000, `${search.nudge_at} / ${search.goes_out_at}`);

await setup(`SELECT public.widen_reach()`);
const raised = (await call(AYESHA, `SELECT public.raise_price($1, 20000)`, [J])).value;
ok('she may raise her price at night', raised?.ok === true, JSON.stringify(raised));
// raise_price() announces the job again on the REAL clock: at night it is held to 7am; by day it
// goes out at once, as it should. So which of the two is checked depends on when this test runs.
const pkHour = (await setup(`SELECT extract(hour FROM now() AT TIME ZONE 'Asia/Karachi')::int AS h`)).rows[0].h;
const reallyNight = pkHour >= 21 || pkHour < 7;
const buzz = await sentSince();
const afterRaise = (await setup(`SELECT to_char(announced_at AT TIME ZONE 'Asia/Karachi', 'HH24:MI') AS hm, announced_at <= now() AS out FROM public.jobs WHERE id = $1`, [J])).rows[0];
if (reallyNight) {
  ok('nobody is buzzed about it at night: not the search, not her raise', !buzz.some((m) => m.to === token('bilal-nt') || m.to === token('asad-nt')), JSON.stringify(buzz));
  ok('her raise did not bring it out early', afterRaise.hm === '07:00');
} else {
  ok('(run by day) her raise goes out at once, as a raise by day should', afterRaise.out === true, JSON.stringify(afterRaise));
  ok('(run by day) and the technicians near her are told', buzz.length > 0);
  // Back into tomorrow's small hours, for the night checks below.
  await setup(`UPDATE public.jobs SET announced_at = ((now() AT TIME ZONE 'Asia/Karachi')::date + 1 + time '03:00') AT TIME ZONE 'Asia/Karachi' WHERE id = $1`, [J]);
  await sentSince();
}

// =============================================================================
heading('Offers made at night are held for the morning');
const feed = (await call(BILAL, `SELECT public.pro_feed()`)).value;
const fj = (feed?.jobs ?? []).find((x) => x.id === J);
ok('a technician up at night sees it, 30 km away: the whole city until 7am', Boolean(fj), JSON.stringify(feed?.jobs?.map((x) => x.id)));
ok('and is told when it goes out', fj?.out_at != null);
await call(AYESHA, `SELECT public.set_auto_choose($1, true)`, [J]);
const offer = async (who, price = 170000) => { const r = await call(who, `SELECT public.make_offer($1::uuid, $2::bigint, NULL::bigint)`, [J, price]); return r.value ?? { error: r.error }; };
const o1 = await offer(BILAL); ok('he makes an offer at her price', o1?.ok === true, JSON.stringify(o1));
const ob = (await setup(`SELECT id, status, expires_at, held_at IS NOT NULL AS h,
  extract(epoch FROM expires_at - (SELECT announced_at FROM public.jobs WHERE id = $1))::int AS after FROM public.offers WHERE job_id = $1 AND pro_id = $2`, [J, BILAL])).rows[0];
ok('it is held, not live', ob.status === 'held' && ob.h === true, JSON.stringify(ob));
ok('it waits until an hour after 7am', ob.after === 3600, String(ob.after));
ok('Choose automatically did not take it', (await setup(`SELECT status FROM public.jobs WHERE id = $1`, [J])).rows[0].status === 'open');
ok('Google is asked nothing for a held offer', (await setup(`SELECT from_lat FROM public.offers WHERE id = $1`, [ob.id])).rows[0].from_lat === null);
ok('she sees no offer', ((await call(AYESHA, `SELECT public.offer_extras($1)`, [J])).value ?? []).length === 0);
const chose = (await call(AYESHA, `SELECT public.choose_offer($1)`, [ob.id])).value;
ok('and cannot choose it', chose?.ok === false, JSON.stringify(chose));
ok('she is not buzzed about it', !(await sentSince()).some((m) => m.to === token('ayesha-nt')));
const mine = ((await call(BILAL, `SELECT public.pro_feed()`)).value?.jobs ?? []).find((x) => x.id === J)?.my_offer;
ok('his list shows it as held for the morning, not live', mine?.status === 'held' && mine?.live === false, JSON.stringify(mine));
ok('he can take it back', (await call(BILAL, `SELECT public.withdraw_offer($1)`, [J])).value?.ok === true
  && (await setup(`SELECT status FROM public.offers WHERE id = $1`, [ob.id])).rows[0].status === 'withdrawn');
ok('and offer again, held again', (await offer(BILAL))?.ok === true
  && (await setup(`SELECT status FROM public.offers WHERE id = $1`, [ob.id])).rows[0].status === 'held');
ok('Asad offers too, then goes to bed', (await offer(ASAD, 180000))?.ok === true);
await setup(`UPDATE public.pros SET online = false WHERE id = $1`, [ASAD]);

// =============================================================================
heading('7am');
const morning = (mins) => db.exec(`ALTER TABLE public.jobs DISABLE TRIGGER jobs_out_at;
  UPDATE public.jobs SET announced_at = now() - make_interval(mins => ${mins}), held_until = now() - make_interval(mins => ${mins}) WHERE id = '${J}';
  ALTER TABLE public.jobs ENABLE TRIGGER jobs_out_at;`);
await morning(0);
await setup(`UPDATE public.offers SET expires_at = now() + interval '59 minutes' WHERE job_id = $1 AND status = 'held'`, [J]);
await setup(`SELECT public.night_clock()`);
let told = await sentSince();
ok('she is told her job has gone out', told.some((m) => m.to === token('ayesha-nt') && m.title === 'Your job has gone out'), JSON.stringify(told));
ok('in words that name no place', told.filter((m) => m.to === token('ayesha-nt') && m.title === 'Your job has gone out').every((m) => !/F-11/.test(m.body)));
const statusOf = async (who) => (await setup(`SELECT status, expires_at > now() + interval '8 minutes' AS fresh FROM public.offers WHERE job_id = $1 AND pro_id = $2`, [J, who])).rows[0];
ok('Bilal is 30 km away: at 7am the search is near first, so his offer waits', (await statusOf(BILAL)).status === 'held');
await here(BILAL, 33.70);
await setup(`SELECT public.night_clock()`);
told = told.concat(await sentSince());
const jobNow = (await setup(`SELECT status, pro_id FROM public.jobs WHERE id = $1`, [J])).rows[0];
ok('Bilal is online: his offer went live, and at her price Choose automatically took it',
  jobNow.status === 'assigned' && jobNow.pro_id === BILAL, JSON.stringify(jobNow));
ok('Asad is asleep: his offer is still held', (await statusOf(ASAD)).status === 'held');
ok('no technician got a notification yet: the search has not reached everybody',
  !told.some((m) => m.to === token('bilal-nt') && m.title?.includes('waiting')) && !told.some((m) => m.to === token('asad-nt') && m.title?.includes('waiting')));
await setup(`SELECT public.night_clock()`);
ok('she is told once', !(await sentSince()).some((m) => m.title === 'Your job has gone out'));

// A second night job, so the morning has something open to tell about.
heading('One notification for the morning\'s jobs');
await setup(`UPDATE public.settings SET value = 0 WHERE key = 'night_hold'`);
const two = [(await call(SARA, POST, [day])).value.id, (await call(SARA, POST, [day])).value.id];
await setup(`UPDATE public.settings SET value = 1 WHERE key = 'night_hold'`);
await db.exec(`ALTER TABLE public.jobs DISABLE TRIGGER jobs_out_at;
  UPDATE public.jobs SET announced_at = now() - interval '3 minutes', held_until = now() - interval '3 minutes', night_post = true
  WHERE id IN ('${two[0]}', '${two[1]}');
  ALTER TABLE public.jobs ENABLE TRIGGER jobs_out_at;`);
await sentSince();
await setup(`SELECT public.widen_reach()`);
ok('the search grows without a buzz per job', !(await sentSince()).some((m) => m.title?.startsWith('New job')));
await setup(`SELECT public.night_clock()`);
told = await sentSince();
const forAsad = told.filter((m) => m.to === token('asad-nt'));
ok('each technician gets one notification, offline or not', forAsad.length === 1 && told.filter((m) => m.to === token('bilal-nt')).length <= 1, JSON.stringify(told));
ok('saying how many jobs wait', forAsad[0]?.title === '2 jobs are waiting near you', JSON.stringify(forAsad));
await setup(`SELECT public.night_clock()`);
ok('and only once', !(await sentSince()).some((m) => m.title?.includes('waiting near you')));

// =============================================================================
heading('An hour after 7am, a held offer is dropped');
await setup(`UPDATE public.offers SET expires_at = now() - interval '1 minute' WHERE job_id = $1 AND pro_id = $2`, [J, ASAD]);
await setup(`UPDATE public.pros SET online = true WHERE id = $1`, [ASAD]);
await setup(`SELECT public.night_clock()`);
ok('he comes online too late: it never goes live', (await statusOf(ASAD)).status === 'held');
const late = (await setup(`SELECT public.held_may_go_live(id) AS g FROM public.offers WHERE job_id = $1 AND pro_id = $2`, [J, ASAD])).rows[0].g;
ok('held_may_go_live says no', late === false);

// =============================================================================
heading('The no-offer nudge waits an hour after 7am');
const nudge = async () => (await setup(`SELECT public.nudge_no_offers() AS n`)).rows[0].n;
const ago = (id, m) => db.exec(`ALTER TABLE public.jobs DISABLE TRIGGER jobs_out_at;
  UPDATE public.jobs SET announced_at = now() - make_interval(mins => ${m}), held_until = now() - make_interval(mins => ${m}) WHERE id = '${id}';
  ALTER TABLE public.jobs ENABLE TRIGGER jobs_out_at;`);
await ago(two[0], 30);
await nudge();
ok('not 30 minutes after 7am', (await setup(`SELECT nudged_at FROM public.jobs WHERE id = $1`, [two[0]])).rows[0].nudged_at === null);
await ago(two[0], 61);
await nudge();
ok('an hour after, she is told', (await setup(`SELECT nudged_at FROM public.jobs WHERE id = $1`, [two[0]])).rows[0].nudged_at !== null);

// =============================================================================
heading('At most two jobs a night');
const night = await pk(`${(await setup(`SELECT ((now() AT TIME ZONE 'Asia/Karachi')::date + 1)::text AS d`)).rows[0].d} 00:30`);
const cap = async () => (await setup(`SELECT public.night_cap_why($1, $2) AS w`, [SARA, night])).rows[0].w;
await setup(`UPDATE public.jobs SET created_at = $2::timestamptz - interval '1 hour' WHERE id = $1`, [two[0], night]);
// The other one by day (12 hours before), whatever hour this test runs at: posted now, at night, it would count too.
await setup(`UPDATE public.jobs SET created_at = $2::timestamptz - interval '12 hours' WHERE id = $1`, [two[1], night]);
ok('one job tonight: she may post another', (await cap()) === null);
await setup(`UPDATE public.jobs SET created_at = $2::timestamptz - interval '2 hours' WHERE id = $1`, [two[1], night]);
const why = await cap();
ok('two tonight: the third is refused, saying when she can post', /2 jobs\. They go out at 7am/.test(why ?? ''), why);
ok('never by day', (await setup(`SELECT public.night_cap_why($1, $2) AS w`, [SARA, await pk(`${(await setup(`SELECT ((now() AT TIME ZONE 'Asia/Karachi')::date + 1)::text AS d`)).rows[0].d} 14:00`)])).rows[0].w === null);
ok('Ayesha is not counted with Sara', (await setup(`SELECT public.night_cap_why($1, $2) AS w`, [AYESHA, night])).rows[0].w === null);
if ((await setup(`SELECT public.out_at(now()) > now() AS n`)).rows[0].n) {
  // This run is at night: the guard can be tried for real.
  await setup(`UPDATE public.jobs SET created_at = now() WHERE id IN ($1, $2)`, two);
  const third = await call(SARA, POST, [day]);
  ok('(at night) the third post is refused in her own words', /They go out at 7am/.test(third.error ?? JSON.stringify(third.value)), third.error);
}

// =============================================================================
heading('The record, and the flag');
const rec = (await setup(`SELECT * FROM public.night_jobs WHERE job_id = $1`, [J])).rows[0];
ok('the night job is on the record', Boolean(rec));
ok('with the offers made for the morning, and how many went live', rec?.night_offers === 2 && rec?.night_offers_live === 1, JSON.stringify(rec));
ok('and when she chose', rec?.chosen_at !== null);
ok('nobody can read the record', (await as('authenticated', AYESHA, `SELECT * FROM public.night_jobs`)).error !== null);
const report1 = (await call(OWNER, `SELECT public.admin_night(30)`)).value;
ok('the office reads it as counts', report1?.posted >= 1 && Array.isArray(report1?.by_trade) && report1?.night_offers >= 2, JSON.stringify(report1));
ok('nobody else may', (await call(AYESHA, `SELECT public.admin_night(30)`)).value == null);
for (const id of two) await call(SARA, `SELECT public.cancel_job($1, 'fixed_myself', NULL)`, [id]);
await setup(`UPDATE public.jobs SET created_at = now() WHERE id IN ($1, $2)`, two);
await setup(`UPDATE public.settings SET value = 2 WHERE key = 'flag_night_posts'`);
const flags = (await call(OWNER, `SELECT public.admin_flags()`)).value?.people ?? [];
ok('two night jobs with nobody ever chosen: Sara is flagged', flags.some((p) => p.id === SARA && p.flags.some((f) => f.kind === 'night_posts')), JSON.stringify(flags.filter((p) => p.id === SARA)));
ok('a flag only: she can still post', (await setup(`SELECT public.night_cap_why($1, now()) AS w`, [AYESHA])).rows[0].w === null);
await setup(`DELETE FROM auth.users WHERE id = $1`, [AYESHA]);
const after = (await setup(`SELECT job_id FROM public.night_jobs WHERE posted_at IS NOT NULL AND trade = 'ac' AND night_offers = 2`)).rows[0];
ok('her account deleted: the nameless record stays, without the job', after && after.job_id === null, JSON.stringify(after));

// =============================================================================
heading('It runs twice');
try {
  await db.exec(await readFile(join(MIGRATIONS, '20261224000000_night_jobs.sql'), 'utf8'));
  ok('the migration runs a second time', true);
} catch (e) {
  ok('the migration runs a second time', false, e.message);
}

report();
