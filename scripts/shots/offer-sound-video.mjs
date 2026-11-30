// A video of the real waiting screen as offers arrive, to hear the offer sound where it plays.
//   node scripts/shots/offer-sound-video.mjs <out folder>    (the demo served on 8901)
// The page's clock is Playwright's: frozen, then stepped 1/30 s per frame, with a sharp picture of
// the app (phone density, no demo bar) after each step. Two technicians offer at set moments.
// Writes frames/00000.png… and times.json (the frame at which each offer's card appeared).
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { signIn, R, go, rpc, P, phoneBars } from './lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2];
const FPS = 30;
mkdirSync(`${out}/frames`, { recursive: true });
const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 888 }, deviceScaleFactor: 2, bypassCSP: true, timezoneId: 'Asia/Karachi' });
const p = await ctx.newPage();
await p.clock.install();
p.errs = [];
p.on('pageerror', (e) => p.errs.push(e.message));
await p.addInitScript(() => { window.__pechkasRealMap = true; window.__pechkasGoogleOn = true; });
const cdp = await ctx.newCDPSession(p);
await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 32, bottom: 20, left: 0, right: 0 } });
await p.goto('http://localhost:8901/a/demo/');
await R(p).getByText('Continue with phone').waitFor({ timeout: 120000 });
await p.addStyleTag({ content: 'input:focus, textarea:focus, [tabindex]:focus { outline: none !important; }' });
await phoneBars(p);
await signIn(p, '3001114444');
await p.waitForTimeout(2000);
const job = (await rpc(p, P.HINA, 'my_jobs')).find((j) => j.status === 'open');
console.log('job', job.id, job.title);
await go(p, `/job/${job.id}`);
await R(p).getByText('Searching for a technician').waitFor({ timeout: 60000 });
await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
await p.waitForTimeout(2500);
const box = await R(p).boundingBox();
await p.clock.pauseAt(await p.evaluate(() => Date.now() + 200));

let n = 0;
const frame = async () => {
  await p.clock.runFor(Math.round(1000 / FPS));
  await p.waitForTimeout(15);
  await p.screenshot({ path: `${out}/frames/${String(n).padStart(5, '0')}.png`, clip: box });
  n++;
};
const cards = () => R(p).getByText('No thanks', { exact: true }).count();
const times = [];
const plan = [[6, P.BILAL, 250000], [12, P.ASAD, 280000]];
for (const [at, who, price] of plan) {
  while (n < at * FPS) await frame();
  const before = await cards();
  const sent = rpc(p, who, 'make_offer', { p_job: job.id, p_price_paisa: price, p_parts_paisa: null });
  let i = 0;
  while ((await cards()) <= before && i++ < 12 * FPS) await frame();
  times.push(n / FPS);
  console.log('offer', JSON.stringify(await sent), 'card at', n / FPS);
}
const endAt = n + 6 * FPS;
while (n < endAt) await frame();
writeFileSync(`${out}/times.json`, JSON.stringify({ fps: FPS, frames: n, times }));
console.log({ frames: n, times, errs: p.errs });
await b.close();
