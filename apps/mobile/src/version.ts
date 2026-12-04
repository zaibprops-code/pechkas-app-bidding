import Constants from 'expo-constants';
import { migrationNumber } from './dbversion';

/**
 * Which copy of the app this is, and which database it expects.
 *
 * NEWEST_MIGRATION is the last file in supabase/migrations/ when this copy
 * was built. `npm run check` fails if it is not, so it cannot be forgotten
 * when a migration is added. The Me screen compares its NUMBER with the
 * database's own record (public.db_version()) and says plainly when the
 * database is behind — the owner runs migrations by hand, and a skipped one
 * makes whole features quietly do nothing. Migrations are numbered 001, 002 …
 * (073); the next one is the next number.
 */
export const NEWEST_MIGRATION = '078_cnic_checked_by_pechkas';
/** Its number: what "is the database up to date?" compares (src/dbversion.ts). */
export const NEWEST_NUMBER = migrationNumber(NEWEST_MIGRATION);

const extra = (Constants.expoConfig?.extra ?? {}) as { commit?: string | null; builtAt?: string | null };

/** The first seven letters of the commit Expo built, or null when run locally. */
export const COMMIT = typeof extra.commit === 'string' && extra.commit ? extra.commit.slice(0, 7) : null;
export const BUILT_AT = extra.builtAt ?? null;
export const APP_VERSION = Constants.expoConfig?.version ?? '';
