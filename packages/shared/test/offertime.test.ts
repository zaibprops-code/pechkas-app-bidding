import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beganAt, leftText, leftWords, usedOf } from '../../../apps/mobile/src/customer/offertime.ts';

const mobile = new URL('../../../apps/mobile/', import.meta.url).pathname;
const T = Date.parse('2026-12-04T10:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();

test('once she is looking, an offer has its short time (A176)', () => {
  // He offered at 10:00; she opened her job at 10:07 and the database gave the offer 60 seconds.
  const o = { created_at: iso(T), expires_at: iso(T + 8 * 60_000) };
  assert.equal(beganAt(o, 60), T + 7 * 60_000);
  assert.equal(usedOf(o, T + 7 * 60_000, 60), 0);
  assert.equal(usedOf(o, T + 7 * 60_000 + 30_000, 60), 0.5);
  assert.equal(usedOf(o, T + 8 * 60_000, 60), 1);
  assert.equal(usedOf(o, T + 9 * 60_000, 60), 1);
});

test('an offer with less time than that keeps what it had', () => {
  // Made 20 seconds before it ends: the button starts where its own time began, never before.
  const o = { created_at: iso(T), expires_at: iso(T + 20_000) };
  assert.equal(beganAt(o, 60), T);
  assert.equal(usedOf(o, T + 10_000, 60), 0.5);
});

test('on a database without the short time, it is the whole wait since he made it', () => {
  const o = { created_at: iso(T), expires_at: iso(T + 10 * 60_000) };
  assert.equal(beganAt(o, null), T);
  assert.equal(usedOf(o, T + 5 * 60_000, null), 0.5);
  assert.equal(usedOf(o, T + 5 * 60_000), 0.5);
});

test('a phone whose clock is wrong still counts right, because the time is the database’s', () => {
  // The phone is 40 seconds ahead; the screens take that off before asking.
  const o = { created_at: iso(T), expires_at: iso(T + 60_000) };
  const phone = T + 40_000 + 15_000;
  assert.equal(usedOf(o, phone - 40_000, 60), 0.25);
});

test('the time left is said in minutes and seconds', () => {
  assert.equal(leftText(59_400), '1:00');
  assert.equal(leftText(42_000), '0:42');
  assert.equal(leftText(0), '0:00');
  assert.equal(leftText(-5), '0:00');
  assert.equal(leftText(9 * 60_000 + 41_000), '9:41');
  assert.equal(leftWords(42_000), '42 seconds');
  assert.equal(leftWords(1_000), '1 second');
  assert.equal(leftWords(60_000), '1 minute');
  assert.equal(leftWords(3 * 60_000), '3 minutes');
});

test('her screens start the short time, and only her job’s own screens do', () => {
  const read = (f: string) => readFileSync(mobile + f, 'utf8');
  // The one place her offers are read for the waiting and choosing screens tells the database she is looking.
  assert.match(read('src/customer/Waiting.tsx'), /rpc\('offers_seen'/);
  // Home and My jobs only count offers: they must never start an offer's clock.
  for (const f of ['app/index.tsx', 'app/jobs.tsx']) assert.doesNotMatch(read(f), /offers_seen/);
  // The profile page keeps counting the same offer, and says so when it has run out.
  const profile = read('app/technician/[offer].tsx');
  assert.match(profile, /left on this offer/);
  assert.match(profile, /This offer has run out/);
});

test('an offer card says nothing the owner had taken off (A177)', () => {
  const read = (f: string) => readFileSync(mobile + f, 'utf8');
  // Only what is drawn: a line of comment may still say why something went.
  const drawn = (f: string) => read(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  for (const f of ['src/customer/Choose.tsx', 'src/customer/Waiting.tsx']) {
    const t = drawn(f);
    // No time in figures on Choose: the button's own darker yellow is the time.
    assert.doesNotMatch(t, /leftText/, f);
    // No line about time under "Choose a technician", and none about the door photo.
    assert.doesNotMatch(t, /waits a short time/i, f);
    assert.doesNotMatch(t, /from his photo/i, f);
  }
});
