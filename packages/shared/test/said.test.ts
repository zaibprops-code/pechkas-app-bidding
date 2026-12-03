import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESCRIPTION_MAX, SAYS_ENOUGH, saidWords, stillSaid, withSaid, type Said } from '../../../apps/mobile/src/post/said.ts';

/**
 * A164: what she typed in Search is already her description. These are the
 * rules of apps/mobile/src/post/said.ts, and the places the screens use them.
 */
const mobile = new URL('../../../apps/mobile/', import.meta.url).pathname;
const EMPTY: Said = { description: '', said: null, media: [], house: '', sector: null, lat: null, lng: null, step: 1 };
const HOME = { house: 'House 12', sector: 'F-11', lat: 33.68, lng: 72.99 };
const tapped = { named: true, changed: true };

test('a job tapped by name with enough words goes straight on', () => {
  const known = withSaid({ ...EMPTY, ...HOME }, 'tap leaking badly', tapped);
  assert.equal(known.description, 'tap leaking badly');
  assert.equal(known.step, 3, 'her address is known: the price');
  assert.equal(stillSaid(known), true);
  const unknown = withSaid(EMPTY, 'tap leaking badly', tapped);
  assert.equal(unknown.step, 2, 'no address yet: the map');
  // Half an address is no address: the house, the sector and the pin are all needed.
  for (const part of [{ house: ' ' }, { sector: null }, { lat: null }, { lng: null }]) {
    assert.equal(withSaid({ ...EMPTY, ...HOME, ...part }, 'tap leaking badly', tapped).step, 2);
  }
});

test('too few letters, or no job named, still asks her to show the problem', () => {
  const few = withSaid({ ...EMPTY, ...HOME }, 'tap', tapped);
  assert.equal(few.step, 1);
  assert.equal(few.description, 'tap', 'her word is in the box all the same');
  assert.equal(withSaid({ ...EMPTY, ...HOME }, 'x'.repeat(SAYS_ENOUGH - 1), tapped).step, 1);
  assert.equal(withSaid({ ...EMPTY, ...HOME }, 'x'.repeat(SAYS_ENOUGH), tapped).step, 3);
  // "Not on the list?": the kind of work only. A voice note says more than a few words.
  const unnamed = withSaid({ ...EMPTY, ...HOME }, 'the thing on the roof hums', { named: false, changed: true });
  assert.equal(unnamed.step, 1);
  assert.equal(unnamed.description, 'the thing on the roof hums');
});

test('her own words, voice note or photo are never replaced', () => {
  const typed = { ...EMPTY, ...HOME, description: 'The kitchen tap drips all night' };
  assert.equal(withSaid(typed, 'tap leaking badly', tapped), typed);
  const recorded = { ...EMPTY, ...HOME, media: [{ kind: 'voice' }] };
  assert.equal(withSaid(recorded, 'tap leaking badly', tapped), recorded);
  // Words from an earlier search that she then edited are hers.
  const edited = { ...withSaid({ ...EMPTY, ...HOME }, 'tap leaking badly', tapped), description: 'tap leaking badly, since Monday' };
  assert.equal(stillSaid(edited), false);
  assert.equal(withSaid(edited, 'fan not working', tapped).description, 'tap leaking badly, since Monday');
});

test('search words belong to the job tapped from that search', () => {
  const first = withSaid({ ...EMPTY, ...HOME }, 'tap leaking badly', tapped);
  // Searched again and tapped another job: the new words take their place.
  const second = withSaid(first, 'fan not working', tapped);
  assert.equal(second.description, 'fan not working');
  assert.equal(second.said, 'fan not working');
  // Another job chosen from the pictures instead: the old search words go.
  const picked = withSaid(first, undefined, { named: true, changed: true });
  assert.equal(picked.description, '');
  assert.equal(picked.said, null);
  // The same job opened again with nothing typed: nothing is touched.
  assert.equal(withSaid(first, undefined, { named: true, changed: false }), first);
  assert.equal(withSaid(first, '   ', { named: true, changed: false }), first);
});

test('back from Change she stays on her step', () => {
  const onPrice = { ...EMPTY, ...HOME, step: 3 as const };
  const kept = withSaid(onPrice, 'fan not working', { named: true, changed: true, keep: true });
  assert.equal(kept.step, 3);
  assert.equal(kept.description, 'fan not working');
  const onMap = withSaid({ ...EMPTY, step: 2 as const }, 'fan', { named: true, changed: true, keep: true });
  assert.equal(onMap.step, 2);
});

test('the words are one line and never longer than the box', () => {
  assert.equal(saidWords('  tap   leaking\n badly '), 'tap leaking badly');
  assert.equal(saidWords(undefined), '');
  assert.equal(saidWords('x'.repeat(900)).length, DESCRIPTION_MAX);
});

test('the screens use the rule, and the numbers are the form\'s own', () => {
  const post = readFileSync(`${mobile}app/post.tsx`, 'utf8');
  assert.match(post, /withSaid\(next, params\.say/);
  assert.match(post, /stillSaid\(d\) && !d\.media\.length/);
  // The form's own rule for "she has shown the problem", and its box's length.
  assert.match(post, new RegExp(`description\\.trim\\(\\)\\.length >= ${SAYS_ENOUGH}\\b`));
  assert.match(post, new RegExp(`maxLength=\\{${DESCRIPTION_MAX}\\}`));
  // Search hands over what was typed; the pages of pictures hand over nothing.
  assert.match(readFileSync(`${mobile}app/find.tsx`, 'utf8'), /chooseJob\(pick, trade, type, q\.trim\(\)\)/);
  assert.match(readFileSync(`${mobile}src/pick.ts`, 'utf8'), /params\.say = say/);
});
