/**
 * Phase 2: posting a job, and the files that show what is wrong.
 *
 * The address and the recordings are the most private things in the app.
 * These tests try to read them as a stranger, as another customer, as a
 * technician, and as staff who have been switched off.
 */
import { readFile } from 'node:fs/promises';
import { as, db, denied, heading, migrate, nothing, ok, report, setup } from './harness.mjs';
import { findJobs, GROUP_JOBS_MAX, JOB_LINES, JOB_PICTURES, JOB_WORDS, searchJobs, TRADE_WORDS, WORK_ALSO, WORK_GROUPS, WORK_SUGGESTIONS, WORK_THINGS } from '../../packages/shared/src/work.ts';

await migrate();

const AYESHA = 'a1111111-1111-4111-8111-111111111111'; // customer
const SARA = 'a2222222-2222-4222-8222-222222222222'; // another customer
const BILAL = 'a3333333-3333-4333-8333-333333333333'; // technician
const OWNER = 'a4444444-4444-4444-8444-444444444444';
const GONE = 'a5555555-5555-4555-8555-555555555555';

for (const [id, phone, email] of [
  [AYESHA, '923001111111', null],
  [SARA, '923002222222', null],
  [BILAL, '923003333333', null],
  [OWNER, null, 'owner@example.com'],
  [GONE, null, 'gone@example.com'],
]) {
  await setup(`INSERT INTO auth.users (id, phone, email) VALUES ($1, $2, $3)`, [id, phone, email]);
}
await setup(`INSERT INTO public.profiles (id, role, first_name) VALUES ($1, 'customer', 'Ayesha'), ($2, 'customer', 'Sara'), ($3, 'pro', 'Bilal')`, [AYESHA, SARA, BILAL]);
await setup(`SELECT public.make_owner('owner@example.com', 'Zohaib')`);
await setup(`INSERT INTO public.staff (id, name, active) VALUES ($1, 'Gone', false)`, [GONE]);

async function call(role, who, sql, params = []) {
  const r = await as(role, who, sql, params);
  return { ...r, value: r.rows[0] ? Object.values(r.rows[0])[0] : undefined };
}

/** An upload, the way Supabase's storage API writes it: as the uploader. */
const upload = (who, name) =>
  as('authenticated', who, `INSERT INTO storage.objects (bucket_id, name, owner_id) VALUES ('job-media', $1, $2)`, [name, who]);

const POST = `SELECT public.post_job(
  p_trade => $1, p_job_type => $2, p_description => $3, p_offer_paisa => $4,
  p_when_kind => $5, p_when_part => $6, p_sector => $7, p_street => $8, p_house => $9,
  p_landmark => $10, p_lat => $11, p_lng => $12, p_power => $13, p_parts => $14,
  p_gate_note => $15, p_media => $16::jsonb)`;

const { rows: [service] } = await setup(`SELECT id FROM public.job_types WHERE trade = 'ac' AND name LIKE 'General service%'`);
const { rows: [plumbing] } = await setup(`SELECT id FROM public.job_types WHERE trade = 'plumber' LIMIT 1`);

/** A good job, with one field changed. */
function job(change = {}) {
  const base = {
    trade: 'ac', type: service.id, description: 'Blows air but it is not cold.', offer: 250000,
    when: 'today', part: 'evening', sector: 'F-11', street: 'Street 34', house: 'House 12',
    landmark: 'Behind the markaz mosque', lat: 33.68, lng: 72.99, power: 'on', parts: 'pro_buys',
    gate: 'Chowkidar will open', media: [],
  };
  const j = { ...base, ...change };
  return [j.trade, j.type, j.description, j.offer, j.when, j.part, j.sector, j.street, j.house,
    j.landmark, j.lat, j.lng, j.power, j.parts, j.gate, JSON.stringify(j.media)];
}

// =============================================================================
heading('Files in the private bucket');

