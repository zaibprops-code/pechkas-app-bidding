// The Pechkas demo's pretend server. It runs inside the page: a real Postgres
// (PGlite) with every real migration, answering the app's requests to
// Supabase. Sign-in is pretend (any number, code 123456). Nothing leaves the
// page: there is no real Pechkas data here and nothing is sent anywhere.
import { PGlite } from '@electric-sql/pglite';

const B = window.__PB; // the folder this page's own files are served from
const SUPA = 'https://demo.pechkas.invalid';
const ENTRY = window.__PENTRY;
const status = (t) => window.__pstatus?.(t);
const realFetch = window.fetch.bind(window);

// ---------------------------------------------------------------- the database
let db;
let queue = Promise.resolve();
const serial = (f) => (queue = queue.then(f, f));
const asOwner = (sql, params = []) => serial(() => db.query(sql, params));
// For the screenshot script only: switch things on that the office would (the identity check, a quiz).
window.__pechkasSql = (sql, params = []) => asOwner(sql, params).then((r) => r.rows);
async function asRole(sub, sql, params) {
  return serial(async () => {
    const role = sub ? 'authenticated' : 'anon';
    await db.query(`SELECT set_config('request.jwt.claims', $1, false)`, [JSON.stringify(sub ? { sub, role } : { role })]);
    await db.exec(`SET ROLE ${role};`);
    try {
      return await db.query(sql, params);
    } finally {
      await db.exec('RESET ROLE;');
      await db.query(`SELECT set_config('request.jwt.claims', '', false)`);
    }
  });
}

async function file(name) {
  const r = await realFetch(B + name);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r;
}

