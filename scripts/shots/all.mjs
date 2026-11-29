// Every screen of the app as a screenshot, from the demo, for the owner's gallery and the
// decision map's App screens (the owner's standing rule, 29 November 2026: the screens are
// always the app as it is now; he must never have to ask). See docs/SCREENS.md.
//
//   bash scripts/demo/build.sh /tmp/pechkas-demo         (once, after any change)
//   node scripts/demo/serve.mjs /tmp/pechkas-demo/site 8901 &
//   node scripts/shots/all.mjs /tmp/pechkas-shots          (every part)
//   node scripts/shots/all.mjs /tmp/pechkas-shots job tech  (only these parts)
//
// It writes <out>/shots/*.jpg, <out>/<part>.json (the captions, in order) and
// <out>/index.html (the gallery page, from gallery-page.mjs). DEMO_PORT picks another port.
import { mkdirSync, writeFileSync } from 'node:fs';
import { start, R } from './lib.mjs';
import { PARTS, buildPage } from './gallery-page.mjs';

const [out = 'shots-out', ...only] = process.argv.slice(2);
mkdirSync(`${out}/shots`, { recursive: true });

/** What every part is given: the browser, and the two ways to take a picture. */
function tools(items) {
  const settle = async (p, wait) => {
    await p.waitForTimeout(wait);
    await p.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  };
  /** One screen, one picture. */
  const take = async (p, file, caption, wait = 1200) => {
    await settle(p, wait);
    await R(p).screenshot({ path: `${out}/shots/${file}.jpg`, type: 'jpeg', quality: 82 });
    items.push({ file: `${file}.jpg`, caption });
    console.log('  shot', file);
  };
  /** A long screen in parts, top to bottom: file-a, file-b… captioned "part 1 of 3". */
  const takeLong = async (p, file, caption, max = 5, wait = 1200) => {
    await settle(p, wait);
    const n = await p.evaluate(() => {
      const els = [...document.querySelectorAll('#root *')].filter((e) => e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().height > 200);
      els.sort((a, b) => b.clientHeight - a.clientHeight);
      const el = els[0];
      if (!el) return 1;
      window.__sc = el;
      el.scrollTop = 0;
      return Math.ceil((el.scrollHeight - 40) / (el.clientHeight * 0.8));
    });
    const parts = Math.max(1, Math.min(n, max));
    for (let i = 0; i < parts; i++) {
      await p.evaluate((i) => { const el = window.__sc; if (el) el.scrollTop = i * el.clientHeight * 0.8; }, i);
      await p.waitForTimeout(600);
      const name = parts > 1 ? `${file}-${String.fromCharCode(97 + i)}` : file;
      await R(p).screenshot({ path: `${out}/shots/${name}.jpg`, type: 'jpeg', quality: 82 });
      items.push({ file: `${name}.jpg`, caption: parts > 1 ? `${caption} · part ${i + 1} of ${parts}` : caption });
      console.log('  shot', name);
    }
    await p.evaluate(() => { if (window.__sc) window.__sc.scrollTop = 0; });
  };
  return { start, take, takeLong, out };
}

for (const id of PARTS.map((x) => x.id)) {
  if (only.length && !only.includes(id)) continue;
  const part = await import(`./parts/${id}.mjs`);
  const items = [];
  console.log(`${id}: ${part.section.title}`);
  await part.default(tools(items));
  writeFileSync(`${out}/${id}.json`, JSON.stringify({ ...part.section, items }, null, 1));
}
buildPage(out);