ok('Ayesha can upload into her own folder', !(await upload(AYESHA, `${AYESHA}/voice-1.m4a`)).error);
await upload(AYESHA, `${AYESHA}/video-1.mp4`);
await upload(AYESHA, `${AYESHA}/photo-1.jpg`);
denied('but not into Sara\'s', await upload(AYESHA, `${SARA}/sneaky.m4a`));
denied('nor into a folder of no one', await upload(AYESHA, `loose/file.m4a`));
denied('a stranger cannot upload at all', await as('anon', null, `INSERT INTO storage.objects (bucket_id, name) VALUES ('job-media', 'x/y.m4a')`));
await upload(SARA, `${SARA}/voice-1.m4a`);
nothing('Sara cannot see Ayesha\'s recordings', await as('authenticated', SARA, `SELECT name FROM storage.objects WHERE name LIKE $1`, [`${AYESHA}/%`]));
nothing('a technician cannot see them either', await as('authenticated', BILAL, `SELECT name FROM storage.objects WHERE bucket_id = 'job-media'`));
nothing('nor can a stranger', await as('anon', null, `SELECT name FROM storage.objects`));
{
  const r = await as('authenticated', AYESHA, `SELECT name FROM storage.objects WHERE bucket_id = 'job-media'`);
  ok('Ayesha sees exactly her own three', r.rows.length === 3 && r.rows.every((x) => x.name.startsWith(AYESHA)));
}
{
  const r = await as('authenticated', OWNER, `SELECT name FROM storage.objects WHERE bucket_id = 'job-media'`);
  ok('the office sees all of them', r.rows.length === 4);
}
nothing('staff who were switched off see none', await as('authenticated', GONE, `SELECT name FROM storage.objects WHERE bucket_id = 'job-media'`));
{
  const r = await as('authenticated', SARA, `DELETE FROM storage.objects WHERE name = $1 RETURNING name`, [`${AYESHA}/photo-1.jpg`]);
  ok('Sara cannot delete Ayesha\'s photo', r.rows.length === 0 && !r.error);
}

// =============================================================================
heading('Posting a job: everything that must be refused');

const media = [
  { kind: 'voice', path: `${AYESHA}/voice-1.m4a`, seconds: 24 },
  { kind: 'video', path: `${AYESHA}/video-1.mp4`, seconds: 18 },
  { kind: 'photo', path: `${AYESHA}/photo-1.jpg` },
];

for (const [what, change, field] of [
  ['an offer below Rs 1,000, the inspection fee', { offer: 99900 }, 'offer'],
  ['an offer with paisa in it', { offer: 250050 }, 'offer'],
  ['a job type from a different trade', { type: plumbing.id }, 'job_type'],
  ['a place outside Islamabad (fast_posting: every part of Islamabad takes jobs)', { sector: 'Satellite Town' }, 'sector'],
  ['a sector that does not exist', { sector: 'Atlantis' }, 'sector'],
  ['no house number', { house: ' ' }, 'house'],
  ['"today" with no part of the day', { part: null }, 'when'],
  ['"now" with a part of the day', { when: 'now', part: 'evening' }, 'when'],
  ['half a location', { lng: null }, 'location'],
  ['a location in another country', { lat: 51.5, lng: -0.1 }, 'location'],
  ['nothing to show what is wrong', { description: 'AC', media: [] }, 'media'],
  ['a file in somebody else\'s folder', { media: [{ kind: 'voice', path: `${SARA}/voice-1.m4a` }] }, 'media'],
  ['a file that was never uploaded', { media: [{ kind: 'photo', path: `${AYESHA}/never.jpg` }] }, 'media'],
  ['a path trying to climb out of the folder', { media: [{ kind: 'photo', path: `${AYESHA}/../x.jpg` }] }, 'media'],
  ['two voice notes', { media: [media[0], { ...media[0] }] }, 'media'],
  ['a CNIC number in the description', { description: `My CNIC is ${['61101', '1234567', '1'].join('-')}` }, 'description'],
]) {
  const r = await call('authenticated', AYESHA, POST, job(change));
  ok(`${what}`, r.value?.ok === false && r.value?.field === field, JSON.stringify(r.value ?? r.error));
}
{
  const r = await call('authenticated', BILAL, POST, job());
  ok('a technician account cannot post a job', r.value?.ok === false);
}
denied('a stranger cannot post at all', await as('anon', null, POST, job()));
{
  const { rows } = await setup(`SELECT count(*)::int AS n FROM public.jobs`);
  ok('none of those left a job behind', rows[0].n === 0);
}

// =============================================================================
heading('Posting a job properly');

