/**
 * What she typed in Search is already her description (A164, the owner, 3
 * December 2026: "build both"). She types "tap leaking badly", taps the job,
 * and lands on the price with her words as the job's description — the way a
 * ride app goes from "where to" straight to the fare.
 *
 * The rules, in one place so the tests can read them:
 *  - her own words win: a voice note, a photo, or words she typed on the form
 *    are never replaced. Only an empty box, or words that came from an earlier
 *    search and were not touched since (`said`), take the new ones;
 *  - a job she tapped by name, with at least 10 letters typed (the database's
 *    own rule for a description), goes straight on: to the price when her
 *    address is known, to the map when it is not;
 *  - fewer letters, or "Not on the list?" (no job named), stays on the first
 *    step with her words in the box: she is still asked to show the problem;
 *  - back from Change (`keep`) she stays on the step she was on;
 *  - search words belong to the job tapped from that search: when the job is
 *    changed any other way, they go.
 */
export type Said = {
  description: string;
  /** The words that came from Search, while the description is still exactly them. */
  said?: string | null;
  media: unknown[];
  house: string;
  sector: string | null;
  lat: number | null;
  lng: number | null;
  step: 1 | 2 | 3;
};

/** The database's own rule for a description that says enough (post_job). */
export const SAYS_ENOUGH = 10;
/** The description box takes this many letters. */
export const DESCRIPTION_MAX = 500;

/** Search words as a description: one line, single spaces, never longer than the box. */
export function saidWords(say: string | undefined | null): string {
  return (say ?? '').replace(/\s+/g, ' ').trim().slice(0, DESCRIPTION_MAX);
}

/** True while the description is still the search's words, untouched. */
export function stillSaid(d: Pick<Said, 'description' | 'said'>): boolean {
  return !!d.said && d.description === d.said;
}

export function withSaid<D extends Said>(d: D, say: string | undefined | null, o: { named: boolean; changed: boolean; keep?: boolean }): D {
  const words = saidWords(say);
  if (!words) return o.changed && stillSaid(d) ? { ...d, description: '', said: null } : d;
  // Hers already: a voice note, a photo, or words she typed on the form herself.
  if (d.media.length || (d.description.trim() && !stillSaid(d))) return d;
  const next = { ...d, description: words, said: words };
  if (o.keep) return next;
  if (!o.named || words.length < SAYS_ENOUGH) return { ...next, step: 1 };
  return { ...next, step: d.house.trim() && d.sector && d.lat !== null && d.lng !== null ? 3 : 2 };
}
