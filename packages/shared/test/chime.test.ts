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
