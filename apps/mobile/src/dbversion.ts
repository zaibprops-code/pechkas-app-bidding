/**
 * Reading the database's own record of which migrations have run
 * (public.db_version()). Kept apart from version.ts so it can be tested
 * without a phone.
 *
 * Migrations are numbered since 073 (the owner's request: "I have run up to
 * 72, the next is 73"): a file is NNN_what_it_does.sql, and the app compares
 * NUMBERS. Before 073 the files began with a made-up date
 * (20261015000000_…) and db_version() said only `newest`, an old name.
 */

/** '073_numbered_migrations' → 73. Anything else, an old dated name included, is 0. */
export function migrationNumber(name: unknown): number {
  const m = typeof name === 'string' ? /^(\d{3})_/.exec(name) : null;
  return m ? Number(m[1]) : 0;
}

/**
 * The number of the newest migration the database has run, from what
 * db_version() answered, or null when the answer says nothing clear (then
 * nobody is stopped).
 *
 * - A database that has run 073 answers with `number`.
 * - One that has not answers only `newest`, a name. An old dated name means
 *   "before the numbering", which is 0: every copy of the app that compares
 *   numbers needs 073 at least, so that database is behind.
 */
export function dbNumber(answer: unknown): number | null {
  if (!answer || typeof answer !== 'object') return null;
  const a = answer as { number?: unknown; newest?: unknown };
  if (typeof a.number === 'number' && Number.isFinite(a.number)) return a.number;
  if (typeof a.newest === 'string') return migrationNumber(a.newest);
  // A database with no migration recorded at all says newest: null.
  if (a.newest === null) return 0;
  return null;
}
