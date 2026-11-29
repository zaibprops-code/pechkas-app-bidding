/**
 * Once she has chosen him (A151).
 *
 * What must hold: a technician's payment account is his own, a real Pakistani mobile
 * number, JazzCash or Easypaisa; a customer sees it only for a job of hers he is doing
 * (or did in the last day), never while it is open, never for somebody else's job;
 * "I'm coming to the door" works only at the door, only for her own job, and tells him
 * once; coming_info() gives the offer she chose, his record, and nothing to anybody else;
 * and it runs twice.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();

const SARA = 'ba111111-1111-4111-8111-111111111111';
const HINA = 'ba222222-2222-4222-8222-222222222222';
const BILAL = 'ba333333-3333-4333-8333-333333333333';
for (const [id, phone, role, name] of [
  [SARA, '923001111170', 'customer', 'Sara'],
  [HINA, '923002222270', 'customer', 'Hina'],
  [BILAL, '923003333370', 'pro', 'Bilal'],
]) {
  await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, $2)`, [id, phone]);
  await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, $2, $3)`, [id, role, name]);
}
await setup(`INSERT INTO public.pros (id, full_name, trades, years, sectors, status) VALUES ($1, 'Bilal Ahmed', '{ac}', 6, '{F-11}', 'approved')`, [BILAL]);
await setup(`UPDATE public.pros SET online = true, last_seen_at = now() WHERE id = $1`, [BILAL]);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return r.error ? { error: r.error } : r.rows[0] ? Object.values(r.rows[0])[0] : undefined;
}
const token = (name) => `ExponentPushToken[${name.padEnd(22, 'x')}]`;
await call(BILAL, `SELECT public.save_push_token($1, 'android', 'en')`, [token('bilal-cm')]);
let seen = (await setup(`SELECT coalesce(max(id), 0)::int AS n FROM net.sent`)).rows[0].n;
async function sentSince() {
  const { rows } = await setup(`SELECT id, body FROM net.sent WHERE id > $1 ORDER BY id`, [seen]);
  if (rows.length) seen = rows[rows.length - 1].id;
  return rows.flatMap((r) => r.body);
}

// =============================================================================
heading('His payment account');
ok('a customer cannot set one', (await call(SARA, `SELECT public.set_pay_account('jazzcash', '03001234567')`))?.ok === false);
ok('JazzCash or Easypaisa only', (await call(BILAL, `SELECT public.set_pay_account('bank', '03001234567')`))?.field === 'pay_method');
ok('a real mobile number only', (await call(BILAL, `SELECT public.set_pay_account('jazzcash', '12345')`))?.field === 'pay_number');
const set = await call(BILAL, `SELECT public.set_pay_account('jazzcash', '0300 123 4567')`);
ok('he sets his JazzCash number, kept as 92…', set?.ok === true && set.number === '923001234567', JSON.stringify(set));
ok('he reads it back', (await call(BILAL, `SELECT public.my_pay_account()`))?.number === '923001234567');
ok('nobody can read the column directly', (await as('authenticated', SARA, `SELECT pay_number FROM public.pros`)).rows.length === 0);

// =============================================================================
heading('She sees it only for the job he is doing for her');
const day = (await setup(`SELECT ((now() AT TIME ZONE 'Asia/Karachi')::date + 1)::text AS d`)).rows[0].d;
const POST = `SELECT public.post_job(p_trade => 'ac', p_job_type => NULL, p_description => 'AC not cooling at all', p_offer_paisa => 150000,
  p_when_kind => 'today', p_when_part => NULL, p_sector => 'F-11', p_street => 'Street 34', p_house => 'House 12',
  p_lat => 33.68, p_lng => 72.99, p_media => '[]'::jsonb, p_when_date => $1::date, p_when_from => NULL)`;
const posted = await call(SARA, POST, [day]);
ok('Sara posts a job', posted?.ok === true, JSON.stringify(posted));
const J = posted.id;
ok('while it is open there is nothing to show', (await call(SARA, `SELECT public.coming_info($1)`, [J])) == null);
ok('he offers', (await call(BILAL, `SELECT public.make_offer($1::uuid, 150000::bigint, NULL::bigint)`, [J]))?.ok === true);
const offer = (await setup(`SELECT id FROM public.offers WHERE job_id = $1`, [J])).rows[0].id;
ok('she chooses him', (await call(SARA, `SELECT public.choose_offer($1)`, [offer]))?.ok === true);
const info = await call(SARA, `SELECT public.coming_info($1)`, [J]);
ok('now she sees his number, JazzCash, and his name', info?.pay?.number === '923001234567' && info.pay.method === 'jazzcash' && info.pay.name === 'Bilal Ahmed', JSON.stringify(info));
ok('and the offer she chose, to open his profile', info?.offer_id === offer);
ok('his record: jobs done, and no rating yet (New)', info?.jobs_done === 0 && info?.rating === null);
ok('Hina sees nothing of Sara\'s job', (await call(HINA, `SELECT public.coming_info($1)`, [J])) == null);
ok('he cannot ask it either', (await call(BILAL, `SELECT public.coming_info($1)`, [J])) == null);

// =============================================================================
heading('"I\'m coming to the door"');
await sentSince();
ok('not before he arrives', (await call(SARA, `SELECT public.customer_coming($1)`, [J]))?.ok === false);
await setup(`UPDATE public.jobs SET stage = 'arrived', arrived_at = now() WHERE id = $1`, [J]);
ok('Hina cannot say it for Sara', (await call(HINA, `SELECT public.customer_coming($1)`, [J]))?.ok === false);
const c1 = await call(SARA, `SELECT public.customer_coming($1)`, [J]);
ok('at the door she says it', c1?.ok === true, JSON.stringify(c1));
let told = await sentSince();
const msg = told.find((m) => m.to === token('bilal-cm'));
ok('he is told, with her first name and the job number only', msg?.title === 'Sara is coming to the door' && /PK-/.test(msg?.body ?? '') && !/Street|House/.test(msg?.body ?? ''), JSON.stringify(told));
ok('the screen remembers it', (await call(SARA, `SELECT public.coming_info($1)`, [J]))?.coming_at != null);
await call(SARA, `SELECT public.customer_coming($1)`, [J]);
ok('a second tap tells him nothing more', (await sentSince()).length === 0);

// =============================================================================
heading('The chat: a number to ring while the job is on');
const chatS = await call(SARA, `SELECT public.job_chat($1)`, [J]);
ok('she gets his number, and his trade', chatS?.other_phone === '923003333370' && chatS?.trade, JSON.stringify(chatS));
ok('he gets hers', (await call(BILAL, `SELECT public.job_chat($1)`, [J]))?.other_phone === '923001111170');
ok('Hina gets nothing', (await call(HINA, `SELECT public.job_chat($1)`, [J]))?.ok === false);

// =============================================================================
heading('After the job');
await setup(`UPDATE public.jobs SET status = 'done', stage = NULL, updated_at = now() WHERE id = $1`, [J]);
ok('done today: she still sees where to pay him', (await call(SARA, `SELECT public.coming_info($1)`, [J]))?.pay?.number === '923001234567');
await setup(`UPDATE public.jobs SET updated_at = now() - interval '2 days' WHERE id = $1`, [J]);
ok('two days later: no longer', (await call(SARA, `SELECT public.coming_info($1)`, [J]))?.pay == null);
ok('he takes it away', (await call(BILAL, `SELECT public.set_pay_account(NULL, '')`))?.ok === true
  && (await call(BILAL, `SELECT public.my_pay_account()`))?.number == null);

// =============================================================================
heading('It runs twice');
try {
  await db.exec(await readFile(join(MIGRATIONS, '20261225000000_coming_screens.sql'), 'utf8'));
  ok('the migration runs a second time', true);
} catch (e) {
  ok('the migration runs a second time', false, e.message);
}

report();
