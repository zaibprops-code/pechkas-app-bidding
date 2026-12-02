// Migrations are numbered: 001_what.sql, 002_what.sql … (A160). The owner runs each one by hand
// and goes by the number, so this holds the numbering:
//   - every file is NNN_what_it_does.sql, the numbers run 001, 002, 003 … with no gap and no repeat;
//   - every file records itself in public.applied_migrations under its own name;
//   - the app's NEWEST_MIGRATION names the newest file, or the Me screen would call an up-to-date
//     database "behind" (or the reverse);
//   - supabase/checks/1_which_migrations_ran.sql, which he pastes into the SQL editor, lists them all.
import { readdir, readFile } from 'node:fs/promises';

const fail = (words) => {
  console.log(`✗ ${words}`);
  process.exit(1);
};

const files = (await readdir('supabase/migrations')).filter((f) => f.endsWith('.sql')).sort();
const names = files.map((f) => f.replace(/\.sql$/, ''));

const odd = files.find((f) => !/^\d{3}_[a-z0-9_]+\.sql$/.test(f));
if (odd) fail(`supabase/migrations/${odd} is not named NNN_what_it_does.sql (three digits, then small letters, digits and _).`);
names.forEach((n, i) => {
  const want = String(i + 1).padStart(3, '0');
  if (n.slice(0, 3) !== want) fail(`The migrations must be numbered 001, 002, 003 … with none missing and none twice: expected ${want}_… where ${n}.sql is. A new migration takes the next number; an old one is never renumbered.`);
});
for (const n of names) {
  const sql = await readFile(`supabase/migrations/${n}.sql`, 'utf8');
  if (!new RegExp(`INSERT INTO public\\.applied_migrations \\(name\\)\\s*VALUES \\('${n}'\\)`).test(sql)) fail(`supabase/migrations/${n}.sql must end by recording itself: INSERT INTO public.applied_migrations (name) VALUES ('${n}') …`);
}
console.log(`✓ ${names.length} migrations, numbered 001 to ${names.at(-1).slice(0, 3)}, each recording itself.`);

const newest = names.at(-1);
const src = await readFile('apps/mobile/src/version.ts', 'utf8');
const said = src.match(/NEWEST_MIGRATION = '([^']+)'/)?.[1];
if (said !== newest) fail(`apps/mobile/src/version.ts says NEWEST_MIGRATION = '${said}', but the newest migration is '${newest}'. Change it.`);
console.log(`✓ The app expects ${newest}, the newest migration.`);

// A file missing from the owner's check would never be reported as "not run". (A file's old dated
// name, kept there beside its number, begins with fourteen digits and is not matched here.)
const check = await readFile('supabase/checks/1_which_migrations_ran.sql', 'utf8');
const listed = [...check.matchAll(/\((\d+), '(\d{3}_[a-z0-9_]+)'/g)].map((m) => ({ number: Number(m[1]), name: m[2] }));
const wrong = listed.find((l) => l.number !== Number(l.name.slice(0, 3)));
if (wrong) fail(`supabase/checks/1_which_migrations_ran.sql gives ${wrong.name} the number ${wrong.number}.`);
const listedNames = listed.map((l) => l.name).sort();
if (JSON.stringify(listedNames) !== JSON.stringify(names)) {
  const missing = names.filter((n) => !listedNames.includes(n));
  const extra = listedNames.filter((n) => !names.includes(n));
  fail(`supabase/checks/1_which_migrations_ran.sql is out of date.${missing.length ? ` Add: ${missing.join(', ')}.` : ''}${extra.length ? ` Remove: ${extra.join(', ')}.` : ''}`);
}
console.log(`✓ The migration check lists all ${names.length} migrations.`);
