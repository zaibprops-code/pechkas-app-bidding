import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

/**
 * The sound a customer hears when a new offer arrives while she has her
 * job open (A147). One short file in the app (`assets/sounds/offer.mp3`),
 * played through expo-audio, which the app already has for voice notes, so
 * it reaches phones by an update with no new build. The owner has not
 * chosen the final sound yet: this file is a placeholder, and changing it is
 * replacing the file.
 *
 * Never a reason to fail: a phone that cannot play it (no audio, a browser
 * that blocks sound before a tap) simply stays quiet.
 */
let player: AudioPlayer | null = null;

export function offerChime() {
  try {
    if (!player) player = createAudioPlayer(require('../assets/sounds/offer.mp3'));
    void Promise.resolve(player.seekTo(0))
      .then(() => player?.play())
      .catch(() => {});
  } catch {
    // quiet is fine
  }
}