let jobId;
{
  const r = await call('authenticated', AYESHA, POST, job({ media }));
  jobId = r.value?.id;
  ok('Ayesha posts an AC service with a voice note, a video and a photo', r.value?.ok === true && /^PK-\d+$/.test(r.value?.ref ?? ''), JSON.stringify(r.value ?? r.error));
}
{
  const r = await call('authenticated', AYESHA, POST, job({ trade: 'cctv', type: null, description: 'Something is wrong with the camera recorder', media: [] }));
  ok('"something else", described in words, is fine too', r.value?.ok === true);
}
{
  // D37: where "something else" may be risky work, it is posted only where somebody can do it.
  const r = await call('authenticated', AYESHA, POST, job({ type: null, description: 'Something is wrong with the AC remote', media: [] }));
  ok('"something else" in AC, with nobody yet able to do risky AC work here, is not available yet',
    r.value?.ok === false && r.value?.field === 'job_type' && r.value?.why === 'This kind of job is not available on Pechkas yet.');
}
{
  const r = await call('authenticated', AYESHA, POST, job({ media: [media[0]] }));
  ok('the same file cannot be attached to a second job', r.value?.ok === false && r.value?.field === 'media');
}
{
  const r = await call('authenticated', AYESHA, `SELECT public.my_jobs()`);
  const mine = r.value ?? [];
  const first = mine.find((x) => x.id === jobId);
  ok('she sees her jobs, newest first, with the address and the files', mine.length === 2 && first?.house === 'House 12' && first?.media?.length === 3);
}
{
  const r = await call('authenticated', SARA, `SELECT public.my_jobs()`);
  ok('Sara sees none of them', Array.isArray(r.value) && r.value.length === 0);
}
for (const table of ['jobs', 'job_media', 'job_types']) {
  nothing(`a stranger cannot read ${table}`, await as('anon', null, `SELECT * FROM public.${table}`));
  nothing(`another customer cannot read ${table}`, await as('authenticated', SARA, `SELECT * FROM public.${table}`));
  nothing(`a technician cannot read ${table}`, await as('authenticated', BILAL, `SELECT * FROM public.${table}`));
}
denied('she cannot lower her own price behind the app\'s back', await as('authenticated', AYESHA, `UPDATE public.jobs SET offered_paisa = 100 WHERE id = $1`, [jobId]));
nothing('a technician gets no jobs from the office list', await as('authenticated', BILAL, `SELECT * FROM public.admin_jobs()`));
nothing('nor do switched-off staff', await as('authenticated', GONE, `SELECT * FROM public.admin_jobs()`));
{
  const r = await as('authenticated', OWNER, `SELECT * FROM public.admin_jobs('open')`);
  const row = r.rows.find((x) => x.id === jobId);
  ok('the office sees it, with her number, full address and website price', row?.customer_phone === '923001111111' && row?.house === 'House 12' && Number(row?.list_paisa) === 250000);
}
{
  const r = await call('anon', null, `SELECT public.app_lists()`);
  const v = r.value ?? {};
  ok('the app can show the website prices and the live sectors before sign-in',
    v.job_types?.some((t) => t.trade === 'ac' && t.list_paisa === 250000) && v.live_sectors?.includes('F-11') && !v.live_sectors?.includes('G-7') && v.min_offer_paisa === 100000);
}

// =============================================================================
heading('Cancelling');

ok('Sara cannot cancel Ayesha\'s job', (await call('authenticated', SARA, `SELECT public.cancel_job($1, null)`, [jobId])).value?.ok === false);
ok('a technician cannot cancel it', (await call('authenticated', BILAL, `SELECT public.cancel_job($1, null)`, [jobId])).value?.ok === false);
ok('Ayesha can', (await call('authenticated', AYESHA, `SELECT public.cancel_job($1, 'Fixed it myself')`, [jobId])).value?.ok === true);
ok('but not twice', (await call('authenticated', AYESHA, `SELECT public.cancel_job($1, null)`, [jobId])).value?.ok === false);
{
  const { rows: [other] } = await setup(`SELECT id FROM public.jobs WHERE status = 'open' LIMIT 1`);
  ok('the office needs a reason to cancel a job', (await call('authenticated', OWNER, `SELECT public.admin_cancel_job($1, '')`, [other.id])).value?.field === 'reason');
  ok('and can with one', (await call('authenticated', OWNER, `SELECT public.admin_cancel_job($1, 'Customer rang: duplicate')`, [other.id])).value?.ok === true);
  ok('switched-off staff cannot', (await call('authenticated', GONE, `SELECT public.admin_cancel_job($1, 'x')`, [other.id])).value?.ok === false);
}

// =============================================================================
heading('Floods are bounded');

{
  // Five open jobs is the limit; the sixth is refused.
  for (let i = 0; i < 5; i += 1) await call('authenticated', SARA, POST, job({ description: `Tap leaking number ${i}`, trade: 'plumber', type: plumbing.id }));
  const r = await call('authenticated', SARA, POST, job({ description: 'One more leaking tap', trade: 'plumber', type: plumbing.id }));
  ok('a sixth open job is refused until one is closed', r.value?.ok === false && /5 jobs open/.test(r.value?.why ?? ''), JSON.stringify(r.value));
}

