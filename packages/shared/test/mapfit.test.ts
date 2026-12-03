import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitRegion, shownLatitude, waitingSpan, SPAN_STREET, SPAN_CITY } from '../../../apps/mobile/src/components/mapfit.ts';

const E11 = { latitude: 33.699, longitude: 72.975 };
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test('a tall box shows exactly the latitude it was asked for', () => {
  const r = fitRegion(E11, 0.13, 380, 830);
  assert.ok(close(shownLatitude(r, 380, 830), 0.13));
  assert.equal(r.latitude, E11.latitude);
  assert.equal(r.longitude, E11.longitude);
});

test('a square region on a tall box shows far more: the fault this file puts right', () => {
  const square = { ...E11, latitudeDelta: 0.13, longitudeDelta: 0.13 };
  assert.ok(shownLatitude(square, 380, 830) > 0.13 * 1.7);
});

test('her home sits in the middle of the top part of the waiting screen', () => {
  // Waiting.tsx: the map fills the screen, the top part is mapH tall, the middle is moved south.
  const height = 830, width = 380, mapH = 365, zoom = 0.13;
  const centre = { latitude: E11.latitude - (zoom * (height / 2 - mapH / 2)) / height, longitude: E11.longitude };
  const shown = shownLatitude(fitRegion(centre, zoom, width, height), width, height);
  // Pixels from the top of the screen to her home.
  const y = height / 2 - ((E11.latitude - centre.latitude) / shown) * height;
  assert.ok(Math.abs(y - mapH / 2) < 0.5, `her home is drawn ${y} from the top, the middle of the top part is ${mapH / 2}`);
});

test('a wide box, and a box not measured yet', () => {
  const wide = fitRegion(E11, 0.012, 350, 160);
  assert.ok(close(shownLatitude(wide, 350, 160), 0.012));
  const unknown = fitRegion(E11, 0.012, 0, 0);
  assert.ok(unknown.longitudeDelta > 0.012 && unknown.longitudeDelta < 0.016);
});

test('the waiting map opens on her street and draws back evenly to the whole city', () => {
  assert.equal(waitingSpan(0), SPAN_STREET);
  assert.ok(close(waitingSpan(1), SPAN_CITY));
  // Her street at the start: under 500 m from top to bottom of the top part.
  assert.ok(SPAN_STREET * 111000 < 500);
  // Still her own streets ten seconds into a 150-second search.
  assert.ok(waitingSpan(10 / 150) * 111000 < 700);
  // Evenly: each tenth of the time draws back by the same factor.
  const step = waitingSpan(0.1) / waitingSpan(0);
  for (let i = 1; i < 10; i++) assert.ok(Math.abs(waitingSpan((i + 1) / 10) / waitingSpan(i / 10) - step) < 1e-9);
  // Never outside its ends, whatever the clock says (a night job's start is still ahead).
  assert.equal(waitingSpan(-3), SPAN_STREET);
  assert.ok(close(waitingSpan(7), SPAN_CITY));
  assert.ok(close(waitingSpan(NaN), SPAN_CITY));
});
