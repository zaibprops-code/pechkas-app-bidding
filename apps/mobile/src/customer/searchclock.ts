/**
 * What time the database thinks it is, read from the search's own answer. No phone in here, so it
 * can be tested.
 *
 * The waiting screen counts down to `full_at` and draws its map by how much of the search's time
 * has gone. Both are the DATABASE's times, and a phone's clock can be many seconds wrong (set by
 * hand, or a network that never corrects it): then the clock opens at 2:47 or 2:10 instead of
 * 2:30, and the map can open further out than her street. The answer itself says how far the search
 * had reached (`reach_m`, growing evenly from `start_m` to `full_m` between `announced_at` and
 * `full_at`), so it says what the database's time was when it answered.
 *
 * `clockLead()` is how far the phone's clock was ahead of that when the answer arrived (negative:
 * behind), in milliseconds, or null when the answer cannot say (not searching yet, or already
 * reaching everyone). The answer took a moment to arrive, so every reading is a little too big:
 * `leastLead()` keeps the smallest one seen, which is the nearest to the truth.
 */
export type Reached = {
  reach_m: number;
  start_m: number;
  full_m: number;
  announced_at: string;
  full_at: string;
  goes_out_at?: string | null;
  /** When this phone received the answer, by its own clock (milliseconds). */
  got_at?: number;
};

export function clockLead(s: Reached): number | null {
  if (typeof s.got_at !== 'number' || s.goes_out_at) return null;
  const grows = s.full_m - s.start_m;
  if (!(grows > 0) || !(s.reach_m > s.start_m) || !(s.reach_m < s.full_m)) return null;
  const start = new Date(s.announced_at).getTime();
  const full = new Date(s.full_at).getTime();
  if (!(full > start)) return null;
  return s.got_at - (start + ((s.reach_m - s.start_m) / grows) * (full - start));
}

export function leastLead(before: number | null, s: Reached): number | null {
  const lead = clockLead(s);
  if (lead === null || !Number.isFinite(lead)) return before;
  return before === null ? lead : Math.min(before, lead);
}
