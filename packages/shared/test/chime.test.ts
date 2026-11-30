import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mayChime, GAP_MS } from '../../../apps/mobile/src/chime.ts';

const mobile = new URL('../../../apps/mobile/', import.meta.url).pathname;

test('the offer sound plays for every offer, but never twice at once', () => {
  const t = 1_000_000;
  assert.equal(mayChime(t, 0), true);
  assert.equal(mayChime(t + 500, t), false);
  assert.equal(mayChime(t + GAP_MS - 1, t), false);
  assert.equal(mayChime(t + GAP_MS, t), true);
  assert.equal(mayChime(t + 60_000, t), true);
});

test('one sound file is in the app, small, and the player names it', () => {
  const size = statSync(`${mobile}assets/sounds/offer.mp3`).size;
  assert.ok(size > 4000 && size < 60_000, `offer.mp3 is ${size} bytes`);
  // One sound for every offer (A157): the short version is gone and nothing asks for it.
  assert.equal(existsSync(`${mobile}assets/sounds/offer-short.mp3`), false);
  const src = readFileSync(`${mobile}src/sound.ts`, 'utf8');
  assert.match(src, /assets\/sounds\/offer\.mp3/);
  assert.doesNotMatch(src, /offer-short/);
  assert.match(src, /mayChime/);
  // No vibration with it (A157).
  assert.doesNotMatch(src, /Vibration\.|expo-haptics/);
});

test('the offer notification rings with the same sound, and the three places agree on its names (A158)', () => {
  // The same master as the in-app file, as a .wav (an iPhone's notification cannot play an mp3).
  const size = statSync(`${mobile}assets/sounds/pechkas_offer.wav`).size;
  assert.ok(size > 50_000 && size < 400_000, `pechkas_offer.wav is ${size} bytes`);
  const app = JSON.parse(readFileSync(`${mobile}app.json`, 'utf8')).expo;
  const plugin = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-notifications')[1];
  assert.deepEqual(plugin.sounds, ['./assets/sounds/pechkas_offer.wav']);
  const phone = readFileSync(`${mobile}src/notifications.ts`, 'utf8');
  assert.match(phone, /OFFERS_CHANNEL = 'offers'/);
  assert.match(phone, /OFFER_SOUND = 'pechkas_offer\.wav'/);
  assert.match(phone, /setNotificationChannelAsync\(OFFERS_CHANNEL/);
  // While the app is open the notification stays quiet, so she never hears it twice.
  assert.match(phone, /shouldPlaySound: false/);
  const sql = readFileSync(new URL('../../../supabase/migrations/20261227000000_offer_sound.sql', import.meta.url), 'utf8');
  assert.match(sql, /WHEN p_kind = 'offer' THEN 'pechkas_offer\.wav' ELSE 'default'/);
  assert.match(sql, /WHEN p_kind = 'offer' THEN 'offers' ELSE 'jobs'/);
});
