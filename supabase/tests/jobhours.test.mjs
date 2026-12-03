/**
 * The hours jobs run are the office's to set (A168, migration 076_job_hours).
 *
 * What must hold: the two hours start at 7am and 10pm; the office may move the start
 * between 5am and 10am and the end between 8pm and 11pm, and no further; nobody else may;
 * every change is written down; a moved hour moves every rule that reads it — when a
 * night job goes out, when the night began, the hour from which a new job is for the
 * next morning, the sentence that refuses a third night job; a job already waiting for
 * the morning keeps the time it was given; every signed-in phone can read the hours, and
 * nobody who is not signed in; and the file runs twice without undoing the office's choice.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, denied, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();
await setup(`UPDATE public.settings SET value = 1 WHERE key = 'night_hold'`);

const AYESHA = 'c7611111-1111-4111-8111-111111111111';
const OWNER = 'c7655555-5555-4555-8555-555555555555';
for (const [id, phone, name] of [[AYESHA, '923001111176', 'Ayesha'], [OWNER, '923005555576', 'Owner']]) {
  await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, $2)`, [id, phone]);
  await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'customer', $2)`, [id, name]);
}
await setup(`INSERT INTO public.staff (id, name, role, active) VALUES ($1, 'Owner', 'owner', true)`, [OWNER]);
// A technician in her trade and sector, so her kind of job is open there.
const BILAL = 'c7633333-3333-4333-8333-333333333333';
await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, '923003333376')`, [BILAL]);
await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'pro', 'Bilal')`, [BILAL]);
await setup(`INSERT INTO public.pros (id, full_name, trades, years, sectors, status) VALUES ($1, 'Bilal Ahmed', '{ac}', 6, '{F-11}', 'approved')`, [BILAL]);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return r.rows[0] ? Object.values(r.rows[0])[0] : undefined;
}
const set = (key, value) => call(OWNER, `SELECT public.admin_set_setting($1, $2)`, [key, value]);
const hours = () => call(AYESHA, `SELECT public.day_hours()`);
const pk = (local) => setup(`SELECT ($1::timestamp AT TIME ZONE 'Asia/Karachi') AS t`, [local]).then((r) => r.rows[0].t);
const asPk = async (t) => (await setup(`SELECT to_char($1::timestamptz AT TIME ZONE 'Asia/Karachi', 'YYYY-MM-DD HH24:MI') AS s`, [t])).rows[0].s;
const outOf = async (local) => asPk((await setup(`SELECT public.out_at($1) AS t`, [await pk(local)])).rows[0].t);
const beganOf = async (local) => {
  const t = (await setup(`SELECT public.night_began($1) AS t`, [await pk(local)])).rows[0].t;
  return t === null ? null : asPk(t);
};

// =============================================================================
heading('As built: 7am to 10pm');
{
  const h = await hours();
  ok('a signed-in phone reads the hours', h?.opens === 7 && h?.closes === 22 && h?.last_post === 21, JSON.stringify(h));
  ok('exactly those three things', Object.keys(h ?? {}).sort().join() === 'closes,last_post,opens');
  denied('somebody not signed in cannot read them', await as('anon', null, `SELECT public.day_hours()`));
  ok('posted at 10:30pm, it goes out at 7am', (await outOf('2026-12-01 22:30')) === '2026-12-02 07:00');
}

// =============================================================================
heading('The office may change them, within a range');
{
  ok('a customer cannot', (await call(AYESHA, `SELECT public.admin_set_setting('day_opens_hour', 8)`))?.ok === false);
  ok('the start cannot be before 5am', (await set('day_opens_hour', 4))?.ok === false);
  ok('nor after 10am', (await set('day_opens_hour', 11))?.ok === false);
  ok('the end cannot be before 8pm', (await set('day_closes_hour', 19))?.ok === false);
  ok('nor after 11pm', (await set('day_closes_hour', 24))?.ok === false);
  ok('nothing moved on a refusal', JSON.stringify(await hours()) === JSON.stringify({ opens: 7, closes: 22, last_post: 21 }));

  const r1 = await set('day_opens_hour', 8);
  const r2 = await set('day_closes_hour', 23);
  ok('the start moves to 8am', r1?.ok === true, JSON.stringify(r1));
  ok('the end moves to 11pm', r2?.ok === true, JSON.stringify(r2));
  const h = await hours();
  ok('every phone reads the new hours', h?.opens === 8 && h?.closes === 23, JSON.stringify(h));
  ok('a new job is for the next morning from one hour before the end, by itself', h?.last_post === 22);
  const { rows } = await setup(`SELECT key, old_value, new_value, by_name FROM public.setting_changes
    WHERE key IN ('day_opens_hour', 'day_closes_hour') ORDER BY key`);
  ok('each change is written down, with who made it',
    rows.length === 2 && rows[0].key === 'day_closes_hour' && Number(rows[0].old_value) === 22 && Number(rows[0].new_value) === 23
    && rows[1].key === 'day_opens_hour' && Number(rows[1].old_value) === 7 && Number(rows[1].new_value) === 8
    && rows.every((x) => x.by_name === 'Owner'), JSON.stringify(rows));
}

// =============================================================================
heading('Every rule follows the new hours (8am to 11pm)');
{
  ok('posted at 9:30pm, it now goes out at once', (await outOf('2026-12-01 21:30')) === '2026-12-01 21:30');
  ok('posted at 10pm sharp, it goes out at 8am the next morning', (await outOf('2026-12-01 22:00')) === '2026-12-02 08:00');
  ok('posted at 7:30am, it waits for 8am', (await outOf('2026-12-02 07:30')) === '2026-12-02 08:00');
  ok('posted at 8am, at once', (await outOf('2026-12-02 08:00')) === '2026-12-02 08:00');
  ok('the night began at 10pm', (await beganOf('2026-12-02 03:00')) === '2026-12-01 22:00');
  ok('9:30pm is no longer night', (await beganOf('2026-12-01 21:30')) === null);
  ok('the day opens at 8am', (await asPk((await setup(`SELECT public.day_open_at('2026-12-02'::date) AS t`)).rows[0].t)) === '2026-12-02 08:00');
  ok('a job nobody took closes at 11pm', (await setup(`SELECT public.day_closes_hour() AS h`)).rows[0].h === 23);

  // The sentence that refuses a third night job names the hour jobs start.
  await setup(`UPDATE public.settings SET value = 0 WHERE key = 'max_night_posts'`);
  const why = (await setup(`SELECT public.night_cap_why($1, $2) AS w`, [AYESHA, await pk('2026-12-02 03:00')])).rows[0].w;
  ok('the night refusal says the new hour', /go out at 8am/.test(why ?? '') && !/7am/.test(why ?? ''), why);
  await setup(`UPDATE public.settings SET value = 2 WHERE key = 'max_night_posts'`);
}

// =============================================================================
heading('A job already waiting keeps its time');
{
  await set('day_opens_hour', 7);
  // Posted by day (with the hold off, so the hour this test runs at does not matter), then
  // its announcement is moved to 3am tomorrow: held for 7am tomorrow.
  await setup(`UPDATE public.settings SET value = 0 WHERE key = 'night_hold'`);
  const day = (await setup(`SELECT CASE WHEN extract(hour FROM now() AT TIME ZONE 'Asia/Karachi') < public.last_post_hour()
    THEN (now() AT TIME ZONE 'Asia/Karachi')::date ELSE (now() AT TIME ZONE 'Asia/Karachi')::date + 1 END::text AS d`)).rows[0].d;
  const posted = await call(AYESHA, `SELECT public.post_job(p_trade => 'ac', p_job_type => NULL, p_description => 'AC not cooling at all',
    p_offer_paisa => 150000, p_when_kind => 'today', p_when_part => NULL, p_sector => 'F-11', p_street => 'Street 34', p_house => 'House 12',
    p_lat => 33.68, p_lng => 72.99, p_media => '[]'::jsonb, p_when_date => $1::date, p_when_from => NULL)`, [day]);
  ok('a job is posted', posted?.ok === true, JSON.stringify(posted));
  await setup(`UPDATE public.settings SET value = 1 WHERE key = 'night_hold'`);
  const job = (await setup(`UPDATE public.jobs
    SET announced_at = (((now() AT TIME ZONE 'Asia/Karachi')::date + 1) + time '03:00') AT TIME ZONE 'Asia/Karachi'
    WHERE id = $1 RETURNING id, held_until`, [posted.id])).rows[0];
  const before = await asPk(job.held_until);
  ok('held for 7am', before.endsWith(' 07:00'), before);
  await set('day_opens_hour', 9);
  await setup(`UPDATE public.jobs SET title = 'The same job' WHERE id = $1`, [job.id]);
  const after = await asPk((await setup(`SELECT held_until FROM public.jobs WHERE id = $1`, [job.id])).rows[0].held_until);
  ok('the start moved to 9am, and this job still goes out at 7am', after === before, `${before} → ${after}`);
  ok('a job announced now waits for 9am', (await outOf('2026-12-02 03:00')) === '2026-12-02 09:00');
}

// =============================================================================
heading('How an hour is said');
{
  const say = async (h) => (await setup(`SELECT public.hour_text($1::integer) AS t`, [h])).rows[0].t;
  ok('7 is 7am', (await say(7)) === '7am');
  ok('22 is 10pm', (await say(22)) === '10pm');
  ok('12 is 12pm and 0 is 12am', (await say(12)) === '12pm' && (await say(0)) === '12am');
  denied('the phone cannot call it', await as('authenticated', AYESHA, `SELECT public.hour_text(7)`));
}

// =============================================================================
heading('Running twice');
{
  const sql = await readFile(join(MIGRATIONS, '076_job_hours.sql'), 'utf8');
  await db.exec(sql);
  const h = await hours();
  ok('the file runs again and leaves the hours the office chose', h?.opens === 9 && h?.closes === 23, JSON.stringify(h));
  await db.exec(await readFile(join(MIGRATIONS, '050_late_from_minutes.sql'), 'utf8'));
  ok('and the older file no longer locks them again', (await set('day_opens_hour', 7))?.ok === true && (await set('day_closes_hour', 22))?.ok === true);
}

report();
