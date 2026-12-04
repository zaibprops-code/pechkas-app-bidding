/**
 * Pechkas checks a technician's CNIC itself (A171), until there is a budget
 * for the identity company.
 *
 * What must hold: while it is off nothing is asked and nothing can be sent;
 * the owner alone switches it on; a technician sends three pictures of his
 * own, from his own folder, three times a day at most and one at a time; he
 * can never delete them; only the OWNER can open or delete a picture, not
 * other staff, not a customer, not another technician; the owner approves or
 * gives a reason from the list, and the latest decision stands; approved, he
 * may take jobs and is "CNIC checked by Pechkas", never "identity verified";
 * no notification says why or anything on the card; no CNIC number is kept
 * anywhere; new pictures and a deleted account put the old pictures on the
 * list the owner's panel deletes; and the file runs twice.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, denied, heading, migrate, nothing, ok, report, setup } from './harness.mjs';

await migrate();

const KAMRAN = 'c7111111-1111-4111-8111-111111111111';
const NAVEED = 'c7222222-2222-4222-8222-222222222222';
const SARA = 'c7333333-3333-4333-8333-333333333333';
const OWNER = 'c7444444-4444-4444-8444-444444444444';
const CLERK = 'c7555555-5555-4555-8555-555555555555';
const OWNER_PHONE = 'c7666666-6666-4666-8666-666666666666';
for (const [id, phone, email] of [[KAMRAN, '923001111170', null], [NAVEED, '923002222270', null], [SARA, '923003333370', null],
  [OWNER, null, 'owner@example.com'], [CLERK, null, 'clerk@example.com'], [OWNER_PHONE, '923009999970', null]]) {
  await setup(`INSERT INTO auth.users (id, phone, email) VALUES ($1, $2, $3)`, [id, phone, email]);
}
await setup(`SELECT public.make_owner('owner@example.com', 'Zohaib')`);
await setup(`INSERT INTO public.staff (id, name, role, active) VALUES ($1, 'Clerk', 'office', true)`, [CLERK]);
await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'customer', 'Sara'), ($2, 'customer', 'Zohaib')`, [SARA, OWNER_PHONE]);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return r.error ? { error: r.error } : r.rows[0] ? Object.values(r.rows[0])[0] : undefined;
}
const token = (name) => `ExponentPushToken[${name.padEnd(22, 'x')}]`;
for (const [who, name] of [[KAMRAN, 'kamran'], [NAVEED, 'naveed'], [OWNER_PHONE, 'zohaib']]) {
  await call(who, `SELECT public.save_push_token($1, 'android', 'en')`, [token(name)]);
}
await call(OWNER, `SELECT public.admin_set_alert_phone('923009999970')`);
let seen = 0;
const all = [];
async function sent() {
  const { rows } = await setup(`SELECT id, body FROM net.sent WHERE id > $1 ORDER BY id`, [seen]);
  if (rows.length) seen = rows[rows.length - 1].id;
  const m = rows.flatMap((r) => r.body);
  all.push(...m);
  return m;
}
const to = (m, name) => m.filter((x) => x.to === token(name));

const APPLY = `SELECT public.apply_as_pro($1, $2::text[], $3::int, $4::text[], $5)`;
for (const [who, first, full] of [[KAMRAN, 'Kamran', 'Kamran Iqbal'], [NAVEED, 'Naveed', 'Naveed Shah']]) {
  await call(who, `SELECT public.start_as('pro', $1)`, [first]);
  await call(who, APPLY, [full, ['plumber'], 5, [], null]);
  // His face photo is the last step: the app then approves him by its rule (D37), not by hand.
  await as('authenticated', who, `INSERT INTO storage.objects (bucket_id, name) VALUES ('job-media', $1)`, [`${who}/face.jpg`]);
  await call(who, `SELECT public.set_my_face($1)`, [`${who}/face.jpg`]);
}
ok('both technicians are approved by the app\'s rule', (await setup(
  `SELECT count(*)::int AS n FROM public.pros WHERE approved_how = 'rule' AND status = 'approved'`)).rows[0].n === 2);
let files = 0;
/** He takes a picture: an upload into his own folder of the cards bucket. */
async function shot(who, as_ = who) {
  files += 1;
  const name = `${who}/card-${files}.jpg`;
  const r = await as('authenticated', as_, `INSERT INTO storage.objects (bucket_id, name) VALUES ('identity-cards', $1)`, [name]);
  return r.error ? { error: r.error } : name;
}
const three = async (who) => [await shot(who), await shot(who), await shot(who)];
const SEND = `SELECT public.identity_send_cards($1, $2, $3)`;
const DECIDE = `SELECT public.admin_decide_cards($1, $2, $3, $4)`;
const waiting = async () => (await call(OWNER, `SELECT public.admin_identity_cards()`)).waiting;
// Built at run time, so nothing CNIC-shaped sits in this file (foundations.test.mjs checks).
const FAKE_CNIC = ['61101', '1234567', '1'].join('-');