// =============================================================================
heading('Deleting an account takes the jobs with it');

ok('Ayesha deletes her account', (await call('authenticated', AYESHA, `SELECT public.delete_my_account()`)).value?.ok === true);
{
  const { rows } = await setup(`SELECT (SELECT count(*) FROM public.jobs WHERE customer_id = $1)::int AS j, (SELECT count(*) FROM public.job_media m JOIN public.jobs x ON x.id = m.job_id WHERE x.customer_id = $1)::int AS m`, [AYESHA]);
  ok('none of her jobs or file records remain', rows[0].j === 0 && rows[0].m === 0);
}

{
  // The app refuses a file over LIMITS.bytes (apps/mobile/src/post/media.ts) before sending it; the
  // bucket must take exactly that much, or a video the app allowed is turned away at the door.
  const { rows } = await setup(`SELECT file_size_limit FROM storage.buckets WHERE id = 'job-media'`);
  ok('the job-media bucket takes files up to 50 MB, the same as the app', Number(rows[0]?.file_size_limit) === 50 * 1024 * 1024, rows[0]);
}

// =============================================================================
heading('How the app shows the work matches the work there is');
{
  // packages/shared/src/work.ts groups the jobs on a kind of work's page. A
  // job renamed by a migration would drop out of its group without a word,
  // so every name there must be a real job of that trade.
  const { rows: types } = await setup(`SELECT trade, name FROM public.job_types`);
  const { rows: trades } = await setup(`SELECT slug FROM public.trades`);
  const real = new Set(types.map((t) => `${t.trade}|${t.name}`));
  const named = Object.entries(WORK_GROUPS).flatMap(([trade, groups]) => groups.flatMap((g) => g.jobs.map((job) => ({ trade, job }))));
  const also = [...Object.values(WORK_ALSO).flat(), ...Object.values(WORK_GROUPS).flat().flatMap((g) => g.also ?? [])];
  const missing = [...named, ...also].filter((x) => !real.has(`${x.trade}|${x.job}`));
  ok('every job named in the groups is a real job of its trade', missing.length === 0, missing);
  const grouped = new Set(named.map((x) => `${x.trade}|${x.job}`));
  const loose = types.filter((t) => WORK_GROUPS[t.trade] && !grouped.has(`${t.trade}|${t.name}`));
  ok('every job of a grouped trade is in one of its groups', loose.length === 0, loose);
  const twice = named.filter((x, i) => named.findIndex((y) => y.trade === x.trade && y.job === x.job) !== i);
  ok('no job is in two groups', twice.length === 0, twice);
  // The owner's rule (3 December 2026): every design must still work with more jobs. A kind
  // of work with no groups lists every job on one page, so it may hold GROUP_JOBS_MAX at
  // most; one more and it needs groups in work.ts, not a longer page.
  const perTrade = trades.map((t) => ({ trade: t.slug, jobs: types.filter((x) => x.trade === t.slug).length }));
  const long = perTrade.filter((t) => !WORK_GROUPS[t.trade] && t.jobs > GROUP_JOBS_MAX);
  ok(`a kind of work with more than ${GROUP_JOBS_MAX} jobs is in groups`, long.length === 0, long);
  const pictured = Object.entries(JOB_PICTURES).flatMap(([trade, jobs]) => Object.keys(jobs).map((job) => ({ trade, job })));
  const lost = pictured.filter((x) => !real.has(`${x.trade}|${x.job}`));
  ok('every job with a picture is a real job of its trade', pictured.length > 0 && lost.length === 0, lost);
  const lined = Object.entries(JOB_LINES).flatMap(([trade, jobs]) => Object.keys(jobs).map((job) => ({ trade, job })));
  const strayLine = lined.filter((x) => !real.has(`${x.trade}|${x.job}`));
  ok('every short line belongs to a real job of its trade', lined.length > 0 && strayLine.length === 0, strayLine);
  const unlined = [...real].filter((k) => { const [trade, job] = k.split('|'); return !JOB_LINES[trade]?.[job]; });
  ok('every job has its short line for its card', unlined.length === 0, unlined);
  const promising = lined.filter((x) => /\bRs\.?\s*\d|\d+\s*(minutes?|mins?|hours?|days?)\b|guarantee|same day|\bfree\b/i.test(JOB_LINES[x.trade][x.job]));
  ok('no short line names a price, a time or a promise', promising.length === 0, promising);
  const noLine = trades.filter((t) => !WORK_THINGS[t.slug]);
  ok('every kind of work says what it covers on home', noLine.length === 0, noLine);
  const { rows: names } = await setup(`SELECT slug, name FROM public.trades`);
  const tradeName = (slug) => names.find((t) => t.slug === slug)?.name ?? slug;
  const empty = WORK_SUGGESTIONS.filter((w) => findJobs(w, types, tradeName).length === 0);
  ok('every word Search suggests finds a job', empty.length === 0, empty);
  // A163: Search reads everyday words, near spellings and Urdu words in English letters.
  const worded = Object.entries(JOB_WORDS).flatMap(([trade, jobs]) => Object.keys(jobs).map((job) => ({ trade, job })));
  const strayWords = worded.filter((x) => !real.has(`${x.trade}|${x.job}`));
  ok('every job Search has everyday words for is a real job of its trade', worded.length > 0 && strayWords.length === 0, strayWords);
  const strayTrade = Object.keys(TRADE_WORDS).filter((slug) => !trades.some((t) => t.slug === slug));
  ok('every kind of work Search has a name for is a real one', strayTrade.length === 0, strayTrade);
  const first = (q) => searchJobs(q, types, tradeName).jobs[0]?.name;
  const FIRST = {
    'tap dripping': 'Leaking tap repair or replacement',
    'nalka leak': 'Leaking tap repair or replacement',
    'pani garam nahi ho raha': 'Geyser repair',
    'ac thanda nahi kar raha': 'AC not cooling',
    'pankha kharab': 'Ceiling fan repair',
    'bijli nahi hai': 'DB or breaker fault',
    frige: 'Fridge or freezer repair',
  };
  const wrong = Object.entries(FIRST).filter(([q, name]) => first(q) !== name).map(([q, name]) => `${q}: ${first(q)}, not ${name}`);
  ok('on the real list, a problem in her own words puts its job first', wrong.length === 0, wrong);
  const alone = types.filter((t) => !searchJobs(t.name, types, tradeName).jobs.slice(0, 3).some((j) => j.id === t.id)).map((t) => t.name);
  ok('every job is in the first three when its own name is typed', alone.length === 0, alone);
}

