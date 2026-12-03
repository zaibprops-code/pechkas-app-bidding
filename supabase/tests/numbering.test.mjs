// Migrations are numbered 001, 002 … (A160, migration 073). The owner runs every one by hand, so
// this proves what 073 does to a database like HIS: one that ran the files under their old dated
// names. Nothing here is run on Supabase.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, as, db, heading, migrate, ok, report, setup } from './harness.mjs';

await migrate();

const files = (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql')).sort();
const names = files.map((f) => f.replace(/\.sql$/, ''));
// His database on the day he ran 073: the first 73 files. Later ones (074 …) he has not run yet in this story.
const then = names.slice(0, 73);
const sql073 = await readFile(join(MIGRATIONS, '073_numbered_migrations.sql'), 'utf8');
// The old name of every file, read from 073's own list: the one place the old names are kept.
const pairs = [...sql073.matchAll(/\('(\d{14}_[a-z0-9_]+)', '(\d{3}_[a-z0-9_]+)'\)/g)].map((m) => ({ old: m[1], now: m[2] }));
const version = async (role = 'anon') => (await as(role, null, `SELECT public.db_version() AS v`)).rows?.[0]?.v;
const rows = async () => (await setup(`SELECT name, applied_at FROM public.applied_migrations ORDER BY name`)).rows;

// =============================================================================
heading('The files');

ok('every file is NNN_what_it_does.sql', files.every((f) => /^\d{3}_[a-z0-9_]+\.sql$/.test(f)), files.find((f) => !/^\d{3}_[a-z0-9_]+\.sql$/.test(f)));
ok('the numbers run 001, 002, 003 … with none missing and none twice', files.every((f, i) => Number(f.slice(0, 3)) === i + 1), JSON.stringify(files.map((f) => f.slice(0, 3)).filter((n, i) => Number(n) !== i + 1)));
ok('073 names the old name of each of the first 72, in order', pairs.length === 72 && pairs.every((p, i) => p.now === names[i]), `${pairs.length} pairs`);
ok('the old names kept their order, so no file changed place', JSON.stringify(pairs.map((p) => p.old)) === JSON.stringify(pairs.map((p) => p.old).sort()));
ok('a file changed only its number: the words after it are the same', pairs.every((p) => p.old.slice(15) === p.now.slice(4)), JSON.stringify(pairs.find((p) => p.old.slice(15) !== p.now.slice(4))));

// =============================================================================
heading('A new database');

{
  const r = await rows();
  ok('every file recorded itself under its number', JSON.stringify(r.map((x) => x.name)) === JSON.stringify(names), JSON.stringify(r.map((x) => x.name).filter((n) => !names.includes(n))));
  const v = await version();
  ok('db_version() says the newest number and name', v?.number === names.length && v?.name === names.at(-1), JSON.stringify(v));
  ok('and anybody signed in can ask too', (await version('authenticated'))?.number === names.length);
}

// =============================================================================
heading("The owner's database: every file run under its old name");

// Put the record back as his is: old names, each with its own date, and the db_version() of the time.
const when = (i) => new Date(Date.UTC(2026, 9, 15 + i, 6, 0, 0)).toISOString();
await setup(`DELETE FROM public.applied_migrations`);
for (const [i, p] of pairs.entries()) await setup(`INSERT INTO public.applied_migrations (name, applied_at) VALUES ($1, $2)`, [p.old, when(i)]);
await db.exec(await readFile(join(MIGRATIONS, '012_what_has_run.sql'), 'utf8'));
// Running 012 again recorded itself under its new name; his database, before this change, had no such row.
await setup(`DELETE FROM public.applied_migrations WHERE name = '012_what_has_run'`);
{
  const v = await version();
  ok('before 073 it answers with the newest OLD name, as it always did', v?.newest === pairs.at(-1).old && v?.number === undefined, JSON.stringify(v));
}

// The check he pastes into the SQL editor must be right on such a database too.
const checkSql = (await readFile(join(MIGRATIONS, '..', 'checks', '1_which_migrations_ran.sql'), 'utf8'));
{
  const c = (await setup(checkSql)).rows;
  ok('his check lists one line per number, 001 to the newest', c.length === names.length && c.every((x, i) => x.number === String(i + 1).padStart(3, '0') && x.file === `${names[i]}.sql`), JSON.stringify(c.slice(0, 2)));
  ok('before 073 it shows the 72 he ran under their old names as run, and 073 and every later one as NOT RUN',
    c.slice(0, 72).every((x) => /^ran on /.test(x.status)) && c.slice(72).every((x) => /^NOT RUN/.test(x.status)), JSON.stringify(c.filter((x) => /NOT RUN/.test(x.status)).map((x) => x.number)));
}

await db.exec(sql073);
{
  const c = (await setup(checkSql)).rows;
  ok('after 073 his check shows the first 73 as run, and only the later ones as NOT RUN',
    c.length === names.length && c.slice(0, 73).every((x) => /^ran on /.test(x.status)) && c.slice(73).every((x) => /^NOT RUN/.test(x.status)),
    JSON.stringify(c.slice(0, 73).filter((x) => /NOT RUN/.test(x.status)).map((x) => x.number)));
  const r = await rows();
  ok('after 073 every row has its number', JSON.stringify(r.map((x) => x.name)) === JSON.stringify(then), JSON.stringify(r.map((x) => x.name)));
  ok('no row was lost and none was added, but 073 itself', r.length === 73);
  ok('each kept the date it was really run', pairs.every((p, i) => new Date(r.find((x) => x.name === p.now)?.applied_at).toISOString() === when(i)));
  const v = await version();
  ok('db_version() says 73', v?.number === 73 && v?.name === '073_numbered_migrations' && v?.count === 73, JSON.stringify(v));
  ok('a copy of the app from before the numbering still reads "up to date": newest is the last old name', v?.newest === '20261227000000_offer_sound' && v.newest >= pairs.at(-1).old, JSON.stringify(v));
}

await db.exec(sql073);
ok('running 073 again changes nothing', JSON.stringify((await rows()).map((x) => x.name)) === JSON.stringify(then) && (await version())?.number === 73);

// =============================================================================
heading('A file run under both names');

// He ran 072 long ago under its old name, and again today under its number, before running 073.
await setup(`DELETE FROM public.applied_migrations WHERE name = '073_numbered_migrations'`);
await setup(`UPDATE public.applied_migrations SET applied_at = $1 WHERE name = '072_offer_sound'`, ['2026-12-02T09:00:00Z']);
await setup(`INSERT INTO public.applied_migrations (name, applied_at) VALUES ('20261227000000_offer_sound', '2026-12-01T09:00:00Z')`);
await db.exec(sql073);
{
  const r = await rows();
  const m = r.filter((x) => /offer_sound/.test(x.name));
  ok('073 leaves one row for it, with the earlier date', m.length === 1 && m[0].name === '072_offer_sound' && new Date(m[0].applied_at).toISOString() === '2026-12-01T09:00:00.000Z', JSON.stringify(m));
  ok('and the record is whole again', JSON.stringify(r.map((x) => x.name)) === JSON.stringify(then));
}

// =============================================================================
heading('A database that has not reached 72');

await setup(`DELETE FROM public.applied_migrations WHERE name >= '071'`);
{
  const v = await version();
  ok('db_version() says 70', v?.number === 70 && v?.name === names[69], JSON.stringify(v));
  ok('and an older copy of the app, which needs a later one, reads it as behind', v?.newest < '20261226000000_technician_start', JSON.stringify(v));
}
await setup(`DELETE FROM public.applied_migrations`);
{
  const v = await version();
  ok('with nothing recorded it says 0, not an error', v?.number === 0 && v?.count === 0, JSON.stringify(v));
}

// =============================================================================
heading('The first-jobs step that must run only once');

{
  const sql = await readFile(join(MIGRATIONS, '033_first_jobs.sql'), 'utf8');
  ok('its guard knows both of its names, so re-running it on a database that has not had 073 does not repeat the step',
    /WHERE name IN \('033_first_jobs', '20261113000000_first_jobs'\)/.test(sql));
}

report();
