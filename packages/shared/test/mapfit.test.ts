import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraZoom, cameraZoomAcross, fitRegion, shownLatitude, waitingSpan, SPAN_STREET, SPAN_CITY } from '../../../apps/mobile/src/components/mapfit.ts';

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

test("the camera an Android map is made with shows the same place as the region", () => {
  // At zoom z Google draws the world 256 × 2^z points wide: the points one degree of latitude takes.
  const pointsPerDegree = (z: number, lat: number) => (256 * 2 ** z) / (360 * Math.cos((lat * Math.PI) / 180));
  for (const [span, h] of [[0.0091, 844], [0.9, 844], [0.012, 180], [0.03, 640]] as const) {
    const z = cameraZoom(span, h, E11.latitude);
    assert.ok(Math.abs(pointsPerDegree(z, E11.latitude) * span - h) < 1e-6, `${span}° in ${h} points`);
  }
  // Her street on the waiting screen is a street-level zoom, nowhere near the city's 10.
  const street = cameraZoom((SPAN_STREET * 844) / 371, 844, E11.latitude);
  assert.ok(street > 16.5 && street < 17, String(street));
  // Half the span is one zoom step closer; twice the box is one step closer too.
  assert.ok(close(cameraZoom(0.01, 800, 33.7) - cameraZoom(0.02, 800, 33.7), 1));
  assert.ok(close(cameraZoom(0.02, 1600, 33.7) - cameraZoom(0.02, 800, 33.7), 1));
  // A box of the region's own shape gets the same zoom from its width as from its height.
  const r = fitRegion(E11, 0.02, 390, 844);
  assert.ok(Math.abs(cameraZoomAcross(r.longitudeDelta, 390) - cameraZoom(0.02, 844, E11.latitude)) < 1e-9);
  // Never a number Google refuses.
  assert.equal(cameraZoom(0, 844, 33.7), 20);
  assert.equal(cameraZoom(5000, 1, 33.7), 2);
});