heading('More jobs and Water tank (A125): blank prices, the right guarantee, the dispenser risky');
{
  const ADDED = [
    ['plumber', 'Water purifier (RO) filter change', 'service', false],
    ['plumber', 'Silicone sealing (bath, basin or sink)', 'repair', false],
    ['plumber', 'Bathroom accessory fitting', 'repair', false],
    ['electrician', 'TV wall mounting', 'repair', false],
    ['carpentry', 'Mirror, picture or frame hanging', 'repair', false],
    ['carpentry', 'Mosquito mesh (jaali) for a window or door', 'repair', false],
    ['appliances', 'Water dispenser repair', 'repair', true],
    ['tank', 'Overhead water tank cleaning', 'service', false],
  ];
  const { rows: tank } = await setup(`SELECT name FROM public.trades WHERE slug = 'tank'`);
  ok('Water tank is a kind of work', tank[0]?.name === 'Water tank');
  const { rows } = await setup(
    `SELECT trade, name, list_paisa, guarantee, risky, public.price_floor(id) AS floor FROM public.job_types
     WHERE (trade, name) IN (${ADDED.map((_, i) => `($${2 * i + 1}, $${2 * i + 2})`).join(', ')})`,
    ADDED.flatMap(([t, n]) => [t, n]));
  ok('all eight new jobs are there, once each', rows.length === ADDED.length, rows.map((r) => r.name));
  const wrong = ADDED.filter(([t, n, g, r]) => {
    const row = rows.find((x) => x.trade === t && x.name === n);
    return !row || row.list_paisa !== null || row.guarantee !== g || row.risky !== r;
  });
  ok('no price was invented, and each has its guarantee and risk', wrong.length === 0, wrong);
  const { rows: min } = await setup(`SELECT public.setting('min_offer_paisa') AS v`);
  ok('with no usual price, the lowest offer is the ordinary lowest offer', rows.every((r) => Number(r.floor) === Number(min[0].v)), rows.map((r) => r.floor));
  const { rows: under } = await setup(`SELECT 1 FROM public.job_types WHERE name ILIKE '%underground%'`);
  ok('no underground tank cleaning (the owner kept it out)', under.length === 0);
}

