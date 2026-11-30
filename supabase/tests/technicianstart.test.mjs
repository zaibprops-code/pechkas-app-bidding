/**
 * A new technician's start, the inDrive way (A153).
 *
 * What must hold: a technician applies with no sectors (the form no longer
 * asks), while a list from an older copy is still checked; a technician with
 * no sectors covers all of Islamabad wherever a rule used to read his
 * sectors (a job with no pin, Ask again, risky work, opening a sector); one
 * with sectors is still held to them there; has_home_area() says whether he
 * has one, for himself only; the photo can be uploaded before the
 * application and saved straight after it; and it runs twice.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();

const KAMRAN = 'c5111111-1111-4111-8111-111111111111';
const OLD = 'c5222222-2222-4222-8222-222222222222';
const SARA = 'c5333333-3333-4333-8333-333333333333';
for (const [id, phone] of [[KAMRAN, '923001111180'], [OLD, '923002222280'], [SARA, '923003333380']]) {
  await setup(`INSERT INTO auth.users (id, phone) VALUES ($1, $2)`, [id, phone]);
}

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return r.error ? { error: r.error } : r.rows[0] ? Object.values(r.rows[0])[0] : undefined;
}
const APPLY = `SELECT public.apply_as_pro($1, $2::text[], $3::int, $4::text[], $5)`;
// Built at run time, so nothing CNIC-shaped sits in this file (foundations.test.mjs checks).
const FAKE_CNIC = ['61101', '1234567', '1'].join('-');

// =============================================================================
heading('Applying with no sectors');
ok('he picks technician with his first name', (await call(KAMRAN, `SELECT public.start_as('pro', 'Kamran')`))?.ok === true);
const r1 = await call(KAMRAN, APPLY, ['Kamran Iqbal', ['plumber', 'tank'], 6, [], null]);
ok('the application goes in with no sectors', r1?.ok === true && r1.status === 'applied', JSON.stringify(r1));
ok('and is kept with an empty list', (await setup(`SELECT cardinality(sectors) AS n FROM public.pros WHERE id = $1`, [KAMRAN])).rows[0].n === 0);
ok('an older copy may still send sectors', (await call(OLD, `SELECT public.start_as('pro', 'Nadeem')`))?.ok === true
  && (await call(OLD, APPLY, ['Nadeem Shah', ['ac'], 3, ['F-11'], null]))?.ok === true);
ok('but an area not on the list is still refused', (await call(OLD, APPLY, ['Nadeem Shah', ['ac'], 3, ['Atlantis'], null]))?.field === 'sectors');
ok('a CNIC in his name is refused, without "in person"', (await call(KAMRAN, APPLY, [`Kamran ${FAKE_CNIC}`, ['plumber'], 6, [], null]))?.why === 'Please do not write your CNIC number here.');

// =============================================================================
heading('His photo, taken in the form, saved straight after');
await as('authenticated', KAMRAN, `INSERT INTO storage.objects (bucket_id, name) VALUES ('job-media', $1)`, [`${KAMRAN}/face.jpg`]);
ok('set_my_face works once the application is in', (await call(KAMRAN, `SELECT public.set_my_face($1)`, [`${KAMRAN}/face.jpg`]))?.ok === true);

// =============================================================================
heading('No sectors means all of Islamabad');
ok('pro_covers: empty covers every sector', (await setup(`SELECT public.pro_covers('{}'::text[], 'G-13') AS v`)).rows[0].v === true);
ok('pro_covers: a list covers only its own', (await setup(`SELECT public.pro_covers('{F-11}'::text[], 'G-13') AS v`)).rows[0].v === false);
await setup(`UPDATE public.pros SET status = 'approved' WHERE id IN ($1, $2)`, [KAMRAN, OLD]);
await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'customer', 'Sara')`, [SARA]);
const job = (await setup(`INSERT INTO public.jobs (customer_id, trade, title, offered_paisa, when_kind, when_part, sector, street, house, status)
  VALUES ($1, 'ac', 'AC not cooling', 150000, 'today', NULL, 'G-13', 'Street 1', 'House 2', 'open') RETURNING id`, [SARA])).rows[0].id;
ok('a job with no pin reaches the man with no sectors', (await setup(`SELECT public.within_reach($1, $2) AS v`, [job, KAMRAN])).rows[0].v === true);
ok('and not the man whose sectors do not include it', (await setup(`SELECT public.within_reach($1, $2) AS v`, [job, OLD])).rows[0].v === false);
ok('the office may open a sector once a man with no sectors is approved', (await setup(
  `SELECT EXISTS (SELECT 1 FROM public.pros r WHERE r.status = 'approved' AND public.pro_covers(r.sectors, 'I-8')) AS v`)).rows[0].v === true);

// =============================================================================
heading('His home area');
ok('none yet', (await call(KAMRAN, `SELECT public.has_home_area()`)) === false);
ok('he sets it', (await call(KAMRAN, `SELECT public.set_home_area(33.68, 72.99)`))?.ok === true);
ok('now he has one', (await call(KAMRAN, `SELECT public.has_home_area()`)) === true);
ok('a customer has none, and learns nothing of his', (await call(SARA, `SELECT public.has_home_area()`)) === false);
ok('nobody signed out can ask', (await as('anon', null, `SELECT public.has_home_area()`)).error != null);

// =============================================================================
heading('Is the identity check on?');
ok('off by default, and he may ask', (await call(KAMRAN, `SELECT public.identity_service_on()`)) === false);
ok('nobody signed out can ask', (await as('anon', null, `SELECT public.identity_service_on()`)).error != null);

// =============================================================================
heading('It runs twice');
try {
  await db.exec(await readFile(join(MIGRATIONS, '20261226000000_technician_start.sql'), 'utf8'));
  ok('the migration runs a second time', true);
} catch (e) {
  ok('the migration runs a second time', false, e.message);
}

report();
