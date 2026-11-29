// Builds the gallery page (<out>/index.html) from the parts' captions (<out>/<part>.json)
// and gallery-template.html. Used by all.mjs; run on its own to rebuild the page only:
//   node scripts/shots/gallery-page.mjs <out>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/** The parts, in the order the gallery shows them; each is scripts/shots/parts/<id>.mjs. */
export const PARTS = [
  { id: 'before', nav: 'Before signing in' },
  { id: 'cust', nav: 'Customer' },
  { id: 'post', nav: 'Posting a job' },
  { id: 'job', nav: 'A job, start to end' },
  { id: 'tech', nav: 'Technician' },
  { id: 'onjob', nav: 'During a job' },
  { id: 'new', nav: 'New technician' },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildPage(out) {
  const here = new URL('.', import.meta.url).pathname;
  // The edition this code is (APP_EDITION in packages/shared), read from the file itself.
  const APP_EDITION = readFileSync(`${here}../../packages/shared/src/index.ts`, 'utf8').match(/APP_EDITION = (\d+)/)?.[1] ?? '?';
  const groups = PARTS.map((x) => `${out}/${x.id}.json`).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, 'utf8')));
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  const intro = `  <section class="intro">
    <h1>Every screen of the Pechkas app</h1>
    <p>These are the real screens, taken from the latest code on <code>main</code>. They come from the demo, with made-up people: Ayesha, Sara and Hina (customers), Bilal and Asad (technicians), and a brand-new technician. The window is a 390-pixel-wide phone, the width of most Android phones. Tap any picture to see it full size. Long screens are shown in parts, top to bottom. Photos the demo cannot take show as “Example photo”.</p>
    <p class="meta">${count} screenshots · ${esc(day)} · edition ${APP_EDITION}</p>
    <nav class="jump" aria-label="Jump to a group">
${groups.map((g) => `      <a href="#${g.id}">${esc(PARTS.find((x) => x.id === g.id)?.nav ?? g.title)}</a>`).join('\n')}
    </nav>
  </section>`;
  const html = groups
    .map((g) => {
      const tiles = g.items
        .map((it) => `<figure><button type="button" class="shot" data-src="shots/${esc(it.file)}" data-cap="${esc(it.caption)}"><img src="shots/${esc(it.file)}" alt="${esc(it.caption)}" loading="lazy" width="390" height="844"></button><figcaption><b>${esc(it.caption)}</b></figcaption></figure>`)
        .join('');
      return `<section class="group" id="${esc(g.id)}"><header class="ghead"><h2>${esc(g.title)}</h2><p>${esc(g.blurb)}</p><span class="count">${g.items.length} screenshots</span></header><div class="grid">${tiles}</div></section>`;
    })
    .join('\n\n');
  const tpl = readFileSync(`${here}gallery-template.html`, 'utf8');
  writeFileSync(`${out}/index.html`, tpl.replace('<!--INTRO-->', intro).replace('<!--GROUPS-->', html));
  console.log(`gallery: ${count} screenshots in ${groups.length} groups → ${out}/index.html`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) buildPage(process.argv[2] ?? 'shots-out');
