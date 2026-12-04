import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { AWAY_BEFORE_RESTART_MS, JUST_OPENED_MS, resting, startsNow } from '../../../apps/mobile/src/freshcopy.ts';

const app = new URL('../../../apps/mobile/', import.meta.url).pathname;
const base = { pendingId: 'new', triedId: null, segments: [''], openMs: 5_000, awayMs: null };

test('no update waiting, or one already started from here once: nothing', () => {
  assert.equal(startsNow({ ...base, pendingId: null }), false);
  assert.equal(startsNow({ ...base, triedId: 'new' }), false);
  assert.equal(startsNow({ ...base, triedId: 'older' }), true);
});

test('just opened, on a screen with nothing half done: the waiting update starts', () => {
  for (const s of [[''], ['start'], ['choose'], ['jobs'], ['me'], ['pro'], ['pro', '']]) assert.equal(startsNow({ ...base, segments: s }), true, s.join('/'));
  assert.equal(startsNow({ ...base, openMs: JUST_OPENED_MS + 1 }), false, 'later it waits for him to come back');
});

test('never in the middle of something', () => {
  for (const s of [['post'], ['sign-in'], ['verify'], ['auth-callback'], ['record'], ['welcome'], ['chat', 'x'], ['job', 'x'], ['pro', 'apply'], ['pro', 'cnic'], ['pro', 'finish'], ['office', 'write'], ['claim', 'x'], ['delete'], ['emergency', 'x']]) {
    assert.equal(resting(s), false, s.join('/'));
    assert.equal(startsNow({ ...base, segments: s }), false, s.join('/'));
    assert.equal(startsNow({ ...base, segments: s, openMs: 9e6, awayMs: 9e6 }), false, s.join('/'));
  }
});

test('back after a while away: it starts; after a moment away (a permission question, the photo picker): it does not', () => {
  const later = { ...base, openMs: 3_600_000 };
  assert.equal(startsNow({ ...later, awayMs: AWAY_BEFORE_RESTART_MS }), true);
  assert.equal(startsNow({ ...later, awayMs: AWAY_BEFORE_RESTART_MS - 1 }), false);
  assert.equal(startsNow({ ...later, awayMs: null }), false);
});

// A form stays underneath the screens it opens. Listening for the phone's Back
// from there, the technician's form took the camera's Back presses and the
// third one put "How will you use Pechkas?" in the camera's place.
test('a screen listens for the phone\'s Back only while it is the screen in front', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f)) files.push(p);
    }
  };
  walk(join(app, 'app'));
  walk(join(app, 'src'));
  let seen = 0;
  for (const p of files) {
    const text = readFileSync(p, 'utf8');
    // The menu is drawn over every screen and listens only while it is open.
    if (!text.includes("'hardwareBackPress'") || p.endsWith('components/Menu.tsx')) continue;
    seen += 1;
    for (const m of text.matchAll(/'hardwareBackPress'/g)) {
      const before = text.slice(Math.max(0, (m.index ?? 0) - 260), m.index);
      assert.ok(before.includes('useFocusEffect('), `${p.replace(app, '')}: its Back listener must be inside useFocusEffect`);
    }
  }
  assert.ok(seen >= 3, 'the forms that listen were found');
});