// =============================================================================
heading('Off, as built');
ok('the check is off', (await call(KAMRAN, `SELECT public.identity_mode()`)) === 'off');
const early = await three(KAMRAN);
ok('nothing can be sent while it is off', (await call(KAMRAN, SEND, early))?.ok === false);
ok('his own view says off and nothing sent', await (async () => {
  const v = await call(KAMRAN, `SELECT public.my_identity()`);
  return v.mode === 'off' && v.state === 'none';
})());

// =============================================================================
heading('Only the owner switches it on');
ok('a clerk cannot', (await call(CLERK, `SELECT public.admin_identity_by_hand(true)`))?.ok === false);
ok('a technician cannot', (await call(KAMRAN, `SELECT public.admin_identity_by_hand(true)`))?.ok === false);
ok('the owner can', (await call(OWNER, `SELECT public.admin_identity_by_hand(true)`))?.ok === true);
ok('every phone is told the way is "hand"', (await call(NAVEED, `SELECT public.identity_mode()`)) === 'hand');
ok('the change is on record', (await setup(`SELECT count(*)::int AS n FROM public.setting_changes WHERE key = 'identity_by_hand' AND new_value = 1`)).rows[0].n === 1);
ok('an older copy is told to update, not sent to a company', (await call(KAMRAN, `SELECT public.identity_start()`))?.field === 'update');
ok('nobody signed out can ask the way', (await as('anon', null, `SELECT public.identity_mode()`)).error != null);

// =============================================================================
heading('Who may put a picture where');
ok('a technician uploads to his own folder', typeof (await shot(KAMRAN)) === 'string');
ok('never to another man\'s folder', (await shot(NAVEED, KAMRAN))?.error != null);
ok('a customer cannot upload a card at all', (await shot(SARA))?.error != null);
ok('nobody signed out can', (await as('anon', null, `INSERT INTO storage.objects (bucket_id, name) VALUES ('identity-cards', 'x/y.jpg')`)).error != null);

// =============================================================================
heading('He sends his three pictures');
const [f1, b1, s1] = await three(KAMRAN);
ok('two of the same picture are refused', (await call(KAMRAN, SEND, [f1, f1, s1]))?.field === 'photos');
ok('a picture that was never uploaded is refused', (await call(KAMRAN, SEND, [f1, b1, `${KAMRAN}/made-up.jpg`]))?.field === 'photos');
const [nf] = await three(NAVEED);
ok('another man\'s picture is refused', (await call(KAMRAN, SEND, [f1, b1, nf]))?.field === 'photos');
ok('a customer cannot send', (await call(SARA, SEND, [f1, b1, s1]))?.ok === false);
await sent();
ok('his three go in', (await call(KAMRAN, SEND, [f1, b1, s1]))?.ok === true);
const m1 = await sent();
ok('the owner\'s phone is told there is one to check', to(m1, 'zohaib').some((x) => x.title === 'CNIC photos to check'));
ok('and the notification names nobody', !JSON.stringify(to(m1, 'zohaib')).includes('Kamran'));
ok('he is waiting', (await call(KAMRAN, `SELECT public.my_identity()`)).state === 'waiting');
ok('a second send while one waits is refused', (await call(KAMRAN, SEND, await three(KAMRAN)))?.field === 'waiting');
ok('the pictures he took before, and never sent, are on the list to delete', await (async () => {
  const gone = (await setup(`SELECT path FROM public.identity_files_gone`)).rows.map((r) => r.path);
  return early.every((p) => gone.includes(p)) && ![f1, b1, s1].some((p) => gone.includes(p));
})());
ok('he may not take a job until he is approved', await (async () => {
  return (await setup(`SELECT public.identity_ok($1) AS v`, [KAMRAN])).rows[0].v === false
    && (await setup(`SELECT public.trade_level($1, 'plumber') AS v`, [KAMRAN])).rows[0].v === 'none';
})());

