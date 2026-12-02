import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findJobs, JOB_LINES, JOB_WORDS, SEARCH_LEANS, SEARCH_MEANS, SEARCH_SKIP, searchJobs, TRADE_WORDS } from '../src/work.ts';

const JOBS = [
  { trade: 'plumber', name: 'Geyser installation' },
  { trade: 'plumber', name: 'Geyser repair' },
  { trade: 'plumber', name: 'Leaking tap repair or replacement' },
  { trade: 'electrician', name: 'Ceiling fan installation' },
  { trade: 'electrician', name: 'Exhaust fan fitting' },
  { trade: 'appliances', name: 'Fridge or freezer repair' },
  { trade: 'appliances', name: 'Washing machine repair' },
];
const NAMES: Record<string, string> = { plumber: 'Plumber', electrician: 'Electrician', appliances: 'Home appliances' };
const find = (q: string) => findJobs(q, JOBS, (s) => NAMES[s] ?? s).map((j) => j.name);

test('a word finds the jobs that start with it, in any trade', () => {
  assert.deepEqual(find('geyser'), ['Geyser installation', 'Geyser repair']);
  assert.deepEqual(find('gey'), ['Geyser installation', 'Geyser repair']);
  assert.deepEqual(find('fan'), ['Ceiling fan installation', 'Exhaust fan fitting']);
});

test('a job named for the word is found, and not the rest of its trade', () => {
  assert.deepEqual(find('fridge'), ['Fridge or freezer repair']);
  assert.deepEqual(find('geyser').length, 2, 'not every plumber job, although the plumber covers geysers');
});

test('with no job named for it, the trade and what it covers are searched', () => {
  assert.deepEqual(find('plumber'), ['Geyser installation', 'Geyser repair', 'Leaking tap repair or replacement']);
  assert.deepEqual(find('microwave'), ['Fridge or freezer repair', 'Washing machine repair'], 'Home appliances covers microwaves');
});

test('every word must match, and small words match nothing', () => {
  assert.deepEqual(find('geyser repair'), ['Geyser repair']);
  assert.deepEqual(find('an'), []);
  assert.deepEqual(find('   '), []);
  assert.deepEqual(find('xyzzy'), []);
});

/**
 * A163: the whole list of jobs, as the app has it (every job has a short
 * line, so JOB_LINES names them all), searched the way people type.
 */
const ALL = Object.entries(JOB_LINES).flatMap(([trade, jobs]) => Object.keys(jobs).map((name) => ({ trade, name })));
const TRADES: Record<string, string> = {
  plumber: 'Plumber', ac: 'AC', electrician: 'Electrician', ups: 'UPS and inverter', solar: 'Solar', appliances: 'Home appliances',
  cctv: 'CCTV and door security', wifi: 'Wi-Fi and internet', carpentry: 'Carpentry', painting: 'Painting', computers: 'Computers',
  tank: 'Water tank', cleaning: 'Cleaning', mason: 'Masonry and tiles', garden: 'Garden', welding: 'Welding', helper: 'Helper',
};
const search = (q: string) => searchJobs(q, ALL, (s) => TRADES[s] ?? s);
const names = (q: string) => search(q).jobs.map((j) => j.name);
const first = (q: string) => names(q)[0];

test('what somebody sees finds the job, in everyday words', () => {
  assert.equal(first('tap dripping'), 'Leaking tap repair or replacement');
  assert.equal(first('no hot water'), 'Geyser repair');
  assert.equal(first('my AC is leaking water'), 'Water leaking from indoor unit');
  assert.deepEqual(names('ac not cooling'), ['AC not cooling']);
  assert.equal(first('fan not working'), 'Ceiling fan repair');
  assert.equal(first('fridge not cooling'), 'Fridge or freezer repair');
  assert.equal(first('kitchen sink blocked'), 'Blocked drain clearing');
  assert.equal(first('switch sparking'), 'Switch or socket replacement');
  assert.equal(first('laptop slow'), 'A slow machine, cleaned up');
  assert.equal(first('wifi slow'), 'Internet keeps dropping');
});

