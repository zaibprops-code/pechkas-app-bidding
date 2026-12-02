import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dbNumber, migrationNumber } from '../../../apps/mobile/src/dbversion.ts';

test('a migration is known by its number', () => {
  assert.equal(migrationNumber('001_foundations'), 1);
  assert.equal(migrationNumber('073_numbered_migrations'), 73);
  assert.equal(migrationNumber('120_something_later'), 120);
  // An old dated name is from before the numbering.
  assert.equal(migrationNumber('20261227000000_offer_sound'), 0);
  assert.equal(migrationNumber(null), 0);
  assert.equal(migrationNumber(''), 0);
});

test('what the database answers becomes a number, or nothing clear', () => {
  // A database that has run 073.
  assert.equal(dbNumber({ number: 73, name: '073_numbered_migrations', newest: '20261227000000_offer_sound', count: 73 }), 73);
  assert.equal(dbNumber({ number: 0, name: null, newest: null, count: 0 }), 0);
  // One that has not: only an old name, so it is before the numbering, and behind.
  assert.equal(dbNumber({ newest: '20261226000000_technician_start', count: 71 }), 0);
  // One whose old db_version() was put back after the rows were renumbered still reads right.
  assert.equal(dbNumber({ newest: '074_next', count: 74 }), 74);
  // No answer stops nobody.
  assert.equal(dbNumber(null), null);
  assert.equal(dbNumber('x'), null);
  assert.equal(dbNumber({}), null);
});

test('this copy of the app goes by the number of its newest migration', () => {
  const src = readFileSync(new URL('../../../apps/mobile/src/version.ts', import.meta.url), 'utf8');
  assert.match(src, /NEWEST_MIGRATION = '\d{3}_[a-z0-9_]+'/);
  assert.match(src, /NEWEST_NUMBER = migrationNumber\(NEWEST_MIGRATION\)/);
  const control = readFileSync(new URL('../../../apps/mobile/src/control.tsx', import.meta.url), 'utf8');
  // Numbers are compared, never names as words: '073_x' < '2026…' as words, which once would have stopped everybody.
  assert.match(control, /has < NEWEST_NUMBER/);
  assert.doesNotMatch(control, /< NEWEST_MIGRATION/);
});
