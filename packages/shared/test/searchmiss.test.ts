import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MISS_AFTER_MS, MISS_MAX, MISS_MIN, MISS_WORDS, missWords, readSearchAnswer, readSearchWords as readWords } from '../src/work.ts';

/** Shaped like a CNIC, and written in pieces: a number of that shape never enters this repository. */
const FAKE_CNIC = ['35202', '1234567', '1'].join('-');

/**
 * A165: Search learns the words people use. What the phone may tell the
 * database, how it reads the added words back, and that the screen does both.
 */
const root = new URL('../../../', import.meta.url).pathname;

test('only words that could be a search are told, tidied, never a number', () => {
  assert.equal(missWords('  Tonti  tapak rahi '), 'tonti tapak rahi');
  assert.equal(missWords('call 0300-1234567'), 'call', 'a phone number never leaves the phone');
  assert.equal(missWords(FAKE_CNIC), null);
  assert.equal(missWords('x'), null);
  assert.equal(missWords('xy'), 'xy');
  assert.equal(missWords('a'.repeat(MISS_MAX)), 'a'.repeat(MISS_MAX));
  assert.equal(missWords('a'.repeat(MISS_MAX + 1)), null, 'a sentence is not a search: nothing is sent, never a piece of it');
  assert.equal(missWords('a b c d e f'), 'a b c d e f');
  assert.equal(missWords('a b c d e f g'), null);
  assert.ok(MISS_AFTER_MS >= 2000, 'not while she is still typing');
});

test('the phone and the database keep the same limits', () => {
  const sql = readFileSync(`${root}supabase/migrations/074_search_words.sql`, 'utf8');
  assert.match(sql, new RegExp(`length\\(p_tidy\\) BETWEEN ${MISS_MIN} AND ${MISS_MAX}`));
  assert.match(sql, new RegExp(`<= ${MISS_WORDS};`));
  // Nothing is kept until it is switched on: the file itself must leave it off.
  assert.match(sql, /\('search_keep_words', 0, /);
});

test('added words are read carefully', () => {
  assert.deepEqual(readWords({ '12': ['tonti', 'nalka band'], '7': ['kapre'] }), { '12': ['tonti', 'nalka band'], '7': ['kapre'] });
  assert.deepEqual(readWords({}), {});
  assert.equal(readWords(null), null);
  assert.equal(readWords('words'), null);
  assert.equal(readWords([['tonti']]), null);
  // Anything of another shape is left out, the rest kept.
  assert.deepEqual(readWords({ '12': ['tonti', 5, '', 'x'.repeat(81)], job: ['a'], '3': 'tap', '4': [] }), { '12': ['tonti'] });
});

test('the phone sends nothing unless the database clearly says it is keeping', () => {
  assert.deepEqual(readSearchAnswer({ keep: true, words: { '3': ['chilamchi'] } }), { keep: true, words: { '3': ['chilamchi'] } });
  assert.deepEqual(readSearchAnswer({ keep: false, words: {} }), { keep: false, words: {} });
  // Anything but a clear true is off.
  for (const keep of [undefined, null, 1, 'true', 'yes']) assert.equal(readSearchAnswer({ keep, words: {} })?.keep, false);
  // An answer of another shape is no answer: the words it had stay, and nothing is sent.
  assert.equal(readSearchAnswer(null), null);
  assert.equal(readSearchAnswer({ keep: true }), null);
  assert.equal(readSearchAnswer([]), null);
  const words = readFileSync(`${root}apps/mobile/src/searchwords.ts`, 'utf8');
  assert.match(words, /let keeping = false;/, 'off until the database says otherwise, in this run of the app');
  assert.match(words, /keeping = got\.keep;/);
  assert.match(words, /if \(!keeping \|\| !words \|\| told\.has\(words\) \|\| !supabase\) return;/);
});

test('Search uses both, and can never be stopped by either', () => {
  const find = readFileSync(`${root}apps/mobile/app/find.tsx`, 'utf8');
  assert.match(find, /searchJobs\(q, lists\?\.job_types \?\? \[\], tradeName, added\)/);
  assert.match(find, /setTimeout\(\(\) => tellMissed\(q\), MISS_AFTER_MS\)/);
  // Never before the list of jobs is loaded, or every search would "find nothing".
  assert.match(find, /const nothing = typed && found\.length === 0 && Boolean\(lists\?\.job_types\.length\)/);
  const words = readFileSync(`${root}apps/mobile/src/searchwords.ts`, 'utf8');
  assert.match(words, /rpc\('search_missed', \{ p_words: words \}\)/);
  assert.match(words, /told\.has\(words\)/, 'each phrase once while the app is open');
  // A failure of either call is swallowed: no await, no throw, no message.
  assert.doesNotMatch(words, /throw |await /);
});
