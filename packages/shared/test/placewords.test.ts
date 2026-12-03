import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPoint, readSuggestions, savedMatches, searchToken } from '../../../apps/mobile/src/post/placewords.ts';

test('places the database sent are shown as they are', () => {
  const got = readSuggestions({ ok: true, on: true, places: [{ id: 'ChIJabcdefghij', name: ' Riwaq ', where: 'Street 1, F-6, Islamabad' }, { id: 'ChIJabcdefghik', name: 'Riwaq Hall', where: '' }] });
  assert.deepEqual(got, [{ id: 'ChIJabcdefghij', name: 'Riwaq', where: 'Street 1, F-6, Islamabad' }, { id: 'ChIJabcdefghik', name: 'Riwaq Hall', where: '' }]);
});

test('no places is an empty list, not "off"', () => {
  assert.deepEqual(readSuggestions({ ok: true, on: true, places: [] }), []);
});

test('anything else is "off", so the phone looks the words up itself', () => {
  for (const answer of [
    { ok: true, on: false },
    { ok: true, on: false, limit: 'month' },
    { ok: false, why: 'Something went wrong. Please try again.' },
    { ok: false, why: 'No connection. Check your signal and try again.' },
    { ok: true, on: true },
    { ok: true, on: true, places: 'many' },
    null,
    undefined,
    'on',
  ]) {
    assert.equal(readSuggestions(answer), 'off', JSON.stringify(answer));
  }
});

test('a place with no id or no name is left out, and five at most are shown', () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ id: `ChIJ${i}abcdefghij`, name: `Place ${i}`, where: 'Islamabad' }));
  const got = readSuggestions({ ok: true, on: true, places: [{ id: '', name: 'No id' }, { id: 'ChIJxabcdefghij', name: '  ' }, { name: 'Nothing' }, null, ...many] });
  assert.ok(Array.isArray(got));
  assert.equal(got.length, 5);
  assert.equal(got[0].name, 'Place 0');
});

test('a spot is read only when it is a real one', () => {
  assert.deepEqual(readPoint({ ok: true, on: true, lat: 33.7294, lng: 73.0931 }), { latitude: 33.7294, longitude: 73.0931 });
  for (const answer of [
    { ok: true, on: false },
    { ok: true, on: true },
    { ok: true, on: true, lat: '33.7', lng: '73.0' },
    { ok: true, on: true, lat: 0, lng: 0 },
    { ok: true, on: true, lat: 133, lng: 73 },
    { ok: true, on: true, lat: Number.NaN, lng: 73 },
    { ok: false, why: 'Something went wrong. Please try again.' },
    null,
  ]) {
    assert.equal(readPoint(answer), null, JSON.stringify(answer));
  }
});

test('a search token is the shape the database and Google accept, and new each time', () => {
  const a = searchToken();
  const b = searchToken();
  assert.match(a, /^[A-Za-z0-9_-]{16,36}$/);
  assert.equal(a.length, 32);
  assert.notEqual(a, b);
  assert.equal(searchToken(() => 0.999999), 'f'.repeat(32));
});

test('saved places are shown while she types only if they fit what she typed', () => {
  const home = { label: 'Home', house: 'House 12', street: 'Street 34', sector: 'F-11' };
  assert.equal(savedMatches('', home), true);
  assert.equal(savedMatches('ri', home), true);
  assert.equal(savedMatches('home', home), true);
  assert.equal(savedMatches('street 34', home), true);
  assert.equal(savedMatches('f-11', home), true);
  assert.equal(savedMatches('F 11 street', home), true);
  assert.equal(savedMatches('riwaq', home), false);
  assert.equal(savedMatches('street 70', home), false);
  assert.equal(savedMatches('office', { label: null, house: '4', street: 'Street 1', sector: 'G-9' }), false);
});
