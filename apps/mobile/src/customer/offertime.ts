/**
 * An offer's time on her screen. No phone in here, so it can be tested (offertime.test.ts).
 *
 * A176: an offer waits a long time for her to look (the database's offer_minutes), and once it is
 * on her screen it has a short one (offer_seconds, handed to the phone as `life`). Every time
 * here is the database's: `now` is the phone's clock already corrected.
 */
type Timed = { expires_at: string; created_at?: string };

/**
 * When an offer's time on her screen began. A176: once she is looking, an offer has `life`
 * seconds, so it began that long before it ends (or when he made it, if that is later: an offer
 * with less time than that keeps what it had). On an older database (`life` null) it is the whole
 * wait since he made it.
 */
export function beganAt(o: Timed, life?: number | null) {
  const ends = new Date(o.expires_at).getTime();
  const made = o.created_at ? new Date(o.created_at).getTime() : ends - 600000;
  return life ? Math.max(made, ends - life * 1000) : made;
}

/** How much of an offer's time is used, 0 to 1: the share of Choose that is darker. */
export function usedOf(o: Timed, now: number, life?: number | null) {
  const ends = new Date(o.expires_at).getTime();
  const total = Math.max(1000, ends - beganAt(o, life));
  return Math.max(0, Math.min(1, 1 - (ends - now) / total));
}

/** The time left, for a screen reader: "42 seconds", "3 minutes". */
export function leftWords(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  if (sec < 60) return `${sec} ${sec === 1 ? 'second' : 'seconds'}`;
  const min = Math.ceil(sec / 60);
  return `${min} ${min === 1 ? 'minute' : 'minutes'}`;
}

/** Minutes and seconds left, "4:07". */
export function leftText(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
