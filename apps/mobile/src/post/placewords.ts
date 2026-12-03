/**
 * The address search finds places by name (A166, the owner, 3 December 2026:
 * "yes build it"). The phone asks the DATABASE, which asks Google's Places
 * service with a key the app never has (migration 075_place_search). These
 * are the parts with no phone in them, so the tests can read them.
 *
 * The one rule the screen needs: an answer is either places to show, or
 * 'off' — the name search cannot be used just now (no key yet, switched off,
 * the month's free amount used up, Google or the network not answering). On
 * 'off' the phone's own map service is asked instead, as before this was
 * built, so the search box never simply stops working.
 */
export type Suggestion = {
  /** Google's own id for the place: what place_point() is asked with. */
  id: string;
  /** "Riwaq" */
  name: string;
  /** "Street 1, F-6, Islamabad", or nothing. */
  where: string;
};

/** After an 'off', the phone does not ask for names again for this long. */
export const NAMES_OFF_MS = 60_000;

/** What place_suggest() said. Anything not shaped like its answer is 'off'. */
export function readSuggestions(answer: unknown): Suggestion[] | 'off' {
  const a = answer as { ok?: unknown; on?: unknown; places?: unknown } | null;
  if (!a || typeof a !== 'object' || a.ok !== true || a.on !== true || !Array.isArray(a.places)) return 'off';
  const out: Suggestion[] = [];
  for (const p of a.places as { id?: unknown; name?: unknown; where?: unknown }[]) {
    if (!p || typeof p.id !== 'string' || !p.id || typeof p.name !== 'string' || !p.name.trim()) continue;
    out.push({ id: p.id, name: p.name.trim(), where: typeof p.where === 'string' ? p.where.trim() : '' });
  }
  return out.slice(0, 5);
}

/** What place_point() said: the spot, or null when it could not say. */
export function readPoint(answer: unknown): { latitude: number; longitude: number } | null {
  const a = answer as { ok?: unknown; on?: unknown; lat?: unknown; lng?: unknown } | null;
  if (!a || typeof a !== 'object' || a.ok !== true || a.on !== true) return null;
  if (typeof a.lat !== 'number' || typeof a.lng !== 'number' || !Number.isFinite(a.lat) || !Number.isFinite(a.lng)) return null;
  if (Math.abs(a.lat) > 90 || Math.abs(a.lng) > 180 || (a.lat === 0 && a.lng === 0)) return null;
  return { latitude: a.lat, longitude: a.lng };
}

/**
 * A token for one search, from the first letter to the place she taps: Google
 * counts the suggestions and the look-up of one token as one search. It names
 * nobody and is thrown away after the tap. 32 letters and digits, which is
 * the shape the database and Google accept.
 */
export function searchToken(random: () => number = Math.random): string {
  let t = '';
  for (let i = 0; i < 32; i += 1) t += Math.floor(random() * 16).toString(16);
  return t;
}

/**
 * A saved place is shown while she types only if what she typed is in it:
 * its label, its street, its house or its sector. With nothing typed yet,
 * every saved place is shown.
 */
export function savedMatches(typed: string, place: { label?: string | null; street?: string; house?: string; sector?: string }): boolean {
  const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const q = flat(typed);
  if (q.length < 3) return true;
  const all = flat([place.label ?? '', place.house ?? '', place.street ?? '', place.sector ?? ''].join(' '));
  return q.split(' ').every((w) => all.includes(w));
}
