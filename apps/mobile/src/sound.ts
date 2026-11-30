import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { chimeKind } from './chime';

/**
 * The sound a customer hears when a new offer arrives while she has her
 * job open (A147). Two short files in the app, played through expo-audio,
 * which the app already has for voice notes, so they reach phones by an
 * update with no new build. Changing the sound is replacing the files.
 *
 * The sound is Pechkas' own (30 November 2026), made from nothing by
 * `scripts/offer-sound.py`, which makes the same files again: a soft,
 * in-tune keyboard tone, about two seconds, five notes that move up, step
 * down and up again, ending on a chord (sound 1 of the three sent to the
 * owner; he has not chosen yet). Mono, −12 LUFS: loud enough for a phone's
 * small speaker, never an alarm.
 *
 * How it behaves, on purpose:
 * - **Only while she is looking at the job** (Waiting.tsx calls it for offers
 *   that arrive while she is there). A closed app is told by the phone's own
 *   notification sound, never this one.
 * - **The whole sound for the first offer; only its ending for the next
 *   ones** (`offer-short.mp3`, its last two notes, 1 second) while a sound
 *   played within a minute (`chimeKind()` in src/chime.ts), so five offers are not five tunes.
 * - **Once for several offers** that come in together, and never twice within
 *   3 seconds.
 * - **The phone's silent switch is obeyed** (iPhone), and the media volume
 *   decides how loud it is (Android). Music she is playing dips for a moment
 *   and comes back; it is never stopped.
 * - **Never a reason to fail**: a phone that cannot play it (no audio, a
 *   browser that blocks sound before a tap) simply stays quiet.
 */
const players: { full?: AudioPlayer; short?: AudioPlayer } = {};
let last = 0;

function playerFor(kind: 'full' | 'short'): AudioPlayer {
  if (!players[kind]) {
    players[kind] = createAudioPlayer(
      kind === 'full' ? require('../assets/sounds/offer.mp3') : require('../assets/sounds/offer-short.mp3'),
    );
  }
  return players[kind] as AudioPlayer;
}

export function offerChime() {
  const now = Date.now();
  const kind = chimeKind(now, last);
  if (!kind) return;
  last = now;
  try {
    const p = playerFor(kind);
    void Promise.resolve(setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'duckOthers' }))
      .catch(() => {})
      .then(() => p.seekTo(0))
      .then(() => p.play())
      .catch(() => {});
  } catch {
    // quiet is fine
  }
}
