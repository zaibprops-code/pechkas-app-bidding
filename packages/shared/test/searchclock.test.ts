import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clockLead, leastLead, type Reached } from '../../../apps/mobile/src/customer/searchclock.ts';

// A search announced at T that reaches everyone 150 seconds later, 5 km growing to 40 km.
const T = Date.parse('2026-12-03T08:00:00Z');
const answer = (secondsIn: number, gotAt: number, more: Partial<Reached> = {}): Reached => ({
  reach_m: Math.round(5000 + (35000 * secondsIn) / 150),
  start_m: 5000,
  full_m: 40000,
  announced_at: new Date(T).toISOString(),
  full_at: new Date(T + 150000).toISOString(),
  got_at: gotAt,
  ...more,
});

test("the answer says the database's time, whatever the phone's clock says", () => {
  // 43 seconds in by the database; the phone, 17 seconds behind, thinks it is 26 seconds in.
  const lead = clockLead(answer(43, T + 26000));
  assert.ok(lead !== null && Math.abs(lead + 17000) < 10, String(lead));
  // A phone 20 seconds ahead.
  const ahead = clockLead(answer(4, T + 24000));
  assert.ok(ahead !== null && Math.abs(ahead - 20000) < 10, String(ahead));
  // A right clock, and an answer that took 300 ms to arrive.
  const right = clockLead(answer(10, T + 10300));
  assert.ok(right !== null && Math.abs(right - 300) < 10, String(right));
});

test('an answer that cannot say the time says nothing', () => {
  assert.equal(clockLead(answer(10, T + 10000, { got_at: undefined })), null);
  assert.equal(clockLead(answer(10, T + 10000, { goes_out_at: new Date(T + 3600000).toISOString() })), null);
  assert.equal(clockLead(answer(0, T)), null); // not started
  assert.equal(clockLead(answer(150, T + 150000)), null); // reaching everyone: any later time looks the same
  assert.equal(clockLead(answer(200, T + 200000, { reach_m: 40000 })), null);
  assert.equal(clockLead(answer(10, T + 10000, { full_m: 5000 })), null); // the search does not grow
  assert.equal(clockLead(answer(10, T + 10000, { full_at: new Date(T).toISOString() })), null);
  assert.equal(clockLead(answer(10, T + 10000, { announced_at: 'not a time' })), null);
});

test('the smallest reading is kept: an answer that arrived slowly never moves the clock', () => {
  let lead: number | null = null;
  lead = leastLead(lead, answer(5, T + 5000 + 2000)); // 2 s on the way
  assert.ok(lead !== null && Math.abs(lead - 2000) < 10);
  lead = leastLead(lead, answer(10, T + 10000 + 250)); // a quick one
  assert.ok(lead !== null && Math.abs(lead - 250) < 10);
  lead = leastLead(lead, answer(15, T + 15000 + 4000)); // a slow one: ignored
  assert.ok(lead !== null && Math.abs(lead - 250) < 10);
  lead = leastLead(lead, answer(150, T + 150000)); // says nothing: kept
  assert.ok(lead !== null && Math.abs(lead - 250) < 10);
  assert.equal(leastLead(null, answer(150, T + 150000)), null);
});
