import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { mayChime } from './chime';

/**
 * The sound a customer hears when a new offer arrives while she has her
 * job open (A147). One short file in the app (`assets/sounds/offer.mp3`),
 * played through expo-audio, which the app already has for voice notes, so
 * it reaches phones by an update with no new build. Changing the sound is
 * replacing the file.
 *
 * The sound is "Ringing", the owner's choice (A157, 1 December 2026, after
 * many rounds by ear): three soft water drops, each a nearly pure note that
 * bends up into its pitch and keeps ringing, so the three build into one
 * chord. One second, mono, as loud as the well-known ride app's offer sound
 * he measured it against, and Pechkas' own: made from nothing by
 * `scripts/offer-sound.py`, which makes the same file again, sample for
 * sample.
 *
 * How it behaves, on purpose:
 * - **Only while she is looking at the job** (Waiting.tsx calls it for offers
 *   that arrive while she is there). A closed app is told by the phone's own
 *   notification sound, never this one.
 * - **The same sound for every offer.** People learn a sound by hearing the
 *   same one every time.
 * - **Once for several offers** that come in together, and never twice within
 *   3 seconds (`mayChime()` in src/chime.ts).
 * - **No vibration** (the owner's choice, A157: he heard a mock with a
 *   one-second buzz and preferred the sound alone).
 * - **The phone's silent switch is obeyed** (iPhone), and the media volume
 *   decides how loud it is (Android). Music she is playing dips for a moment
 *   and comes back; it is never stopped.
 * - **Never a reason to fail**: a phone that cannot play it (no audio, a
 *   browser that blocks sound before a tap) simply stays quiet.
 */
let player: AudioPlayer | null = null;
let last = 0;

export function offerChime() {
  const now = Date.now();
  if (!mayChime(now, last)) return;
  last = now;
  try {
    if (!player) player = createAudioPlayer(require('../assets/sounds/offer.mp3'));
    const p = player;
    void Promise.resolve(setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'duckOthers' }))
      .catch(() => {})
      .then(() => p.seekTo(0))
      .then(() => p.play())
      .catch(() => {});
  } catch {
    // quiet is fine
  }
}