heading('The second list and Sofa and carpet cleaning (A126): blank prices, guarantees, risk');
{
  const ADDED = [
    ['plumber', 'Burst or leaking pipe repair', 'repair', false],
    ['plumber', 'New water pipe line', 'repair', false],
    ['plumber', 'Instant electric geyser fitting', 'repair', true],
    ['ac', 'AC chemical wash', 'service', false],
    ['ac', 'Window AC service', 'service', false],
    ['electrician', 'Ceiling fan repair', 'repair', false],
    ['electrician', 'Earthing', 'repair', true],
    ['electrician', 'New DB or breaker board', 'repair', true],
    ['ups', 'UPS battery replacement', 'repair', true],
    ['appliances', 'Clothes dryer repair', 'repair', false],
    ['carpentry', 'Kitchen cabinet fitting', 'repair', false],
    ['cleaning', 'Sofa cleaning', 'service', false],
    ['cleaning', 'Carpet or rug cleaning', 'service', false],
    ['cleaning', 'Mattress cleaning', 'service', false],
  ];
  const { rows: cl } = await setup(`SELECT name FROM public.trades WHERE slug = 'cleaning'`);
  ok('Sofa and carpet cleaning is a kind of work (called Cleaning since A129)', ['Sofa and carpet cleaning', 'Cleaning'].includes(cl[0]?.name));
  const { rows } = await setup(
    `SELECT trade, name, list_paisa, guarantee, risky FROM public.job_types
     WHERE (trade, name) IN (${ADDED.map((_, i) => `($${2 * i + 1}, $${2 * i + 2})`).join(', ')})`,
    ADDED.flatMap(([t, n]) => [t, n]));
  ok('all fourteen new jobs are there, once each', rows.length === ADDED.length, rows.map((r) => r.name));
  const wrong = ADDED.filter(([t, n, g, r]) => {
    const row = rows.find((x) => x.trade === t && x.name === n);
    return !row || row.list_paisa !== null || row.guarantee !== g || row.risky !== r;
  });
  ok('no price was invented, and each has its guarantee and risk', wrong.length === 0, wrong);
  // One room is a job (A129); a whole house is a team's work and stays out.
  const { rows: deep } = await setup(`SELECT 1 FROM public.job_types WHERE trade = 'cleaning' AND name ILIKE '%deep%' AND name NOT ILIKE 'bathroom %' AND name NOT ILIKE 'kitchen %'`);
  ok('no whole-house deep cleaning (a team\'s work, left out)', deep.length === 0);
}

heading('Two more plumbing jobs (A127): blank prices, 30 days, not risky, the tank job on the Water tank page too');
{
  const { rows } = await setup(`SELECT name, list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'plumber' AND name IN ('Water tank installation', 'Low water pressure in taps or shower')`);
  ok('both are there, once each', rows.length === 2, rows.map((r) => r.name));
  ok('no price, a 30-day guarantee, not risky', rows.every((r) => r.list_paisa === null && r.guarantee === 'repair' && r.risky === false), rows);
  ok('the Water tank page offers the plumber\'s tank installation', (WORK_ALSO.tank ?? []).some((x) => x.trade === 'plumber' && x.job === 'Water tank installation'));
  const { rows: ac } = await setup(`SELECT name, list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'ac' AND name IN ('AC not cooling', 'Noisy or shaking AC') ORDER BY name`);
  ok('both AC problems are there, once each, with no price and 30 days', ac.length === 2 && ac.every((r) => r.list_paisa === null && r.guarantee === 'repair'), ac);
  ok('AC not cooling is risky (gas or electrics), a noisy AC is not', ac.find((r) => r.name === 'AC not cooling')?.risky === true && ac.find((r) => r.name === 'Noisy or shaking AC')?.risky === false, ac);
  const { rows: so } = await setup(`SELECT name, list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'solar' AND name IN ('Solar inverter fitted or replaced', 'Solar battery replacement', 'Solar producing less power')`);
  ok('the three Solar jobs are there, no price, 30 days, all risky', so.length === 3 && so.every((r) => r.list_paisa === null && r.guarantee === 'repair' && r.risky === true), so);
  const { rows: inst } = await setup(`SELECT 1 FROM public.job_types WHERE trade = 'solar' AND name ILIKE '%panel installation%'`);
  ok('no solar panel installation (days of work and net metering, left out)', inst.length === 0);
}