test('Urdu words in English letters are understood', () => {
  assert.equal(first('nalka leak'), 'Leaking tap repair or replacement');
  assert.equal(first('pani garam nahi ho raha'), 'Geyser repair');
  assert.equal(first('ac thanda nahi kar raha'), 'AC not cooling');
  assert.deepEqual(names('pankha'), ['Ceiling fan installation', 'Exhaust fan fitting', 'Ceiling fan repair']);
  assert.equal(first('pankha kharab'), 'Ceiling fan repair');
  assert.equal(first('bijli nahi hai'), 'DB or breaker fault');
  assert.equal(first('gutter band hai'), 'Blocked drain clearing');
  assert.equal(first('darwaza band nahi hota'), 'Door sticking or not closing');
  assert.equal(first('deewar mein seelan'), 'Damp or seepage patch treatment');
  assert.equal(first('tanki saaf'), 'Overhead water tank cleaning');
  assert.equal(first('sofa saaf karwana hai'), 'Sofa cleaning');
  assert.equal(first('qaleen'), 'Carpet or rug cleaning');
  assert.equal(first('pipe phat gaya'), 'Burst or leaking pipe repair');
  assert.equal(first('motor lagwani hai'), 'Water motor or pump fitting');
  assert.equal(first('motor kharab'), 'Water motor repair');
  assert.ok(names('rang karwana hai').every((n) => ALL.find((j) => j.name === n)?.trade === 'painting'), 'rang is paint, not the start of "range"');
  assert.ok(names('mali chahiye').length >= 5 && names('mali chahiye').every((n) => ALL.find((j) => j.name === n)?.trade === 'garden'));
});

test('a spelling mistake still finds it', () => {
  assert.deepEqual(names('gyser'), names('geyser'));
  assert.deepEqual(names('frige'), ['Fridge or freezer repair']);
  assert.deepEqual(names('refrigrator'), ['Fridge or freezer repair']);
  assert.deepEqual(names('leakng tap'), ['Leaking tap repair or replacement']);
  assert.deepEqual(names('plumbr'), names('plumber'));
  assert.deepEqual(names('elektrician'), names('electrician'));
  assert.equal(first('comode'), 'Commode or toilet fitting');
  assert.deepEqual(names('xyzzy'), [], 'a word that is near nothing finds nothing');
});

test('a kind of work by its name lists all of it, and a thing lists only its own jobs', () => {
  for (const [q, trade] of [['plumber', 'plumber'], ['electrician', 'electrician'], ['garden', 'garden'], ['welder', 'welding'], ['helper', 'helper'], ['carpenter', 'carpentry']]) {
    const all = ALL.filter((j) => j.trade === trade).map((j) => j.name).sort();
    assert.deepEqual(names(q).sort(), all, q);
  }
  assert.deepEqual(names('geyser'), ['Geyser installation', 'Geyser service and descaling', 'Geyser repair', 'Instant electric geyser fitting']);
  assert.deepEqual(names('gutter'), ['Blocked drain clearing', 'Main sewerage line blockage']);
  assert.deepEqual(names('washing machine'), ['Washing machine service and clean', 'Washing machine repair']);
  assert.deepEqual(names('a/c gas')[0], 'Gas top-up');
  assert.equal(first('door'), 'Door or furniture polish');
  assert.ok(names('door').indexOf('Door lock or handle fitting') < names('door').indexOf('Video door phone fitting'), 'a job that begins with the word comes first');
});

test('little words say nothing, and a word nobody knows gives the closest jobs', () => {
  for (const q of ['an', 'my', 'nahi', 'hai', 'kharab', 'not working', 'kaam nahi kar raha', '   ']) assert.deepEqual(names(q), [], q);
  const r = search('pankha xyzzy');
  assert.equal(r.close, true);
  assert.deepEqual(r.jobs.map((j) => j.name), names('pankha'));
  assert.equal(search('pankha').close, false);
  assert.ok(search('saman uthana xyzzy').jobs.length <= 6, 'at most six closest');
});

test('every job is found by its own name, first or nearly', () => {
  const lost = ALL.filter((j) => !names(j.name).slice(0, 3).includes(j.name)).map((j) => j.name);
  assert.deepEqual(lost, []);
});

test('the word lists are sound: one meaning of each kind, real trades, real jobs', () => {
  const both = Object.keys(SEARCH_MEANS).filter((w) => SEARCH_SKIP.has(w));
  assert.deepEqual(both, [], 'a word Search knows is not also skipped');
  const skippedLean = Object.keys(SEARCH_LEANS).filter((w) => SEARCH_SKIP.has(w));
  assert.deepEqual(skippedLean, []);
  for (const table of [SEARCH_MEANS, SEARCH_LEANS]) for (const [w, to] of Object.entries(table)) assert.ok(/^[a-z0-9]+$/.test(w) && to.length > 0 && to.every((t) => /^[a-z0-9]+$/.test(t)), w);
  assert.deepEqual(Object.keys(TRADE_WORDS).filter((t) => !TRADES[t]), []);
  const stray = Object.entries(JOB_WORDS).flatMap(([trade, jobs]) => Object.keys(jobs).filter((name) => !JOB_LINES[trade]?.[name]).map((name) => `${trade}: ${name}`));
  assert.deepEqual(stray, [], 'everyday words only for jobs that exist');
});
