import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gateSends, OPEN, SETTING_UP } from '../../../apps/mobile/src/gate.ts';

const app = new URL('../../../apps/mobile/', import.meta.url).pathname;
const NEW = { role: null, needs_phone: false }; // signed in, has not said customer or technician yet
const NO_NUMBER = { role: 'customer', needs_phone: true }; // an email account that has not typed its number
const CUSTOMER = { role: 'customer', needs_phone: false };

test('nobody signed in: only the open screens', () => {
  for (const s of OPEN) assert.equal(gateSends([s], false, null), null, s);
  for (const s of ['', 'post', 'jobs', 'pro', 'record', 'help', 'me']) assert.equal(gateSends([s], false, null), 'start', s);
});

test('signed in on the welcome or sign-in screen: to its own home, once the account is known', () => {
  assert.equal(gateSends(['start'], true, null), null);
  assert.equal(gateSends(['start'], true, CUSTOMER), 'home');
  assert.equal(gateSends(['sign-in'], true, NEW), 'home');
});

test('an account with no mode is sent to choose one, an email account with no number to type it', () => {
  for (const s of ['', 'post', 'jobs', 'me', 'office', 'notifications']) {
    assert.equal(gateSends([s], true, NEW), 'choose', s);
    assert.equal(gateSends([s], true, NO_NUMBER), 'welcome', s);
  }
  assert.equal(gateSends(['pro'], true, NEW), 'choose');
  assert.equal(gateSends(['pro', 'money'], true, NEW), 'choose');
  assert.equal(gateSends(['post'], true, null), null, 'an account not known yet is moved nowhere');
});

test('an account that has finished setting up is never moved', () => {
  for (const s of ['', 'post', 'jobs', 'pro', 'record', 'help', 'office', 'choose']) assert.equal(gateSends([s], true, CUSTOMER), null, s);
});

test('a new technician stays in his application, and on every screen it opens', () => {
  // The owner's phone, 4 December 2026: the photo tile opened the camera and the gate threw him back to "How will you use Pechkas?".
  assert.equal(gateSends(['pro', 'start'], true, NEW), null);
  assert.equal(gateSends(['pro', 'apply'], true, NEW), null);
  assert.equal(gateSends(['record'], true, NEW), null, 'the camera, for his photo');
  assert.equal(gateSends(['verify'], true, NEW), null, 'the code for his number');
  assert.equal(gateSends(['help'], true, NEW), null, 'the form’s Help button');
  assert.equal(gateSends(['help', 'paid'], true, NEW), null, 'a Help topic');
  assert.equal(gateSends(['safety'], true, NEW), null, 'Help’s last row');
  assert.equal(gateSends(['legal', 'technician-agreement'], true, NEW), null, 'the agreement he is asked to read');
});

/** Every file of the screens that run before an account has a mode and a number. */
const SETUP_SCREENS = ['app/choose.tsx', 'app/welcome.tsx', 'app/pro/start.tsx', 'app/pro/apply.tsx'];
/** What those screens open through a helper, not by a typed address. */
const BY_HELPER: Array<[RegExp, string[]]> = [
  [/\btakePhoto\(|\bcapture\(/, ['record']],
  [/\bopenLegal\(/, ['legal', 'technician-agreement']],
];

function opened(file: string): string[][] {
  const src = readFileSync(join(app, file), 'utf8');
  const out: string[][] = [];
  // router.push('/help'), router.push({ pathname: '/verify', … }): a setting-up screen ADDS these on top of itself.
  for (const m of src.matchAll(/router\.push\(\s*(?:\{\s*pathname:\s*)?'\/([^']*)'/g)) out.push(m[1].split('/'));
  for (const [uses, where] of BY_HELPER) if (uses.test(src)) out.push(where);
  return out;
}

test('every screen a setting-up screen opens on top of itself is one the gate lets a new account stay on', () => {
  let seen = 0;
  for (const file of SETUP_SCREENS) {
    for (const where of opened(file)) {
      seen += 1;
      assert.equal(gateSends(where, true, NEW), null, `${file} opens /${where.join('/')}, and the gate would send a new account away from it`);
    }
  }
  assert.ok(seen >= 4, 'the test still finds the screens they open');
});

test('every screen named in the lists exists', () => {
  const have = new Set(readdirSync(join(app, 'app')).map((f) => (statSync(join(app, 'app', f)).isDirectory() ? f : f.replace(/\.tsx$/, ''))));
  for (const s of [...OPEN, ...SETTING_UP]) assert.ok(have.has(s), `${s} is a screen of the app`);
});