heading('Four more Home appliances jobs (A128), and its page in three groups');
{
  const { rows } = await setup(`SELECT name, list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'appliances' AND name IN ('Dishwasher repair', 'Kitchen hood (chimney) cleaning', 'Kitchen hood (chimney) installation', 'Electric stove or hob repair')`);
  ok('all four are there, once each, with no price and not risky', rows.length === 4 && rows.every((r) => r.list_paisa === null && r.risky === false), rows);
  ok('hood cleaning is a service, the rest 30 days', rows.every((r) => r.guarantee === (r.name === 'Kitchen hood (chimney) cleaning' ? 'service' : 'repair')), rows);
  const { rows: gas } = await setup(`SELECT 1 FROM public.job_types WHERE name ILIKE '%gas stove%' OR name ILIKE '%gas cooker%'`);
  ok('no gas stove or cooker (Pechkas does no gas work)', gas.length === 0);
  ok('Home appliances is in three groups', (WORK_GROUPS.appliances ?? []).length === 3);
}

heading('Cleaning: two room jobs and the new name (A129)');
{
  const { rows: t } = await setup(`SELECT name FROM public.trades WHERE slug = 'cleaning'`);
  ok('the kind of work is called Cleaning', t[0]?.name === 'Cleaning');
  const { rows } = await setup(`SELECT name, list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'cleaning' AND name IN ('Bathroom deep cleaning', 'Kitchen deep cleaning')`);
  ok('both room jobs are there, services, no price, not risky', rows.length === 2 && rows.every((r) => r.list_paisa === null && r.guarantee === 'service' && r.risky === false), rows);
  const { rows: whole } = await setup(`SELECT 1 FROM public.job_types WHERE trade = 'cleaning' AND (name ILIKE '%house%' OR name ILIKE '%office%' OR name ILIKE '%construction%')`);
  ok('no whole-house, office or building-site cleaning', whole.length === 0);
}

heading('Three more Painting jobs (A130)');
{
  const { rows } = await setup(`SELECT name, list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'painting' AND name IN ('Feature wall texture (one wall)', 'Door or furniture polish', 'Gate or grill painting')`);
  ok('all three are there, once each, 30 days, no price, not risky', rows.length === 3 && rows.every((r) => r.list_paisa === null && r.guarantee === 'repair' && r.risky === false), rows);
  const { rows: out } = await setup(`SELECT 1 FROM public.job_types WHERE trade <> 'helper' AND (name ILIKE '%exterior%' OR name ILIKE '%outside wall%' OR name ILIKE '%waterproof%' OR name ILIKE '%roof%')`);
  ok('no exterior painting and no roof waterproofing', out.length === 0);
}

heading('CCTV and door security: three jobs and the new name (A131)');
{
  const { rows: t } = await setup(`SELECT name FROM public.trades WHERE slug = 'cctv'`);
  ok('the kind of work is called CCTV and door security', t[0]?.name === 'CCTV and door security');
  const { rows } = await setup(`SELECT name, list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'cctv' AND name IN ('CCTV check-up and cleaning', 'Video door phone fitting', 'Smart door lock fitting')`);
  ok('all three are there, once each, with no price and not risky', rows.length === 3 && rows.every((r) => r.list_paisa === null && r.risky === false), rows);
  ok('the check-up is a service, the fittings 30 days', rows.every((r) => r.guarantee === (r.name === 'CCTV check-up and cleaning' ? 'service' : 'repair')), rows);
  const { rows: out } = await setup(`SELECT 1 FROM public.job_types WHERE name ILIKE '%access control%' OR name ILIKE '%automation%'`);
  ok('no access control and no smart home automation', out.length === 0);
  ok('Carpentry\'s doors also offer the smart lock', (WORK_GROUPS.carpentry ?? []).some((g) => (g.also ?? []).some((a) => a.trade === 'cctv' && a.job === 'Smart door lock fitting')));
}

heading('Wi-Fi: a device not connecting (A132)');
{
  const { rows } = await setup(`SELECT list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'wifi' AND name = 'Printer, TV or other device not connecting'`);
  ok('it is there once, 30 days, with no price and not risky', rows.length === 1 && rows[0].list_paisa === null && rows[0].guarantee === 'repair' && rows[0].risky === false, rows);
  ok('Internet keeps dropping says slow too', /slow/.test(JOB_LINES.wifi?.['Internet keeps dropping'] ?? ''));
}

