// Every migration must be safe to run again (the owner runs them by hand, and sometimes twice),
// and nothing may exist twice by accident. Found on 2 December 2026: 008 and 011 stopped with
// "cannot change return type of existing function" when run again by themselves, because a later
// file had given admin_jobs() more columns. Nothing here is run on Supabase.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MIGRATIONS, db, heading, migrate, migrationFiles, ok, report, setup } from './harness.mjs';

await migrate();

// =============================================================================
heading('Every file runs a second time');

{
  const failed = [];
  for (const f of migrationFiles) {
    try {
      await db.exec(await readFile(join(MIGRATIONS, f), 'utf8'));
    } catch (e) {
      failed.push(`${f}: ${e.message.split('\n')[0]}`);
      await db.exec('ROLLBACK').catch(() => {});
    }
  }
  ok(`all ${migrationFiles.length} again, in order, as his guide says is always safe`, failed.length === 0, failed.join(' | '));
}
{
  // Each by itself on the finished database, undone afterwards: what happens when he re-runs one old file.
  const failed = [];
  for (const f of migrationFiles) {
    const sql = (await readFile(join(MIGRATIONS, f), 'utf8')).replace(/^BEGIN;\s*$/gm, '').replace(/^COMMIT;\s*$/gm, '');
    try {
      await db.exec('BEGIN');
      await db.exec(sql);
      await db.exec('ROLLBACK');
    } catch (e) {
      failed.push(`${f}: ${e.message.split('\n')[0]}${e.hint ? ` (${e.hint})` : ''}`);
      await db.exec('ROLLBACK').catch(() => {});
    }
  }
  ok('each file by itself on the finished database runs without an error', failed.length === 0, failed.join(' | '));
}

// =============================================================================
heading('Nothing exists twice by accident');

{
  // The same function name with two sets of inputs: the app's requests cannot always tell them apart.
  const twice = (await setup(`
    SELECT p.proname AS name, count(*)::int AS n
    FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
    WHERE ns.nspname = 'public' GROUP BY 1 HAVING count(*) > 1 ORDER BY 1`)).rows.map((r) => r.name);
  // Two are meant: the older form of each is kept for an older copy of the app and only hands on to the new one (037).
  ok('only make_offer and ask_change have an older form beside the new one', JSON.stringify(twice) === JSON.stringify(['ask_change', 'make_offer']), JSON.stringify(twice));
  const body = async (name, args) => (await setup(`SELECT pg_get_functiondef(p.oid) AS d FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace WHERE ns.nspname = 'public' AND p.proname = $1 AND p.pronargs = $2`, [name, args])).rows[0]?.d ?? '';
  const old1 = await body('make_offer', 5);
  const old2 = await body('ask_change', 4);
  ok('the older make_offer only hands on to the new one', /SELECT public\.make_offer\(p_job, p_price_paisa, NULL::bigint, p_eta_minutes, p_note, p_arrive_from\)/.test(old1) && old1.length < 700, `${old1.length} letters`);
  ok('the older ask_change only hands on to the new one', /SELECT public\.ask_change\(p_job, p_price_paisa, NULL::bigint, p_reason, p_photo\)/.test(old2) && old2.length < 700, `${old2.length} letters`);
}
{
  const cron = (await setup(`SELECT command, count(*)::int AS n FROM cron.job GROUP BY 1 HAVING count(*) > 1`)).rows;
  ok('no clock job is scheduled twice, even after every file ran twice', cron.length === 0, JSON.stringify(cron));
  const names = (await setup(`SELECT jobname, count(*)::int AS n FROM cron.job GROUP BY 1 HAVING count(*) > 1`)).rows;
  ok('and no clock job name is used twice', names.length === 0, JSON.stringify(names));
}
{
  const trig = (await setup(`
    SELECT c.relname AS tbl, t.tgname AS name, count(*)::int AS n
    FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
    WHERE NOT t.tgisinternal GROUP BY 1, 2 HAVING count(*) > 1`)).rows;
  ok('no trigger is on a table twice', trig.length === 0, JSON.stringify(trig));
}
{
  const twice = [];
  for (const f of migrationFiles) {
    const sql = await readFile(join(MIGRATIONS, f), 'utf8');
    const seen = {};
    for (const m of sql.matchAll(/^CREATE (?:OR REPLACE )?FUNCTION (public\.[a-z_0-9]+)\s*\(([^)]*)\)/gm)) {
      const k = `${m[1]}(${m[2].replace(/\s+/g, ' ').trim()})`;
      seen[k] = (seen[k] ?? 0) + 1;
    }
    for (const [k, n] of Object.entries(seen)) if (n > 1) twice.push(`${f}: ${k.slice(0, 80)}`);
  }
  ok('no file defines the same function twice', twice.length === 0, twice.join(' | '));
  const sums = new Map();
  for (const f of migrationFiles) {
    const sql = (await readFile(join(MIGRATIONS, f), 'utf8')).replace(/\s+/g, ' ');
    sums.set(sql, [...(sums.get(sql) ?? []), f]);
  }
  ok('no two files are the same', [...sums.values()].every((v) => v.length === 1), JSON.stringify([...sums.values()].filter((v) => v.length > 1)));
}

// =============================================================================
heading("The owner's check warns before an old file is run alone");

{
  const check = await readFile(join(MIGRATIONS, '..', 'checks', '1_which_migrations_ran.sql'), 'utf8');
  let c = (await setup(check)).rows;
  ok('with everything run, every line says ran, and says what the file does', c.length === migrationFiles.length && c.every((x) => /^ran on /.test(x.status) && x.what_it_does.length > 5), JSON.stringify(c.filter((x) => !/^ran on /.test(x.status)).map((x) => x.number)));
  // The newest two not run yet: the ordinary case.
  await setup(`DELETE FROM public.applied_migrations WHERE name >= '072'`);
  c = (await setup(check)).rows;
  ok('a file after the last one run says: run this file', c.filter((x) => x.number >= '072').every((x) => x.status === 'NOT RUN — run this file'), JSON.stringify(c.slice(-2)));
  // An old one with no record, though later ones have run: running it alone would put old versions back.
  await setup(`DELETE FROM public.applied_migrations WHERE name LIKE '020_%'`);
  c = (await setup(check)).rows;
  const old = c.find((x) => x.number === '020');
  ok('an old file with later ones already run says: do not run it alone', /^NOT RUN, but later numbers have run/.test(old?.status ?? '') && /tell Claude/.test(old.status), JSON.stringify(old));
}

report();