// =============================================================================
heading('Who may open a picture');
const read = (who) => as('authenticated', who, `SELECT name FROM storage.objects WHERE bucket_id = 'identity-cards' AND name = $1`, [f1]);
ok('the owner can', (await read(OWNER)).rows.length === 1);
ok('he can see his own', (await read(KAMRAN)).rows.length === 1);
nothing('another technician cannot', await read(NAVEED));
nothing('a customer cannot', await read(SARA));
nothing('other staff cannot', await read(CLERK));
ok('nobody signed out can', (await as('anon', null, `SELECT name FROM storage.objects WHERE bucket_id = 'identity-cards'`)).rows.length === 0);
ok('he cannot delete his own card', await (async () => {
  await as('authenticated', KAMRAN, `DELETE FROM storage.objects WHERE bucket_id = 'identity-cards' AND name = $1`, [f1]);
  return (await setup(`SELECT count(*)::int AS n FROM storage.objects WHERE name = $1`, [f1])).rows[0].n === 1;
})());
denied('the tables are closed to a signed-in person', await as('authenticated', KAMRAN, `SELECT * FROM public.identity_cards`));
denied('and the list of pictures to delete', await as('authenticated', KAMRAN, `SELECT * FROM public.identity_files_gone`));

// =============================================================================
heading('The owner\'s list');
ok('a clerk cannot open it', (await as('authenticated', CLERK, `SELECT public.admin_identity_cards()`)).error != null);
ok('a technician cannot', (await as('authenticated', KAMRAN, `SELECT public.admin_identity_cards()`)).error != null);
ok('the count in the menu is nought for a clerk', (await call(CLERK, `SELECT public.admin_cards_waiting()`)) === 0);
ok('and one for the owner', (await call(OWNER, `SELECT public.admin_cards_waiting()`)) === 1);
const w1 = await waiting();
ok('it shows him, his pictures and his number', w1.length === 1 && w1[0].full_name === 'Kamran Iqbal' && w1[0].front === f1 && w1[0].back === b1
  && w1[0].face === s1 && w1[0].phone === '923001111170' && w1[0].profile_face === `${KAMRAN}/face.jpg`, JSON.stringify(w1[0]));
const check1 = w1[0].id;

// =============================================================================
heading('Not approved, with a reason');
ok('a clerk cannot decide', (await call(CLERK, DECIDE, [check1, true, null, null]))?.ok === false);
ok('he cannot approve himself', (await call(KAMRAN, DECIDE, [check1, true, null, null]))?.ok === false);
ok('"not approved" needs a reason', (await call(OWNER, DECIDE, [check1, false, null, null]))?.field === 'reason');
ok('and one from the list', (await call(OWNER, DECIDE, [check1, false, 'ugly', null]))?.field === 'reason');
ok('"other" needs words', (await call(OWNER, DECIDE, [check1, false, 'other', null]))?.field === 'note');
ok('a card number in the note is refused', (await call(OWNER, DECIDE, [check1, false, 'other', `The number ${FAKE_CNIC} is wrong`]))?.field === 'note');
ok('a phone number in the note is refused', (await call(OWNER, DECIDE, [check1, false, 'other', 'Ring 0300 1234567 about it']))?.field === 'note');
await sent();
ok('the owner says the photo is blurry', (await call(OWNER, DECIDE, [check1, false, 'blurry', null]))?.ok === true);
const m2 = await sent();
ok('he is told to try again', to(m2, 'kamran').length === 1 && to(m2, 'kamran')[0].title === 'Your CNIC photos need another try');
ok('the notification does not say why', !JSON.stringify(to(m2, 'kamran')).includes('blurry'));
ok('the same decision again tells nobody twice', await (async () => {
  await call(OWNER, DECIDE, [check1, false, 'blurry', null]);
  return to(await sent(), 'kamran').length === 0;
})());
ok('the app can say why', await (async () => {
  const v = await call(KAMRAN, `SELECT public.my_identity()`);
  return v.state === 'again' && v.reason === 'blurry' && v.sends_left === 2;
})());
ok('still no job', (await setup(`SELECT public.trade_level($1, 'plumber') AS v`, [KAMRAN])).rows[0].v === 'none');