heading('Two more Computers jobs (A133)');
{
  const { rows } = await setup(`SELECT list_paisa, guarantee, risky FROM public.job_types WHERE trade = 'computers' AND name IN ('Laptop or computer overheating', 'Broken laptop hinge')`);
  ok('both are there, once each, 30 days, with no price and not risky', rows.length === 2 && rows.every((r) => r.list_paisa === null && r.guarantee === 'repair' && r.risky === false), rows);
  const { rows: out } = await setup(`SELECT 1 FROM public.job_types WHERE trade = 'computers' AND (name ILIKE '%data recovery%' OR name ILIKE '%software%' OR name ILIKE '%office IT%')`);
  ok('no data recovery, software installation or office IT support', out.length === 0);
  ok('a search for hinge finds the laptop hinge', findJobs('hinge', [{ trade: 'computers', name: 'Broken laptop hinge' }, { trade: 'carpentry', name: 'Door hinge repair or replacement' }], (t) => t).some((j) => j.trade === 'computers'));
}

heading('Masonry and tiles, Garden and Welding (A134)');
{
  const { rows: t } = await setup(`SELECT slug, name, something_else_risky FROM public.trades WHERE slug IN ('mason', 'garden', 'welding') ORDER BY sort`);
  ok('the three kinds of work are there, in that order', t.map((r) => r.name).join('|') === 'Masonry and tiles|Garden|Welding', t);
  ok('none of their Something else is risky yet (D43)', t.every((r) => r.something_else_risky === false), t);
  const { rows } = await setup(`SELECT trade, name, list_paisa, guarantee, risky FROM public.job_types WHERE trade IN ('mason', 'garden', 'welding')`);
  ok('22 jobs: 9 masonry, 8 garden, 5 welding', rows.length === 22 && rows.filter((r) => r.trade === 'mason').length === 9 && rows.filter((r) => r.trade === 'garden').length === 8, rows.length);
  ok('no price and nothing risky', rows.every((r) => r.list_paisa === null && r.risky === false), rows);
  ok('garden jobs are services, masonry and welding 30 days', rows.every((r) => r.guarantee === (r.trade === 'garden' ? 'service' : 'repair')), rows);
  const { rows: out } = await setup(`SELECT name FROM public.job_types WHERE name ILIKE '%structural%' OR name ILIKE '%pesticide%' OR name ILIKE '%tree cutting%' OR name ILIKE '%new gate%' OR name ILIKE '%rubble%'`);
  ok('no structural work, pesticides, tree felling, new gates or rubble', out.length === 0, out);
  ok('Welding\'s gates also offer the gate painting', (WORK_GROUPS.welding ?? []).some((g) => (g.also ?? []).some((a) => a.trade === 'painting' && a.job === 'Gate or grill painting')));
}

heading('Seven jobs with shorter names (28 November 2026)');
{
  const NAMES = [
    ['ac', 'General service (indoor and outdoor unit)', 'General service (both units)'],
    ['solar', 'Solar inverter installation or replacement', 'Solar inverter fitted or replaced'],
    ['carpentry', 'Door adjustment (sticking or not closing)', 'Door sticking or not closing'],
    ['carpentry', 'Window repair (handle, hinge or sliding)', 'Window repair'],
    ['welding', 'Broken metal furniture welded (chair, bed frame)', 'Metal chair or bed frame welded'],
    ['welding', 'Water tank stand repaired (on the ground)', 'Water tank stand repaired'],
    ['helper', 'Storeroom or roof cleared (carried down to the street)', 'Storeroom or roof cleared'],
  ];
  const count = async () => {
    const { rows } = await setup(`SELECT trade, name FROM public.job_types`);
    return NAMES.map(([t, o, n]) => [rows.filter((r) => r.trade === t && r.name === o).length, rows.filter((r) => r.trade === t && r.name === n).length]);
  };
  ok('every new name is there once and no old name is left', (await count()).every(([o, n]) => o === 0 && n === 1), await count());
  const { rows: inv } = await setup(`SELECT risky FROM public.job_types WHERE trade = 'solar' AND name = 'Solar inverter fitted or replaced'`);
  ok('a renamed job keeps what it was: the solar inverter is still risky', inv[0]?.risky === true, inv);
  // An older migration run again puts the old names back; running this one again takes them out.
  for (const [t, o] of NAMES) await setup(`INSERT INTO public.job_types (trade, name, sort) VALUES ($1, $2, 99)`, [t, o]);
  await db.exec(await readFile('supabase/migrations/064_shorter_job_names.sql', 'utf8'));
  ok('run again after an older migration, it leaves each job once, under its new name', (await count()).every(([o, n]) => o === 0 && n === 1), await count());
  const names = Object.values(WORK_GROUPS).flat().flatMap((g) => g.jobs);
  ok('the work list uses the new names', NAMES.every(([, o, n]) => !names.includes(o)) && names.includes('Storeroom or roof cleared') && names.includes('Window repair'));
}

report();
