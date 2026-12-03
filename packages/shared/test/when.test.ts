import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dayLabel, openWindows, pkClock, pkNow, WINDOWS, whenLabel, windowLabel } from '../src/index.ts';

test('the seven windows read the way the database writes them', () => {
  // Must match public.window_text() in the days_profiles_again migration.
  assert.deepEqual(WINDOWS.map(windowLabel), ['8–10am', '10am–12pm', '12–2pm', '2–4pm', '4–6pm', '6–8pm', '8–10pm']);
});

test("Pakistan's today, whatever the phone's own clock", () => {
  assert.deepEqual(pkNow(new Date('2026-10-31T20:30:00Z')), { date: '2026-11-01', hour: 1 });
  assert.deepEqual(pkNow(new Date('2026-10-31T04:00:00Z')), { date: '2026-10-31', hour: 9 });
});

test('days are named as the notification names them', () => {
  assert.equal(dayLabel('2026-10-31', '2026-10-31'), 'Today');
  assert.equal(dayLabel('2026-11-01', '2026-10-31'), 'Tomorrow');
  assert.equal(dayLabel('2026-11-07', '2026-10-31'), 'Sat 7 Nov');
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
});

test('a window that has started can no longer be chosen today', () => {
  assert.deepEqual(openWindows('2026-10-31', { date: '2026-10-31', hour: 13 }), [14, 16, 18, 20]);
  assert.deepEqual(openWindows('2026-10-31', { date: '2026-10-31', hour: 21 }), []);
  assert.deepEqual(openWindows('2026-11-01', { date: '2026-10-31', hour: 21 }), [...WINDOWS]);
});

test('when a job is wanted, on every screen', () => {
  assert.equal(whenLabel({ when_kind: 'now' }), 'As soon as possible');
  assert.equal(whenLabel({ when_kind: 'later', when_date: '2026-11-07', when_from: 10 }, '2026-10-31'), 'Sat 7 Nov, 10am–12pm');
  assert.equal(whenLabel({ when_kind: 'today', when_date: '2026-10-31', when_from: 18 }, '2026-10-31'), 'Today, 6–8pm');
  // An older job: the part of the day, read from its date.
  assert.equal(whenLabel({ when_kind: 'tomorrow', when_part: 'morning', when_date: '2026-11-01' }, '2026-11-01'), 'Today, morning');
  assert.equal(whenLabel({ when_kind: 'today', when_part: 'evening' }, '2026-11-01'), 'Today, evening');
});

test("a moment on Pakistan's clock, for \"from 3:45pm\" lines", () => {
  assert.equal(pkClock('2026-11-11T10:45:00Z'), '3:45pm');
  assert.equal(pkClock('2026-11-11T19:05:00Z'), '12:05am');
  assert.equal(pkClock('2026-11-11T02:00:00Z'), '7:00am');
});

// A168: the hours jobs run are the office's to change, so the screens ask the database.
test('an hour is said the way the database says it', async () => {
  const { hourText } = await import('../src/index.ts');
  // Must match public.hour_text() in 076_job_hours.sql.
  assert.deepEqual([5, 7, 10, 12, 20, 22, 23, 0, 24].map(hourText), ['5am', '7am', '10am', '12pm', '8pm', '10pm', '11pm', '12am', '12am']);
});

test('the hours as built are 7am to 10pm, and a job is for tomorrow from 9pm', async () => {
  const { DAY_HOURS, asapDay } = await import('../src/index.ts');
  assert.deepEqual(DAY_HOURS, { opens: 7, closes: 22, last_post: 21 });
  assert.equal(asapDay({ date: '2026-12-03', hour: 20 }), '2026-12-03');
  assert.equal(asapDay({ date: '2026-12-03', hour: 21 }), '2026-12-04');
});

test('the day a job is for follows the hour the database gives', async () => {
  const { asapDay } = await import('../src/index.ts');
  // Jobs end at 11pm: 9pm is still today. Jobs end at 8pm: 7pm is already tomorrow.
  assert.equal(asapDay({ date: '2026-12-03', hour: 21 }, 22), '2026-12-03');
  assert.equal(asapDay({ date: '2026-12-03', hour: 22 }, 22), '2026-12-04');
  assert.equal(asapDay({ date: '2026-12-03', hour: 19 }, 19), '2026-12-04');
});

test('only an answer that makes sense changes what a screen says', async () => {
  const { readDayHours } = await import('../src/index.ts');
  assert.deepEqual(readDayHours({ opens: 8, closes: 23, last_post: 22 }), { opens: 8, closes: 23, last_post: 22 });
  // While testing the office may choose any hours (A169): midnight to midnight is all day and all night.
  assert.deepEqual(readDayHours({ opens: 0, closes: 24, last_post: 23 }), { opens: 0, closes: 24, last_post: 23 });
  assert.deepEqual(readDayHours({ opens: 11, closes: 13, last_post: 12 }), { opens: 11, closes: 13, last_post: 12 });
  for (const bad of [null, undefined, 'x', {}, { opens: 7, closes: 22 }, { opens: '7', closes: 22, last_post: 21 },
    { opens: 7.5, closes: 22, last_post: 21 }, { opens: 7, closes: 25, last_post: 24 }, { opens: 0, closes: 24, last_post: 24 }, { opens: 22, closes: 7, last_post: 6 },
    { opens: 7, closes: 22, last_post: 23 }]) {
    assert.equal(readDayHours(bad), null, JSON.stringify(bad));
  }
});
