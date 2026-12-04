import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doorStep } from '../../../apps/mobile/src/customer/doorstep.ts';

const mobile = new URL('../../../apps/mobile/', import.meta.url).pathname;
const read = (f: string) => readFileSync(mobile + f, 'utf8');
const at = { arrived: true, locked: false, coming: false, asked: false, faceNeeded: true, hasCode: true };

test('at her door the sheet shows one thing at a time (A179)', () => {
  assert.equal(doorStep({ ...at, arrived: false }), null, 'before he arrives, nothing is asked of her');
  assert.equal(doorStep(at), 'come', 'first: come to the door');
  assert.equal(doorStep({ ...at, coming: true }), 'face', 'then: is this the man in the photo');
  assert.equal(doorStep({ ...at, coming: true, faceNeeded: false }), 'code', 'then: the start code');
});

test('the code never shows before she has answered about his photo', () => {
  for (const coming of [true, false]) for (const asked of [true, false]) assert.notEqual(doorStep({ ...at, coming, asked }), 'code');
});

test('when he reported nobody answers, that card asks her to come, not this one', () => {
  assert.equal(doorStep({ ...at, asked: true }), 'face');
});

test('a locked code shows no step: the warning stands in', () => {
  assert.equal(doorStep({ ...at, coming: true, faceNeeded: false, locked: true }), null);
});

test('an account with no photo to check goes from the door to the code', () => {
  assert.equal(doorStep({ ...at, coming: true, faceNeeded: false }), 'code');
  assert.equal(doorStep({ ...at, coming: true, faceNeeded: false, hasCode: false }), null);
});

test('the sheet holds only the step; the rest is the Job details page (A179)', () => {
  const sheet = read('src/customer/Coming.tsx');
  assert.match(sheet, /doorStep\(/, 'the sheet asks the one rule');
  assert.match(sheet, /part="now"/, 'the sheet draws only what cannot wait');
  assert.match(sheet, /part="more"/, 'the Job details page draws the rest');
  assert.match(sheet, />Job details</, 'the row that opens it');
  assert.match(sheet, /accessibilityLabel="Emergency"/, 'Emergency stays on the sheet at every step');
  // Taken off as second ways to the same place: nothing may bring them back unnoticed.
  assert.doesNotMatch(sheet, /Any note for/);
  assert.doesNotMatch(sheet, /label="Safety"/);
  const page = read('app/job/[id].tsx');
  assert.match(page, /view === 'details'/, 'the job screen opens the details page');
});