// Files an artifact cannot serve as they are come as base64 text.
async function bytes(name) {
  const t = (await (await file(name)).text()).trim();
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
let pgcryptoBytes = null;

async function boot() {
  status('Loading the database (1 of 3)…');
  const [pgBuf, initBuf, fsBytes, startBytes, cryptoBytes] = await Promise.all([
    file('pglite.wasm').then((r) => r.arrayBuffer()),
    file('initdb.wasm').then((r) => r.arrayBuffer()),
    bytes('pglite-data.txt'),
    bytes('start.txt'),
    bytes('pgcrypto.txt'),
  ]);
  pgcryptoBytes = cryptoBytes;
  status('Starting the database (2 of 3)…');
  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([WebAssembly.compile(pgBuf), WebAssembly.compile(initBuf)]);
  const pgcrypto = { name: 'pgcrypto', setup: async () => ({ bundlePath: new URL(SUPA + '/__pgcrypto.tar.gz') }) };
  db = await PGlite.create({
    pgliteWasmModule,
    initdbWasmModule,
    fsBundle: new Blob([fsBytes]),
    loadDataDir: new File([startBytes], 'start.tar.gz', { type: 'application/x-gzip' }),
    extensions: { pgcrypto },
    relaxedDurability: true,
  });
  status('Adding the example jobs (3 of 3)…');
  await seed();
  setInterval(runClocks, 60_000);
  setInterval(offerAgain, 10_000);
}

// What pg_cron would run: every scheduled job, once a minute. Failures are ignored.
async function runClocks() {
  try {
    const { rows } = await asOwner(`SELECT command FROM cron.job`);
    for (const r of rows) await asOwner(r.command).catch(() => {});
  } catch {}
}

// A176: once an offer is on her screen it has a minute, as in the app. A visitor who lets it run
// out would be left with nothing to choose and no second phone to send it again from, so the
// demo's example technician sends his offer to the demo's customer again a few seconds after it
// has run out (never after No thanks: that is her answer). The help panel says so.
async function offerAgain() {
  try {
    const { rows } = await asOwner(
      `SELECT o.job_id, o.price_paisa FROM public.offers o JOIN public.jobs j ON j.id = o.job_id
       WHERE o.pro_id = $1 AND j.customer_id = $2 AND j.status = 'open'
         AND o.status = 'pending' AND o.expires_at <= now() - interval '5 seconds'`,
      [ASAD, AYESHA],
    );
    for (const r of rows) await one(ASAD, `SELECT public.make_offer($1, $2, NULL, NULL, NULL::smallint)`, [r.job_id, r.price_paisa]);
  } catch {}
}

// ------------------------------------------------- Google's minutes, as the demo's own
// The real app asks Google's Routes service (google_minutes); the page cannot. So the
// demo answers each ask the way Google would: the road a third longer than the straight
// line, about 27 km/h in town plus a minute and a half, and a road with one corner. The
// demo's help panel says these minutes are the demo's own. Never in the app itself.
function encodeLine(points) {
  let out = '';
  let pLat = 0;
  let pLng = 0;
  const one = (v) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    let s = '';
    while (n >= 0x20) {
      s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    return s + String.fromCharCode(n + 63);
  };
  for (const [lat, lng] of points) {
    const a = Math.round(lat * 1e5);
    const b = Math.round(lng * 1e5);
    out += one(a - pLat) + one(b - pLng);
    pLat = a;
    pLng = b;
  }
  return out;
}
async function answerRoutes() {
  try {
    const { rows } = await asOwner(`SELECT s.id, s.body FROM net.sent s WHERE s.url LIKE '%routes.googleapis.com%'
      AND NOT EXISTS (SELECT 1 FROM net._http_response r WHERE r.id = s.id)`);
    for (const r of rows) {
      const o = r.body?.origin?.location?.latLng;
      const d = r.body?.destination?.location?.latLng;
      if (!o || !d) continue;
      const k = Math.PI / 180;
      const m = 6371000 * 2 * Math.asin(Math.sqrt(Math.sin(((d.latitude - o.latitude) * k) / 2) ** 2 + Math.cos(o.latitude * k) * Math.cos(d.latitude * k) * Math.sin(((d.longitude - o.longitude) * k) / 2) ** 2));
      const road = Math.round(m * 1.3);
      const secs = Math.round(road / 7.5 + 90);
      const line = encodeLine([[o.latitude, o.longitude], [o.latitude, d.longitude], [d.latitude, d.longitude]]);
      await asOwner(`INSERT INTO net._http_response (id, status_code, content) VALUES ($1, 200, $2)`,
        [r.id, JSON.stringify({ routes: [{ duration: `${secs}s`, distanceMeters: road, polyline: { encodedPolyline: line } }] })]);
    }
  } catch {}
}

// ------------------------------------------------- Google's places, as the demo's own
// The real app's address search asks Google's Places service through the database
// (place_search). The page cannot, so the database's stand-in for the http extension is
// given a short list of places everybody in Islamabad knows, and answers as Google would:
// suggestions for the typed words, and where a tapped place is. The demo's help panel says
// the places are the demo's own list. Never in the app itself.
const DEMO_PLACES = [
  ['Faisal Mosque', 'Shah Faisal Avenue, E-8, Islamabad', 33.7295, 73.0372],
  ['The Centaurus Mall', 'Jinnah Avenue, F-8, Islamabad', 33.7077, 73.0501],
  ['Giga Mall', 'DHA Phase 2, Islamabad', 33.5218, 73.157],
  ['Safa Gold Mall', 'F-7 Markaz, Islamabad', 33.7203, 73.0552],
  ['F-10 Markaz', 'F-10, Islamabad', 33.6953, 73.013],
  ['F-11 Markaz', 'F-11, Islamabad', 33.6842, 72.9886],
  ['Jinnah Super Market', 'F-7 Markaz, Islamabad', 33.7215, 73.0573],
  ['PIMS Hospital', 'G-8/3, Islamabad', 33.703, 73.0556],
  ['Shifa International Hospital', 'H-8/4, Islamabad', 33.6772, 73.0669],
  ['Pakistan Monument', 'Shakarparian, Islamabad', 33.6931, 73.0689],
  ['Lake View Park', 'Murree Road, Islamabad', 33.717, 73.132],
  ['Daman-e-Koh', 'Margalla Hills, Islamabad', 33.7385, 73.0586],
  ['Blue Area', 'Jinnah Avenue, Islamabad', 33.717, 73.07],
];
async function demoPlaces() {
  await asOwner(`CREATE TABLE IF NOT EXISTS extensions.demo_places (id text PRIMARY KEY, name text, place text, lat double precision, lng double precision, ord integer)`);
  for (const [i, [name, place, lat, lng]] of DEMO_PLACES.entries()) {
    await asOwner(`INSERT INTO extensions.demo_places (id, name, place, lat, lng, ord) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
      [`ChIJdemoplace${String(i + 1).padStart(8, '0')}`, name, place, lat, lng, i]);
  }
  await asOwner(`
    CREATE OR REPLACE FUNCTION extensions.http(request extensions.http_request)
    RETURNS extensions.http_response
    LANGUAGE plpgsql
    AS $fn$
    DECLARE
      v_words text[];
      v_out   jsonb;
    BEGIN
      IF request.uri LIKE '%places:autocomplete' THEN
        v_words := regexp_split_to_array(btrim(regexp_replace(lower((request.content::jsonb)->>'input'), '[^a-z0-9]+', ' ', 'g')), ' ');
        SELECT coalesce(jsonb_agg(jsonb_build_object('placePrediction', jsonb_build_object(
                 'placeId', x.id, 'text', jsonb_build_object('text', x.name || ', ' || x.place || ', Pakistan'),
                 'structuredFormat', jsonb_build_object('mainText', jsonb_build_object('text', x.name),
                                                        'secondaryText', jsonb_build_object('text', x.place || ', Pakistan')))) ORDER BY x.ord), '[]'::jsonb)
        INTO v_out
        FROM (SELECT * FROM extensions.demo_places d
              WHERE NOT EXISTS (SELECT 1 FROM unnest(v_words) w WHERE regexp_replace(lower(d.name || ' ' || d.place), '[^a-z0-9]+', ' ', 'g') NOT LIKE '%' || w || '%')
              ORDER BY d.ord LIMIT 5) x;
        RETURN ROW(200, 'application/json', NULL, jsonb_build_object('suggestions', v_out)::text)::extensions.http_response;
      END IF;
      SELECT jsonb_build_object('location', jsonb_build_object('latitude', d.lat, 'longitude', d.lng)) INTO v_out
      FROM extensions.demo_places d WHERE request.uri LIKE '%/v1/places/' || d.id || '?%';
      IF v_out IS NULL THEN
        RETURN ROW(404, 'application/json', NULL, '{"error":{"message":"Not a place in the demo."}}')::extensions.http_response;
      END IF;
      RETURN ROW(200, 'application/json', NULL, v_out::text)::extensions.http_response;
    END;
    $fn$`);
}

// ---------------------------------------------------------------- example jobs
const id = (n) => `de${String(n).repeat(6)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const AYESHA = id(1), SARA = id(2), HINA = id(3), BILAL = id(4), ASAD = id(5);
const one = async (sub, sql, params = []) => Object.values((await asRole(sub, sql, params)).rows[0] ?? {})[0];
let uploads = 0;
async function upload(who) {
  uploads += 1;
  const name = `${who}/example-${uploads}.jpg`;
  await asRole(who, `INSERT INTO storage.objects (bucket_id, name) VALUES ('job-media', $1)`, [name]);
  return name;
}
const POST = `SELECT public.post_job(p_trade => $1, p_job_type => $2, p_description => $3, p_offer_paisa => $4,
  p_when_kind => 'later', p_when_part => NULL, p_sector => $5, p_street => $6, p_house => $7,
  p_lat => $8, p_lng => $9, p_media => '[]'::jsonb, p_when_date => $10::date, p_when_from => NULL)`;
async function seed() {
  // A149: a job posted from 9pm to 7am goes out at 7am. The demo behaves as by day at any hour, so
  // its example jobs and offers are the same whenever it is opened; the night screens are shown by
  // globalThis.__pechkasNight (the screenshots set it), which holds each new job for 7am below.
  await asOwner(`UPDATE public.settings SET value = 0 WHERE key = 'night_hold'`);
  // A stand-in key, so the database asks for minutes; answerRoutes() answers (see above).
  await asOwner(`INSERT INTO vault.decrypted_secrets (name, decrypted_secret) VALUES ('google_routes_key', 'demo-not-a-key') ON CONFLICT (name) DO NOTHING`);
  // The address search by name (A166): the same stand-in key, and the demo's own list of places (see above).
  await demoPlaces();
  const day = async (n) => (await asOwner(`SELECT ((now() AT TIME ZONE 'Asia/Karachi')::date + $1::int)::text AS d`, [n])).rows[0].d;
  const type = async (t, like) => (await asOwner(`SELECT id FROM public.job_types WHERE trade = $1 AND name ILIKE $2 ORDER BY id LIMIT 1`, [t, like])).rows[0]?.id ?? null;
  const tomorrow = await day(1);
  const inTwo = await day(2);
  // As soon as possible, as the app posts: today until 9pm, then tomorrow (A116).
  const asap = (await asOwner(`SELECT CASE WHEN extract(hour FROM now() AT TIME ZONE 'Asia/Karachi') < public.last_post_hour() THEN (now() AT TIME ZONE 'Asia/Karachi')::date ELSE (now() AT TIME ZONE 'Asia/Karachi')::date + 1 END::text AS d`)).rows[0].d;
  const must = (r, what) => {
    if (!r?.ok) throw new Error(`${what}: ${JSON.stringify(r)}`);
    return r;
  };
  // A151: Asad has told customers where to pay him (his own JazzCash, made up); Bilal has not yet.
  must(await one(ASAD, `SELECT public.set_pay_account('jazzcash', '0300 1234567')`), 'pay account');
  // Ayesha's AC, finished last time with Asad (so she has a history and can rate).
  const service = await type('ac', '%service%');
  const done = must(await one(AYESHA, POST, ['ac', service, 'The AC needs a service before summer.', 300000, 'F-11', 'Street 34', 'House 12', 33.6837, 72.9876, tomorrow]), 'post done');
  must(await one(ASAD, `SELECT public.make_offer($1, $2, NULL, NULL, NULL::smallint)`, [done.id, 300000]), 'offer done');
  const o1 = (await asOwner(`SELECT id FROM public.offers WHERE job_id = $1`, [done.id])).rows[0].id;
  must(await one(AYESHA, `SELECT public.choose_offer($1)`, [o1]), 'choose done');
  await one(ASAD, `SELECT public.tech_step($1, 'chosen')`, [done.id]);
  const now = new Date().toISOString();
  const at = JSON.stringify({ lat: 33.6837, lng: 72.9876, accuracy: 8, fix_at: now, sent_at: now, mocked: false });
  must(await one(ASAD, `SELECT public.tech_step($1, 'on_way', $2::jsonb)`, [done.id, at]), 'arrive done');
  const code = (await asOwner(`SELECT start_code FROM public.jobs WHERE id = $1`, [done.id])).rows[0].start_code;
  // D37: at her door she says the man is the man in the photo, and only then can he start.
  must(await one(AYESHA, `SELECT public.customer_face_answer($1, true)`, [done.id]), 'face done');
  must(await one(ASAD, `SELECT public.start_work($1, $2, $3::jsonb)`, [done.id, code, JSON.stringify([await upload(ASAD)])]), 'start done');
  // A new price at the door, which she approved, and his note for her (the finished job's page shows both).
  must(await one(ASAD, `SELECT public.ask_change($1, $2, $3, $4)`, [done.id, 350000, 'The outdoor fan capacitor had worn out and needed changing.', await upload(ASAD)]), 'change done');
  const ch = (await asOwner(`SELECT id FROM public.job_changes WHERE job_id = $1`, [done.id])).rows[0].id;
  must(await one(AYESHA, `SELECT public.decide_change($1, true)`, [ch]), 'approve done');
  must(await one(ASAD, `SELECT public.pro_set_note($1, $2)`, [done.id, 'Clean the filters every 3 months. The outdoor stand will need replacing within a year.']), 'note done');
  must(await one(ASAD, `SELECT public.finish_work($1, $2::jsonb, 0, NULL)`, [done.id, JSON.stringify([await upload(ASAD)])]), 'finish done');
  must(await one(AYESHA, `SELECT public.confirm_work($1)`, [done.id]), 'confirm done');
  // She told Pechkas Support something, and Support answered in the app (never by a call).
  must(await one(AYESHA, `SELECT public.report_problem($1, $2)`, [done.id, 'A little water dripped from the indoor unit this evening.']), 'report done');
  const answerText = 'Thank you for telling us. A few drops on the first evening are normal while the new drain settles. If it is still dripping tomorrow, tap It has failed again and Asad comes back free.';
  await asOwner(`UPDATE public.problems SET answer = $2, answered_at = now(), answered_by_name = 'Pechkas Support'
    WHERE job_id = $1`, [done.id, answerText]);
  // Since A141 an answer is a message in the conversation, as admin_answer_problem() writes it.
  await asOwner(`INSERT INTO public.support_messages (problem_id, from_support, staff_name, body)
    SELECT id, true, 'Pechkas Support', $2 FROM public.problems WHERE job_id = $1`, [done.id, answerText]);
  await asOwner(`SELECT public.tell($1, 'office_answer', $2, '/office', '{}'::jsonb) FROM public.jobs j WHERE j.id = $2`, [AYESHA, done.id]);
  await asOwner(`UPDATE public.jobs SET created_at = now() - interval '6 days' WHERE id = $1`, [done.id]);

  // A job that stopped at the door: she said no to a new price, so a visit fee only, which he says she paid.
  const gas = await type('ac', '%gas%');
  const stop = must(await one(AYESHA, POST, ['ac', gas, 'The lounge AC blows warm air.', 450000, 'F-11', 'Street 34', 'House 12', 33.6837, 72.9876, tomorrow]), 'post stopped');
  must(await one(ASAD, `SELECT public.make_offer($1, $2, NULL, NULL, NULL::smallint)`, [stop.id, 450000]), 'offer stopped');
  const o2 = (await asOwner(`SELECT id FROM public.offers WHERE job_id = $1`, [stop.id])).rows[0].id;
  must(await one(AYESHA, `SELECT public.choose_offer($1)`, [o2]), 'choose stopped');
  await one(ASAD, `SELECT public.tech_step($1, 'chosen')`, [stop.id]);
  must(await one(ASAD, `SELECT public.tech_step($1, 'on_way', $2::jsonb)`, [stop.id, at]), 'arrive stopped');
  const code2 = (await asOwner(`SELECT start_code FROM public.jobs WHERE id = $1`, [stop.id])).rows[0].start_code;
  must(await one(AYESHA, `SELECT public.customer_face_answer($1, true)`, [stop.id]), 'face stopped');
  must(await one(ASAD, `SELECT public.start_work($1, $2, $3::jsonb)`, [stop.id, code2, JSON.stringify([await upload(ASAD)])]), 'start stopped');
  must(await one(ASAD, `SELECT public.ask_change($1, $2, $3, $4)`, [stop.id, 900000, 'The compressor has failed and must be replaced.', await upload(ASAD)]), 'change stopped');
  const ch2 = (await asOwner(`SELECT id FROM public.job_changes WHERE job_id = $1`, [stop.id])).rows[0].id;
  must(await one(AYESHA, `SELECT public.decide_change($1, false)`, [ch2]), 'decline stopped');
  must(await one(ASAD, `SELECT public.pro_visit_fee($1, true)`, [stop.id]), 'fee paid');
  await asOwner(`UPDATE public.jobs SET created_at = now() - interval '20 days', finished_at = finished_at - interval '19 days' WHERE id = $1`, [stop.id]);

  // A job she cancelled before choosing anyone.
  const tap = await type('plumber', '%tap%');
  const gone = must(await one(AYESHA, POST, ['plumber', tap, 'The kitchen tap drips all night.', 120000, 'F-11', 'Street 34', 'House 12', 33.6837, 72.9876, tomorrow]), 'post cancelled');
  must(await one(AYESHA, `SELECT public.cancel_job($1, $2)`, [gone.id, 'A neighbour fixed it for me.']), 'cancel');
  await asOwner(`UPDATE public.jobs SET created_at = now() - interval '35 days' WHERE id = $1`, [gone.id]);
  await asOwner(`UPDATE public.cancellations SET cancelled_at = now() - interval '35 days' + interval '2 hours' WHERE job_id = $1`, [gone.id]);
  await asOwner(`UPDATE public.job_events SET at = at - interval '35 days' WHERE job_id = $1`, [gone.id]);
  await asOwner(`UPDATE public.job_events SET at = at - interval '19 days' WHERE job_id = $1`, [stop.id]);

  // Where the two example technicians are (as their phones would send it): her map shows them near her.
  await one(BILAL, `SELECT public.pro_here(33.6902, 72.9821, 12)`);
  await one(ASAD, `SELECT public.pro_here(33.6791, 72.9953, 12)`);
  // Ayesha's open job: a leaking AC, with an offer from Asad waiting for her.
  const leak = await type('ac', '%leak%');
  const open = must(await one(AYESHA, POST, ['ac', leak, 'Water is dripping from the indoor unit in the bedroom.', 250000, 'F-11', 'Street 34', 'House 12', 33.6837, 72.9876, asap]), 'post open');
  must(await one(ASAD, `SELECT public.make_offer($1, $2, NULL, NULL, NULL::smallint)`, [open.id, 280000]), 'offer open');

  // Two jobs for Bilal (the demo technician) to offer on.
  const fan = await type('electrician', '%fan%');
  must(await one(SARA, POST, ['electrician', fan, 'The ceiling fan in the lounge hums and turns slowly.', 150000, 'E-11', 'Street 7', 'House 40', 33.6990, 72.9720, asap]), 'post sara');
  must(await one(HINA, POST, ['ac', null, 'The AC is not cooling at all since yesterday.', 300000, 'G-13', 'Street 12', 'House 3', 33.6510, 72.9620, asap]), 'post hina');
}

// ---------------------------------------------------------------- pretend sign-in
const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
const userJson = (row) => ({ id: row.id, aud: 'authenticated', role: 'authenticated', phone: row.phone ?? '', email: row.email ?? '', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
function session(row) {
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24 * 30;
  const access_token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: row.id, role: 'authenticated', exp, aud: 'authenticated' })}.demo`;
  return { access_token, token_type: 'bearer', expires_in: 3600 * 24 * 30, expires_at: exp, refresh_token: `r-${row.id}`, user: userJson(row) };
}
function subFrom(headers) {
  const parts = (headers.get('authorization') ?? '').replace(/^Bearer /, '').split('.');
  if (parts.length !== 3) return null;
  try {
    return unb64(parts[1]).sub ?? null;
  } catch {
    return null;
  }
}
const userBy = async (col, v) => (await asOwner(`SELECT id, phone, email FROM auth.users WHERE ${col} = $1`, [v])).rows[0];
const pendingPhone = new Map();
const files = new Map();
// A174: every technician is shown by his photo. The example technicians' photos are drawn here:
// made-up faces, never a photograph of anybody. snapshot.mjs gives each the path `<id>/face.svg`.
const faceSvg = ({ bg, skin, shade, hair, shirt, beard }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480">
  <rect width="240" height="240" fill="${bg}"/>
  <ellipse cx="120" cy="252" rx="98" ry="72" fill="${shirt}"/>
  <path d="M98 150h44v34q-22 14-44 0z" fill="${shade}"/>
  <circle cx="69" cy="116" r="9" fill="${skin}"/><circle cx="171" cy="116" r="9" fill="${skin}"/>
  <ellipse cx="120" cy="110" rx="51" ry="59" fill="${skin}"/>
  ${beard ? `<path d="M70 118q3 56 50 58q47-2 50-58q-10 30-50 30q-40 0-50-30z" fill="${hair}"/>` : ''}
  <path d="M67 108q-4-62 53-64q57 2 53 64q-9-34-53-36q-44 2-53 36z" fill="${hair}"/>
  <path d="M90 99q10-6 20 0M130 99q10-6 20 0" stroke="${hair}" stroke-width="4" stroke-linecap="round" fill="none"/>
  <circle cx="100" cy="113" r="5" fill="#1b1714"/><circle cx="140" cy="113" r="5" fill="#1b1714"/>
  <path d="M104 133q16 8 32 0" stroke="${hair}" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M107 143q13 9 26 0" stroke="${beard ? '#f3e9e1' : '#7a3b2a'}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
</svg>`;
for (const [who, look] of [
  [BILAL, { bg: '#dfe9e6', skin: '#c9946a', shade: '#b07c55', hair: '#1f1a17', shirt: '#0b5148', beard: true }],
  [ASAD, { bg: '#f3ead7', skin: '#b97f56', shade: '#a06b45', hair: '#2a211c', shirt: '#34506b', beard: false }],
]) files.set(`${who}/face.svg`, new Blob([faceSvg(look)], { type: 'image/svg+xml' }));
const asArg = (v) => (v !== null && typeof v === 'object' && !(Array.isArray(v) && v.every((x) => typeof x === 'string')) ? JSON.stringify(v) : v);

// A picture for any example photo that was never really taken.
const PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#e9e4da"/><text x="200" y="158" font-family="sans-serif" font-size="22" fill="#5b6168" text-anchor="middle">Example photo</text></svg>')}`;
const blobUrls = new Map();
function plain(v) {
  let path = v;
  for (let i = 0; i < 3 && /%[0-9A-Fa-f]{2}/.test(path); i += 1) {
    try {
      path = decodeURIComponent(path);
    } catch {
      break;
    }
  }
  return path;
}
export function mapUrl(u) {
  if (typeof u !== 'string' || !u.startsWith(SUPA + '/storage/')) return u;
  // The Supabase client encodes a signed link a second time ("/" arrives as %252F), so decode until plain.
  const path = plain(new URL(u).pathname.replace(/^\/storage\/v1\/object\/(sign|public)\/(job-media|identity-cards)\//, ''));
  const f = files.get(path);
  // Nothing there, or a stand-in file with no picture in it (the screenshots upload one byte).
  if (!f || f.size < 200) return PLACEHOLDER;
  if (!blobUrls.has(path)) blobUrls.set(path, URL.createObjectURL(f));
  return blobUrls.get(path);
}

const reply = (code, obj, headers = {}) =>
  new Response(code === 204 || obj === undefined ? null : JSON.stringify(obj), { status: code, headers: { 'content-type': 'application/json', ...headers } });

async function route(req) {
  await ready;
  const url = new URL(req.url);
  const p = url.pathname;
  const body = async () => {
    const t = await req.text();
    return t ? JSON.parse(t) : {};
  };
  // Google stays off in the demo (it would open Google's real page). Screenshots for the owner
  // switch it on with window.__pechkasGoogleOn, so he sees the welcome screen as it will be.
  if (p === '/auth/v1/settings') return reply(200, { external: { google: globalThis.__pechkasGoogleOn === true, email: true, phone: true } });
  if (p === '/auth/v1/otp') return reply(200, {});
  if (p === '/auth/v1/verify') {
    const b = await body();
    if (b.token !== '123456') return reply(400, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid. In this demo the code is always 123456.' });
    const phone = String(b.phone ?? '').replace(/^\+/, '');
    if (b.type === 'phone_change') {
      const who = pendingPhone.get(phone);
      await asOwner(`UPDATE auth.users SET phone = $2 WHERE id = $1`, [who, phone]);
      return reply(200, session(await userBy('id', who)));
    }
    let u = b.email ? await userBy('email', b.email) : await userBy('phone', phone);
    if (!u) {
      const fresh = crypto.randomUUID();
      await asOwner(`INSERT INTO auth.users (id, phone, email) VALUES ($1, $2, $3)`, [fresh, b.email ? null : phone, b.email ?? null]);
      u = await userBy('id', fresh);
    }
    return reply(200, session(u));
  }
  if (p === '/auth/v1/token') {
    const b = await body();
    if (url.searchParams.get('grant_type') === 'password') {
      const u = await userBy('email', b.email);
      if (!u || b.password !== 'demo') return reply(400, { error: 'invalid_grant', error_description: 'Invalid login credentials. In this demo the password is demo.' });
      return reply(200, session(u));
    }
    const u = await userBy('id', String(b.refresh_token ?? '').replace(/^r-/, ''));
    return u ? reply(200, session(u)) : reply(400, { error: 'invalid_grant' });
  }
  if (p === '/auth/v1/user') {
    const sub = subFrom(req.headers);
    if (!sub) return reply(401, { msg: 'Not signed in' });
    if (req.method === 'PUT') {
      const b = await body();
      if (b.phone) pendingPhone.set(String(b.phone).replace(/^\+/, ''), sub);
    }
    const u = await userBy('id', sub);
    return u ? reply(200, userJson(u)) : reply(401, { msg: 'Not signed in' });
  }
  if (p === '/auth/v1/logout') return reply(204);
  if (p.startsWith('/rest/v1/rpc/')) {
    await answerRoutes();
    const fn = p.slice('/rest/v1/rpc/'.length);
    if (!/^[a-z_0-9]+$/.test(fn)) return reply(404, { message: 'No such function' });
    const args = req.method === 'GET' ? Object.fromEntries(url.searchParams) : await body();
    const keys = Object.keys(args).filter((k) => /^[a-z_0-9]+$/.test(k));
    const call = `SELECT * FROM public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')})`;
    const seven = `public.day_open_at((now() AT TIME ZONE 'Asia/Karachi')::date + CASE WHEN extract(hour FROM now() AT TIME ZONE 'Asia/Karachi') >= 7 THEN 1 ELSE 0 END)`;
    // The screenshots show the address search without Google too (the phone's own map service stands in).
    if (fn === 'place_suggest' && globalThis.__pechkasNamesOff) return reply(200, { ok: true, on: false });
    // The screenshots show a kind of job nobody can take yet (D37): every risky kind, as on a database with no such technician.
    if (fn === 'job_types_closed' && globalThis.__pechkasClosed) return reply(200, (await asOwner(`SELECT trade, id AS job_type_id, false AS asked FROM public.job_types WHERE risky`)).rows);
    if (fn === 'goes_out_at' && globalThis.__pechkasNight) return reply(200, (await asOwner(`SELECT ${seven} AS t`)).rows[0].t);
    try {
      const r = await asRole(subFrom(req.headers), call, keys.map((k) => asArg(args[k])));
      // The night screens (see seed()): a job posted "at night" is held for 7am, as the real database does.
      if (globalThis.__pechkasNight && (fn === 'post_job' || fn === 'post_timed_job') && r.rows[0]?.[fn]?.ok) {
        const id = r.rows[0][fn].id;
        await asOwner(`ALTER TABLE public.jobs DISABLE TRIGGER jobs_out_at`);
        await asOwner(`UPDATE public.jobs SET announced_at = ${seven}, held_until = ${seven}, night_post = true WHERE id = $1`, [id]);
        await asOwner(`ALTER TABLE public.jobs ENABLE TRIGGER jobs_out_at`);
      }
      const cols = r.fields.map((f) => f.name);
      if (cols.length === 1 && cols[0] === fn) return reply(200, r.rows[0]?.[fn] ?? null);
      return reply(200, r.rows);
    } catch (e) {
      return reply(400, { code: e.code ?? 'P0001', message: e.message, details: null, hint: null });
    }
  }
  // Two private buckets: job-media, and (A171) identity-cards for a technician's CNIC photos.
  const bucket = p.includes('/identity-cards') ? 'identity-cards' : 'job-media';
  if (p.startsWith(`/storage/v1/object/sign/${bucket}`)) {
    const rest = plain(p.slice(`/storage/v1/object/sign/${bucket}`.length).replace(/^\//, ''));
    if (req.method === 'GET') {
      const f = files.get(rest);
      return f && f.size >= 200 ? new Response(f, { status: 200, headers: { 'content-type': f.type } }) : realFetch(PLACEHOLDER);
    }
    const b = await body();
    const sign = (path) => `/object/sign/${bucket}/${encodeURIComponent(path)}?token=demo`;
    if (b.paths) return reply(200, b.paths.map((path) => ({ path, signedURL: sign(path), error: null })));
    return reply(200, { signedURL: sign(rest) });
  }
  if (p.startsWith(`/storage/v1/object/${bucket}/`)) {
    const path = decodeURIComponent(p.slice(`/storage/v1/object/${bucket}/`.length));
    const blob = await req.blob();
    try {
      await asRole(subFrom(req.headers), `INSERT INTO storage.objects (bucket_id, name) VALUES ($2, $1)`, [path, bucket]);
    } catch (e) {
      return reply(400, { statusCode: '403', error: 'Unauthorized', message: e.message });
    }
    files.set(path, blob);
    return reply(200, { Key: `${bucket}/${path}`, path });
  }
  if (p.startsWith('/storage/v1/object/remove') || (req.method === 'DELETE' && p.startsWith(`/storage/v1/object/${bucket}`))) return reply(200, []);
  return reply(404, { message: `Not in the demo: ${req.method} ${p}` });
}

// ---------------------------------------------------------------- wiring
window.fetch = (input, init) => {
  const req = input instanceof Request ? new Request(input, init) : new Request(String(input), init);
  if (req.url === SUPA + '/__pgcrypto.tar.gz') return Promise.resolve(new Response(pgcryptoBytes, { status: 200, headers: { 'content-type': 'application/x-gzip' } }));
  if (req.url.startsWith(SUPA)) return route(req).catch((e) => reply(500, { message: e.message }));
  return realFetch(input, init);
};

// Photos and videos are shown by <img> and CSS, which do not go through fetch.
for (const proto of [HTMLImageElement.prototype, HTMLMediaElement.prototype, HTMLSourceElement.prototype]) {
  const d = Object.getOwnPropertyDescriptor(proto, 'src');
  if (d?.set) Object.defineProperty(proto, 'src', { ...d, set(v) { d.set.call(this, mapUrl(v)); } });
}
{
  const d = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'backgroundImage');
  const fix = (v) => (typeof v === 'string' && v.includes(SUPA) ? v.replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => `url("${mapUrl(u)}")`) : v);
  if (d?.set) Object.defineProperty(CSSStyleDeclaration.prototype, 'backgroundImage', { ...d, set(v) { d.set.call(this, fix(v)); } });
  const sp = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (n, v, pr) {
    return sp.call(this, n, n === 'background-image' ? fix(v) : v, pr);
  };
  // This browser has no setter to replace for `style.backgroundImage = …` (the property is not
  // on the prototype), and that is how a picture's box is usually given its link: a technician's
  // own photo in his menu stayed blank. So every style that still holds a storage link is put right.
  const mend = (el) => {
    const v = el?.style?.backgroundImage;
    if (v && v.includes(SUPA)) sp.call(el.style, 'background-image', fix(v));
  };
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    new MutationObserver((changes) => {
      for (const c of changes) {
        if (c.type === 'attributes') mend(c.target);
        for (const n of c.addedNodes ?? []) {
          if (n.nodeType !== 1) continue;
          mend(n);
          n.querySelectorAll?.('[style*="background-image"]').forEach(mend);
        }
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true });
  }
}

// The page cannot use the phone's location, so the demo stands in: at the
// technician's current job when there is one, otherwise in F-11.
async function demoSpot() {
  try {
    const r = (await asOwner(`SELECT lat, lng FROM public.jobs WHERE status = 'assigned' AND lat IS NOT NULL ORDER BY assigned_at DESC NULLS LAST LIMIT 1`)).rows[0];
    if (r) return { latitude: Number(r.lat), longitude: Number(r.lng) };
  } catch {}
  return { latitude: 33.6837, longitude: 72.9876 };
}
const position = async () => ({ coords: { ...(await demoSpot()), accuracy: 8, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() });
const fakeGeo = {
  getCurrentPosition(ok) {
    position().then(ok);
  },
  watchPosition(ok) {
    position().then(ok);
    return 1;
  },
  clearWatch() {},
};
try {
  Object.defineProperty(navigator, 'geolocation', { value: fakeGeo, configurable: true });
} catch {}
if (navigator.permissions?.query) {
  const q = navigator.permissions.query.bind(navigator.permissions);
  navigator.permissions.query = (d) => (d?.name === 'geolocation' ? Promise.resolve({ state: 'granted', onchange: null, addEventListener() {}, removeEventListener() {} }) : q(d));
}

const ready = boot();
ready.then(
  () => {
    status('');
    const s = document.createElement('script');
    s.src = B + ENTRY;
    document.body.appendChild(s);
  },
  (e) => {
    console.error(e);
    window.__pfail?.(e?.message ?? String(e));
  },
);
