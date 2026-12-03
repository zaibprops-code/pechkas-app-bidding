import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findJobs, GROUP_JOBS_MAX, HOME_KINDS, homeKinds, JOB_LINES, JOB_WORDS, SEARCH_LEANS, SEARCH_MEANS, SEARCH_SKIP, searchJobs, searchTidy, TRADE_WORDS, WORK_GROUPS } from '../src/work.ts';

/** Shaped like a CNIC, and written in pieces: a number of that shape never enters this repository. */
const FAKE_CNIC = ['35202', '1234567', '1'].join('-');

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

/**
 * A165: Search learns. Words Pechkas Support added for a job, sent by the
 * database as { job id: phrases }, count as that job's own.
 */
test('words Pechkas Support added find their job, on a list that did not know them', () => {
  const jobs = JOBS.map((j, i) => ({ ...j, id: i + 1 }));
  const name = (s: string) => NAMES[s] ?? s;
  const search = (q: string, added?: Record<string, string[]>) => searchJobs(q, jobs, name, added).jobs.map((j) => j.name);
  // A word nobody thought of finds nothing ("chilamchi": a washbasin)…
  assert.deepEqual(search('chilamchi'), []);
  // …until it is added for the tap job: then those words, and each new word in them, find it.
  const added = { '3': ['chilamchi tapak rahi'] };
  assert.deepEqual(search('chilamchi', added), ['Leaking tap repair or replacement']);
  assert.deepEqual(search('chilamchi tapak rahi', added), ['Leaking tap repair or replacement']);
  assert.deepEqual(search('Chilamchi  tapak-rahi!', added), ['Leaking tap repair or replacement'], 'typed any way');
  assert.deepEqual(search('chilamchy', added), ['Leaking tap repair or replacement'], 'a spelling mistake in an added word');
  // Nothing else changes: the jobs it knew are found as before, and no other job gains the word.
  assert.deepEqual(search('geyser', added), ['Geyser installation', 'Geyser repair']);
  assert.deepEqual(search('fridge', added), ['Fridge or freezer repair']);
  // Taken away again, it is gone: the list is read fresh, never remembered from the last search.
  assert.deepEqual(search('chilamchi', {}), []);
  assert.deepEqual(search('chilamchi'), []);
});

test('a search that is exactly an added phrase always finds its job, first', () => {
  const jobs = JOBS.map((j, i) => ({ ...j, id: i + 1 }));
  const name = (s: string) => NAMES[s] ?? s;
  // Only little words and words Search reads another way: by themselves they find nothing or something else.
  assert.deepEqual(searchJobs('nahi chal raha', jobs, name).jobs, []);
  const added = { '7': ['nahi chal raha'], '2': ['fan'] };
  const washing = searchJobs('Nahi chal raha.', jobs, name, added);
  assert.equal(washing.jobs[0]?.name, 'Washing machine repair');
  assert.equal(washing.close, false);
  // "fan" was added for the geyser repair (a mistake Support could make): it comes first, the fans still follow.
  assert.deepEqual(searchJobs('fan', jobs, name, added).jobs.map((j) => j.name), ['Geyser repair', 'Ceiling fan installation', 'Exhaust fan fitting']);
  // A job the phone does not have (deleted since) is simply not there.
  assert.deepEqual(searchJobs('zzz qqq', jobs, name, { '999': ['zzz qqq'] }).jobs, []);
});

test('words are tidied the way the database tidies them', () => {
  assert.equal(searchTidy('  Tonti  TAPAK-rahi!! '), 'tonti tapak rahi');
  assert.equal(searchTidy('ac 1.5 ton 0300-1234567'), 'ac ton', 'digits go: no phone number is ever kept');
  assert.equal(searchTidy(FAKE_CNIC), '', 'nor a CNIC');
  assert.equal(searchTidy('پنکھا'), '', 'only English letters are kept');
});

// The owner's rule (3 December 2026): every design must still work with more kinds of work
// and more jobs. These screens go by count; the counts are checked here.
test('no group holds more jobs than one page should', () => {
  const long = Object.entries(WORK_GROUPS).flatMap(([trade, groups]) =>
    groups.filter((g) => g.jobs.length + (g.also?.length ?? 0) > GROUP_JOBS_MAX).map((g) => `${trade}: ${g.title}`),
  );
  assert.deepEqual(long, [], `split these into two groups: a group's page is one list, ${GROUP_JOBS_MAX} jobs at most`);
});

test('home shows every kind of work until there are too many, then the first ones and one way to the rest', () => {
  const kinds = (n: number) => Array.from({ length: n }, (_, i) => `kind-${i}`);
  assert.deepEqual(homeKinds(kinds(17)), { shown: kinds(17), more: false });
  assert.deepEqual(homeKinds(kinds(HOME_KINDS)), { shown: kinds(HOME_KINDS), more: false });
  const many = homeKinds(kinds(HOME_KINDS * 2));
  assert.equal(many.more, true);
  assert.deepEqual(many.shown, kinds(HOME_KINDS - 1), 'the trades\' own order, and one place kept for "All kinds of work"');
  // Three big cards, then three in a row: with the extra card the last row is full.
  assert.equal((many.shown.length - 3 + 1) % 3, 0);
});