// =============================================================================
heading('New pictures, then approved');
const [f2, b2, s2] = await three(KAMRAN);
ok('he sends new ones', (await call(KAMRAN, SEND, [f2, b2, s2]))?.ok === true);
ok('the first three are on the list to delete', await (async () => {
  const gone = (await setup(`SELECT path FROM public.identity_files_gone`)).rows.map((r) => r.path);
  return [f1, b1, s1].every((p) => gone.includes(p)) && ![f2, b2, s2].some((p) => gone.includes(p));
})());
ok('the old check can no longer be decided', (await call(OWNER, DECIDE, [check1, true, null, null]))?.ok === false);
ok('a picture sent once cannot be sent again', await (async () => {
  await setup(`UPDATE public.identity_checks SET status = 'failed', reason = 'blurry' WHERE pro_id = $1 AND status = 'pending'`, [KAMRAN]);
  const r = await call(KAMRAN, SEND, [f2, b2, s2]);
  await setup(`UPDATE public.identity_checks SET status = 'pending', reason = NULL WHERE id = (SELECT check_id FROM public.identity_cards WHERE pro_id = $1)`, [KAMRAN]);
  return r?.field === 'photos';
})());
const w2 = await waiting();
ok('the owner sees why the first was not approved', w2.length === 1 && w2[0].earlier.length === 1 && w2[0].earlier[0].reason === 'blurry' && w2[0].sends === 2);
const check2 = w2[0].id;
await sent();
ok('the owner approves', (await call(OWNER, DECIDE, [check2, true, null, null]))?.ok === true);
ok('he is told', to(await sent(), 'kamran').some((x) => x.title === 'Your CNIC is checked'));
ok('his identity is good', (await setup(`SELECT public.identity_ok($1) AS v`, [KAMRAN])).rows[0].v === true);
ok('and said as Pechkas\' own look, never "verified"', (await setup(`SELECT public.identity_line($1) AS v`, [KAMRAN])).rows[0].v.kind === 'hand');
ok('he may take jobs now', (await setup(`SELECT public.trade_level($1, 'plumber') AS v`, [KAMRAN])).rows[0].v !== 'none');
ok('his view says checked', (await call(KAMRAN, `SELECT public.my_identity()`)).state === 'checked');
ok('he cannot send again', (await call(KAMRAN, SEND, await three(KAMRAN)))?.ok === false);
ok('nobody is waiting, and it is under decided', await (async () => {
  const v = await call(OWNER, `SELECT public.admin_identity_cards()`);
  return v.waiting.length === 0 && v.decided[0].id === check2 && v.decided[0].status === 'verified' && v.decided[0].decided_by === 'Zohaib';
})());

ok('the owner can open his pictures again later, from his record', (await call(OWNER, `SELECT public.admin_cards_of($1)`, [KAMRAN]))?.front === f2);
ok('nobody else can', (await call(CLERK, `SELECT public.admin_cards_of($1)`, [KAMRAN])) == null
  && (await call(NAVEED, `SELECT public.admin_cards_of($1)`, [KAMRAN])) == null);

// =============================================================================
heading('The owner can take a decision back');
ok('approved by mistake: not approved after all', (await call(OWNER, DECIDE, [check2, false, 'face_differs', null]))?.ok === true);
ok('he can take no job again', (await setup(`SELECT public.trade_level($1, 'plumber') AS v`, [KAMRAN])).rows[0].v === 'none');
ok('and back', (await call(OWNER, DECIDE, [check2, true, null, null]))?.ok === true
  && (await setup(`SELECT public.identity_ok($1) AS v`, [KAMRAN])).rows[0].v === true);
ok('every decision is kept, in order', (await setup(
  `SELECT string_agg(status || coalesce(':' || reason, ''), ' ' ORDER BY id) AS v FROM public.identity_decisions WHERE check_id = $1`, [check2])).rows[0].v
  === 'verified failed:face_differs verified');

// =============================================================================
heading('Three sends a day');
const n1 = await three(NAVEED);
ok('Naveed sends', (await call(NAVEED, SEND, n1))?.ok === true);
for (let i = 0; i < 2; i += 1) {
  const id = (await waiting())[0].id;
  await call(OWNER, DECIDE, [id, false, 'cut_off', null]);
  await call(NAVEED, SEND, await three(NAVEED));
}
const id3 = (await waiting())[0].id;
await call(OWNER, DECIDE, [id3, false, 'other', 'Hold the card beside your face']);
ok('the owner\'s own words reach him', (await call(NAVEED, `SELECT public.my_identity()`)).note === 'Hold the card beside your face');
ok('a fourth send in a day is refused', (await call(NAVEED, SEND, await three(NAVEED)))?.field === 'tries');

