import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { chimeKind, GAP_MS, SHORT_WITHIN_MS } from '../../../apps/mobile/src/chime.ts';

const mobile = new URL('../../../apps/mobile/', import.meta.url).pathname;

test('the offer sound: whole the first time, its ending after, never twice at once', () => {
  const t = 1_000_000;
  assert.equal(chimeKind(t, 0), 'full');
  assert.equal(chimeKind(t + 500, t), null);
  assert.equal(chimeKind(t + GAP_MS - 1, t), null);
  assert.equal(chimeKind(t + GAP_MS, t), 'short');
  assert.equal(chimeKind(t + SHORT_WITHIN_MS - 1, t), 'short');
  assert.equal(chimeKind(t + SHORT_WITHIN_MS, t), 'full');
});

test('both sound files are in the app, small, and the player names them', () => {
  for (const f of ['offer.mp3', 'offer-short.mp3']) {
    const size = statSync(`${mobile}assets/sounds/${f}`).size;
    assert.ok(size > 4000 && size < 60_000, `${f} is ${size} bytes`);
  }
  const src = readFileSync(`${mobile}src/sound.ts`, 'utf8');
  assert.match(src, /assets\/sounds\/offer\.mp3/);
  assert.match(src, /assets\/sounds\/offer-short\.mp3/);
  assert.match(src, /chimeKind/);
});
