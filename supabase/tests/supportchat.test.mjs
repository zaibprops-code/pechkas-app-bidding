/**
 * Support as a conversation, with photos, voice notes and videos (A141,
 * migration support_chat).
 *
 * What must hold: a person can start a conversation with words, files or
 * both; every file must be their own upload, really in storage, and never
 * sent twice, within the limits (3 photos, one voice note of a minute, one
 * video of 20 seconds); they can write again while it is open, and answer a
 * message Support wrote first (which opens it), but never write in somebody
 * else's conversation or a closed one; each answer from Support is added,
 * never replacing the last, and `answer` stays the latest for older copies;
 * the person reads the whole conversation in order and nobody else can;
 * Support's alert and the person's notification never carry the words; a
 * stranger can read no conversation; and the migration runs twice.
 */
import { as, db, denied, heading, migrate, nothing, ok, report, setup } from './harness.mjs';

await migrate();

const P = 'ea';
const AYESHA = `${P}111111-1111-4111-8111-111111111111`;
const SARA = `${P}222222-2222-4222-8222-222222222222`;
const BILAL = `${P}333333-3333-4333-8333-333333333333`;
const OWNER = `${P}999999-9999-4999-8999-999999999999`;

for (const [id, phone, email, role, name] of [
  [AYESHA, '923007911111', null, 'customer', 'Ayesha'],
  [SARA, '923007912222', null, 'customer', 'Sara'],
  [BILAL, '923007913333', null, 'pro', 'Bilal'],
  [OWNER, '923007919999', 'owner@example.com', null, null],
]) {
  await setup(`INSERT INTO auth.users (id, phone, email) VALUES ($1, $2, $3)`, [id, phone, email]);
  if (role) await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, $2, $3)`, [id, role, name]);
}
await setup(`INSERT INTO public.pros (id, full_name, trades, years, sectors, status, online) VALUES ($1, 'Bilal Ahmed', '{ac}', 6, '{F-11}', 'approved', true)`, [BILAL]);
await setup(`SELECT public.make_owner('owner@example.com', 'Zohaib')`);
await setup(`UPDATE public.staff SET alert_phone = '923007919999' WHERE id = $1`, [OWNER]);
await setup(`UPDATE public.settings SET value = 1000 WHERE key IN ('max_open_jobs', 'max_posts_per_day')`);

async function call(who, sql, params = []) {
  const r = await as('authenticated', who, sql, params);
  return { ...r, value: r.rows[0] ? Object.values(r.rows[0])[0] : undefined };
}
async function onJob(customer) {
  const r = (await call(customer, `SELECT public.post_job(p_trade => 'ac', p_job_type => NULL, p_description => 'Not cooling',
    p_offer_paisa => 300000, p_when_kind => 'now', p_when_part => NULL, p_sector => 'F-11', p_street => 'Street 34',
    p_house => 'House 12', p_landmark => NULL, p_gate_note => NULL, p_media => '[]'::jsonb)`)).value;
  if (!r?.ok) throw new Error(`post failed: ${JSON.stringify(r)}`);
  await setup(`SET session_replication_role = replica`);
  await setup(`UPDATE public.jobs SET status = 'assigned', stage = 'working', pro_id = $2, agreed_paisa = 300000 WHERE id = $1`, [r.id, BILAL]);
  await setup(`SET session_replication_role = DEFAULT`);
  return r.id;
}
let n = 0;
async function uploaded(who, kind, seconds = null) {
  n += 1;
  const path = `${who}/${kind}_test${n}.${kind === 'photo' ? 'jpg' : kind === 'voice' ? 'm4a' : 'mp4'}`;
  await as('authenticated', who, `INSERT INTO storage.objects (bucket_id, name) VALUES ('job-media', $1)`, [path]);
  return { path, kind, seconds };
}
const WRITE = `SELECT public.write_to_support($1, $2, $3::jsonb)`;
const REPLY = `SELECT public.support_reply($1, $2, $3::jsonb)`;
const THREAD = `SELECT public.support_thread($1)`;
const ANSWER = `SELECT public.admin_answer_problem($1, $2)`;
const pushes = async (who) => (await setup(`SELECT kind, title, body FROM public.push_log WHERE user_id = $1 ORDER BY id`, [who])).rows;

const j1 = await onJob(AYESHA);
const j2 = await onJob(SARA);

// =============================================================================
heading('Starting a conversation, with files');

let conv;
{
  const photo = await uploaded(AYESHA, 'photo');
  const voice = await uploaded(AYESHA, 'voice', 31);
  const r = (await call(AYESHA, WRITE, [j1, 'It drips again, see the photo', JSON.stringify([photo, voice])])).value;
  ok('words, a photo and a voice note go together', r?.ok === true, JSON.stringify(r));
  conv = r.id;
  const kept = (await setup(`SELECT media FROM public.problems WHERE id = $1`, [conv])).rows[0].media;
  ok('the files are kept as path, kind and seconds', kept.length === 2 && kept[1].kind === 'voice' && Number(kept[1].seconds) === 31, JSON.stringify(kept));

  const onlyVoice = await uploaded(AYESHA, 'voice', 12);
  const v = (await call(AYESHA, WRITE, [null, null, JSON.stringify([onlyVoice])])).value;
  ok('a voice note alone is enough, with no words', v?.ok === true, JSON.stringify(v));

  const none = (await call(AYESHA, WRITE, [null, 'Hi', '[]'])).value;
  ok('too few words and no file is refused', none?.ok === false && none.field === 'text', JSON.stringify(none));
  ok('and the refusal says a photo or voice note will do', /photo or a voice note/.test(none.why), none.why);

  const again = (await call(AYESHA, WRITE, [null, 'Another one please', JSON.stringify([photo])])).value;
  ok('a file already sent cannot be sent again', again?.ok === false && again.field === 'media', JSON.stringify(again));

  const saras = await uploaded(SARA, 'photo');
  const stolen = (await call(AYESHA, WRITE, [null, 'Look at this photo', JSON.stringify([saras])])).value;
  ok('somebody else\'s file is refused', stolen?.ok === false && stolen.field === 'media', JSON.stringify(stolen));

  const ghost = { path: `${AYESHA}/photo_never.jpg`, kind: 'photo', seconds: null };
  const notUp = (await call(AYESHA, WRITE, [null, 'Look at this photo', JSON.stringify([ghost])])).value;
  ok('a file that never finished uploading is refused', notUp?.ok === false && /finish uploading/.test(notUp.why), JSON.stringify(notUp));

  const four = await Promise.all([1, 2, 3, 4].map(() => uploaded(AYESHA, 'photo')));
  const tooMany = (await call(AYESHA, WRITE, [null, 'Four photos here', JSON.stringify(four)])).value;
  ok('four photos are refused: 3 at most', tooMany?.ok === false && /3 photos/.test(tooMany.why), JSON.stringify(tooMany));

  const long = await uploaded(AYESHA, 'video', 45);
  const tooLong = (await call(AYESHA, WRITE, [null, 'A long video', JSON.stringify([long])])).value;
  ok('a 45-second video is refused: 20 at most', tooLong?.ok === false && /20 seconds/.test(tooLong.why), JSON.stringify(tooLong));

  const vid = await uploaded(AYESHA, 'video', 18);
  const okVid = (await call(AYESHA, WRITE, [j1, 'The noise it makes', JSON.stringify([vid])])).value;
  ok('an 18-second video goes', okVid?.ok === true, JSON.stringify(okVid));

  const old = (await call(AYESHA, `SELECT public.write_to_office($1, $2)`, [null, 'From an older copy of the app'])).value;
  ok('older copies still write words only', old?.ok === true, JSON.stringify(old));

  const other = (await call(AYESHA, WRITE, [j2, 'About Sara\'s job', '[]'])).value;
  ok('never about somebody else\'s job', other?.ok === false && other.field === 'job');
}

// =============================================================================
heading('Support is told who, never the words or the files');

{
  const alerts = await pushes(OWNER);
  ok('Support is told', alerts.some((a) => a.kind === 'office_message'), JSON.stringify(alerts));
  ok('and the alert carries no words she wrote', !alerts.some((a) => /drips|photo|noise/i.test(`${a.title} ${a.body}`)), JSON.stringify(alerts));
}

// =============================================================================
heading('A conversation, back and forth');

{
  ok('Support answers', (await call(OWNER, ANSWER, [conv, 'Please switch it off at the breaker. Bilal will come back today.'])).value?.ok === true);
  const r = (await call(AYESHA, REPLY, [conv, 'Thank you. Is 4pm fine?', '[]'])).value;
  ok('she writes again in the same conversation', r?.ok === true, JSON.stringify(r));
  const photo = await uploaded(AYESHA, 'photo');
  ok('with a photo too', (await call(AYESHA, REPLY, [conv, null, JSON.stringify([photo])])).value?.ok === true);
  ok('Support answers again', (await call(OWNER, ANSWER, [conv, 'Yes, 4pm is fine.'])).value?.ok === true);

  const t = (await call(AYESHA, THREAD, [conv])).value;
  const who = t.messages.map((m) => (m.mine ? 'me' : 'support'));
  ok('she reads it all in order: her, Support, her, her, Support', who.join(',') === 'me,support,me,me,support', who.join(','));
  ok('her first message keeps its files', t.messages[0].media.length === 2);
  ok('Support\'s answers are added, the first one is still there', /breaker/.test(t.messages[1].body) && /4pm is fine/.test(t.messages[4].body));
  ok('she can still reply', t.can_reply === true);

  const mine = (await call(AYESHA, `SELECT public.my_reports(NULL)`)).value;
  const row = mine.find((x) => x.id === conv);
  ok('her list says Support spoke last, and the latest answer', row.last_from === 'support' && /4pm is fine/.test(row.answer) && /4pm is fine/.test(row.last_body), JSON.stringify(row));
  ok('and the conversation is at the top', mine[0].id === conv);
  const voice = await uploaded(AYESHA, 'voice', 9);
  await call(AYESHA, REPLY, [conv, null, JSON.stringify([voice])]);
  const latest = (await call(AYESHA, `SELECT public.my_reports(NULL)`)).value.find((x) => x.id === conv);
  ok('a voice note alone is the latest message, with its file and no words', latest.last_from === 'me' && latest.last_body === null && latest.last_media[0].kind === 'voice', JSON.stringify(latest));
  ok('Support answers it', (await call(OWNER, ANSWER, [conv, 'Thank you, we heard it.'])).value?.ok === true);

  const told = (await pushes(AYESHA)).filter((p) => p.kind === 'office_answer');
  ok('she is told each time Support answers', told.length === 3, JSON.stringify(told));
  ok('never the words', !told.some((p) => /breaker|4pm/.test(`${p.title} ${p.body}`)));

  const list = (await call(OWNER, `SELECT public.admin_problems('open')`)).value;
  const seen = list.find((x) => x.id === conv);
  ok('Support sees the whole conversation with its files', seen.thread.length === 6 && seen.thread[2].media.length === 1 && seen.media.length === 2, JSON.stringify(seen.thread));
  ok('and that it is not waiting on Support now', seen.waiting === false);
  await call(AYESHA, REPLY, [conv, 'See you then', '[]']);
  const after = (await call(OWNER, `SELECT public.admin_problems('open')`)).value.find((x) => x.id === conv);
  ok('after her reply it is waiting on Support', after.waiting === true);
}

// =============================================================================
heading('Who may write and read');

{
  const s = (await call(SARA, REPLY, [conv, 'Let me in', '[]'])).value;
  ok('Sara cannot write in Ayesha\'s conversation', s?.ok === false && /not yours/.test(s.why), JSON.stringify(s));
  nothing('Sara cannot read it', await as('authenticated', SARA, THREAD, [conv]).then((r) => ({ rows: r.rows.filter((x) => x.support_thread) , error: r.error })));
  nothing('Bilal, on the same job, cannot read it either', await as('authenticated', BILAL, THREAD, [conv]).then((r) => ({ rows: r.rows.filter((x) => x.support_thread), error: r.error })));
  denied('a stranger cannot read the messages table', await as('anon', null, `SELECT * FROM public.support_messages`));
  denied('nor a signed-in person', await as('authenticated', AYESHA, `SELECT * FROM public.support_messages`));
  denied('a stranger cannot start a conversation', await as('anon', null, WRITE, [null, 'hello there', '[]']));

  await call(OWNER, `SELECT public.admin_close_problem($1, $2)`, [conv, 'Visit booked for 4pm']);
  const closed = (await call(AYESHA, REPLY, [conv, 'One more thing', '[]'])).value;
  ok('once Support closes it, she starts a new message instead', closed?.ok === false && /Message Support/.test(closed.why), JSON.stringify(closed));
  ok('and her thread says so', (await call(AYESHA, THREAD, [conv])).value.can_reply === false);
}

// =============================================================================
heading('Support writes first; she answers');

{
  ok('Support writes to Bilal first', (await call(OWNER, `SELECT public.admin_write_to($1, 'pro', NULL, $2)`, [j1, 'Please send the before photo again.'])).value?.ok === true);
  const mine = (await call(BILAL, `SELECT public.my_reports(NULL)`)).value;
  const first = mine.find((x) => x.kind === 'office');
  ok('he sees it, from Support', first && first.last_from === 'support' && first.can_reply === true, JSON.stringify(first));
  const t = (await call(BILAL, THREAD, [first.id])).value;
  ok('the conversation starts with Support\'s words', t.messages.length === 1 && t.messages[0].mine === false && /before photo/.test(t.messages[0].body), JSON.stringify(t));
  const photo = await uploaded(BILAL, 'photo');
  ok('he answers with the photo', (await call(BILAL, REPLY, [first.id, 'Here it is', JSON.stringify([photo])])).value?.ok === true);
  const open = (await setup(`SELECT status FROM public.problems WHERE id = $1`, [first.id])).rows[0].status;
  ok('which opens it for Support', open === 'open');
}

// =============================================================================
heading('Deleting an account');

{
  const before = (await setup(`SELECT count(*)::int AS n FROM public.problems WHERE from_id = $1 AND job_id IS NULL`, [AYESHA])).rows[0].n;
  ok('Ayesha has conversations about no job', before > 0, before);
  const kept = (await setup(`SELECT count(*)::int AS n FROM public.problems WHERE from_id = $1 AND job_id IS NOT NULL`, [SARA])).rows[0].n;
  await setup(`SET session_replication_role = replica`);
  await setup(`UPDATE public.jobs SET status = 'cancelled', stage = NULL WHERE customer_id = $1`, [AYESHA]);
  await setup(`SET session_replication_role = DEFAULT`);
  const r = (await call(AYESHA, `SELECT public.delete_my_account()`)).value;
  ok('she deletes her account', r?.ok === true, JSON.stringify(r));
  const after = (await setup(`SELECT count(*)::int AS n FROM public.problems WHERE from_id = $1`, [AYESHA])).rows[0].n;
  ok('and every conversation of hers is gone, with its messages', after === 0 && (await setup(`SELECT count(*)::int AS n FROM public.support_messages s WHERE NOT EXISTS (SELECT 1 FROM public.problems p WHERE p.id = s.problem_id)`)).rows[0].n === 0, after);
  ok('nobody else\'s are touched', (await setup(`SELECT count(*)::int AS n FROM public.problems WHERE from_id = $1 AND job_id IS NOT NULL`, [SARA])).rows[0].n === kept);
}

// =============================================================================
heading('Nothing says "the office"');

{
  const fns = (await setup(`SELECT p.proname, p.prosrc FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN ('write_to_support', 'support_reply', 'support_media_why', 'admin_answer_problem', 'admin_write_to')`)).rows;
  ok('no new sentence calls Support "the office"', fns.every((f) => !/\b(the|The) (Pechkas )?office\b/.test(f.prosrc)), fns.filter((f) => /the office/i.test(f.prosrc)).map((f) => f.proname));
}

// =============================================================================
heading('Running twice');

{
  const before = (await setup(`SELECT count(*)::int AS n FROM public.support_messages`)).rows[0].n;
  const { readFile } = await import('node:fs/promises');
  await db.exec(await readFile(new URL('../migrations/20261221000000_support_chat.sql', import.meta.url), 'utf8'));
  const after = (await setup(`SELECT count(*)::int AS n FROM public.support_messages`)).rows[0].n;
  ok('the migration runs a second time and copies no answer twice', before === after, `${before} → ${after}`);
  const photo = await uploaded(SARA, 'photo');
  ok('and writing still works', (await call(SARA, WRITE, [j2, 'Still works after', JSON.stringify([photo])])).value?.ok === true);
}

report();