// =============================================================================
heading('Pictures that must go');
const list = await call(OWNER, `SELECT public.admin_card_files_gone()`);
ok('the owner\'s panel is given the list', list.includes(f1) && list.includes(early[0]) && !list.includes(f2));
ok('nobody else is', (await call(CLERK, `SELECT public.admin_card_files_gone()`)).length === 0);
ok('a picture still in storage stays on the list', (await call(OWNER, `SELECT public.admin_card_files_cleared($1::text[])`, [[f1]])) === 0);
ok('the owner deletes it from storage', await (async () => {
  await as('authenticated', OWNER, `DELETE FROM storage.objects WHERE bucket_id = 'identity-cards' AND name = $1`, [f1]);
  return (await setup(`SELECT count(*)::int AS n FROM storage.objects WHERE name = $1`, [f1])).rows[0].n === 0;
})());
ok('then it leaves the list', (await call(OWNER, `SELECT public.admin_card_files_cleared($1::text[])`, [[f1]])) === 1);
ok('a clerk cannot delete a card', await (async () => {
  await as('authenticated', CLERK, `DELETE FROM storage.objects WHERE bucket_id = 'identity-cards' AND name = $1`, [f2]);
  return (await setup(`SELECT count(*)::int AS n FROM storage.objects WHERE name = $1`, [f2])).rows[0].n === 1;
})());
ok('a deleted account puts every picture of his on the list', await (async () => {
  await setup(`DELETE FROM auth.users WHERE id = $1`, [KAMRAN]);
  const gone = (await setup(`SELECT path FROM public.identity_files_gone`)).rows.map((r) => r.path);
  return [f2, b2, s2].every((p) => gone.includes(p))
    && (await setup(`SELECT count(*)::int AS n FROM public.identity_cards WHERE pro_id = $1`, [KAMRAN])).rows[0].n === 0
    && (await setup(`SELECT count(*)::int AS n FROM public.identity_checks WHERE pro_id = $1`, [KAMRAN])).rows[0].n === 0;
})());

// =============================================================================
heading('One way at a time');
ok('switching the company on ends the hand check', (await call(OWNER, `SELECT public.admin_identity_service(true, 'Didit')`))?.ok === true
  && (await call(NAVEED, `SELECT public.identity_mode()`)) === 'company');
ok('photos cannot be sent then', (await call(NAVEED, SEND, await three(NAVEED)))?.ok === false);
ok('the hand check cannot be put on top of the company', (await call(OWNER, `SELECT public.admin_identity_by_hand(true)`))?.ok === false);
ok('company off, hand on again', (await call(OWNER, `SELECT public.admin_identity_service(false)`))?.ok === true
  && (await call(OWNER, `SELECT public.admin_identity_by_hand(true)`))?.ok === true
  && (await call(NAVEED, `SELECT public.identity_mode()`)) === 'hand');
ok('and off', (await call(OWNER, `SELECT public.admin_identity_by_hand(false)`))?.ok === true
  && (await call(NAVEED, `SELECT public.identity_mode()`)) === 'off');

// =============================================================================
heading('What was said, and what was kept');
await sent();
const text = JSON.stringify(all);
ok('no notification names a reason, a note or a file', !/blurry|cut_off|face_differs|Hold the card|card-\d+\.jpg/.test(text));
ok('nothing shaped like a CNIC number is in any table of this check', await (async () => {
  const rows = (await setup(`SELECT coalesce(reason, '') || ' ' || coalesce(note, '') || ' ' || coalesce(reference, '') AS t FROM public.identity_checks`)).rows;
  return rows.every((r) => !/\d{5}-?\d{7}-?\d/.test(r.t));
})());
ok('there is no policy for anon on the cards', (await setup(
  `SELECT count(*)::int AS n FROM pg_policies WHERE schemaname = 'storage' AND policyname LIKE 'identity cards:%' AND 'anon' = ANY (roles)`)).rows[0].n === 0);

ok('the reasons the app and the panel word are the database\'s own', await (async () => {
  const src = await readFile(join(MIGRATIONS, '..', '..', 'packages', 'shared', 'src', 'cards.ts'), 'utf8');
  const codes = [...src.matchAll(/\{ code: '([a-z_]+)'/g)].map((m) => m[1]);
  const mine = (await setup(`SELECT public.card_reasons() AS v`)).rows[0].v;
  return codes.length > 0 && codes.join(',') === mine.join(',');
})());

// =============================================================================
heading('It runs twice');
const sql = await readFile(join(MIGRATIONS, '078_cnic_checked_by_pechkas.sql'), 'utf8');
let again = null;
try { await db.exec(sql); } catch (e) { again = e.message; }
ok('a second run changes nothing and does not fail', again === null, again);
ok('and leaves the switch as the owner set it', (await call(NAVEED, `SELECT public.identity_mode()`)) === 'off');

report();
