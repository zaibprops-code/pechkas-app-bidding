// Customer: a job from offer to guarantee. Hina's job nobody has offered on (the waiting screen,
// with the clock moved on for the later questions), then Ayesha's leaking-AC job moved along
// with advance(), and her finished, visit-fee and cancelled jobs.
import { createRequire } from 'node:module';
import { signIn, R, go, rpc, P, phoneBars, advance, openJobId, upload } from '../lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

export const section = {
  id: 'job',
  title: 'Customer: a job from offer to guarantee',
  blurb: 'Waiting for offers, choosing, him coming and working, checking the work, paying and the guarantee.',
};

/** lib's start(), with Playwright's clock installed before the page loads (for screens after time passes). */
// Pakistan's time zone, as the owner's phone has it (the chat's times are the phone's own clock).
async function startWithClock(W = 390, H = 844) {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {});
  const ctx = await b.newContext({ viewport: { width: W, height: H + 44 }, deviceScaleFactor: 2, bypassCSP: true, timezoneId: 'Asia/Karachi' });
  const p = await ctx.newPage();
  await p.clock.install();
  await p.addInitScript(() => { window.__pechkasRealMap = true; window.__pechkasGoogleOn = true; });
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 32, bottom: 20, left: 0, right: 0 } });
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(`http://localhost:${process.env.DEMO_PORT || 8901}/a/demo/`);
  await p.locator('#root').getByText('Continue with phone').waitFor({ timeout: 120000 });
  await p.addStyleTag({ content: 'input:focus, textarea:focus, [tabindex]:focus { outline: none !important; }' });
  await phoneBars(p);
  await p.waitForTimeout(1500);
  return { b, p };
}

const jobsOf = async (p, who) => {
  const j = await rpc(p, who, 'my_jobs');
  return Array.isArray(j) ? j : [];
};
/**
 * The demo hands every job photo to the page as its "Example photo" picture, but react-native-web
 * also paints it as a background from the photo's own address, which only a real phone can open,
 * so the tile stays blank. Copy the picture the page was given into that background.
 */
async function showPhotos(p) {
  await p.evaluate(() => {
    if (window.__photoFix) return;
    window.__photoFix = setInterval(() => {
      for (const img of document.querySelectorAll('#root img')) {
        const bg = img.previousElementSibling;
        if (!bg || !/^(data:|blob:)/.test(img.src) || !/pechkas\.invalid/.test(bg.style.backgroundImage)) continue;
        bg.style.backgroundImage = `url("${img.src}")`;
      }
    }, 250);
  });
}
/** The screen's main scroller to its top, its end, or a given text. */
async function scrollTo(p, where) {
  await p.evaluate((where) => {
    const els = [...document.querySelectorAll('#root *')].filter((e) => e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().height > 200);
    els.sort((a, b) => b.clientHeight - a.clientHeight);
    const el = els[0];
    if (!el) return;
    if (where === 'top') el.scrollTop = 0;
    else if (where === 'end') el.scrollTop = el.scrollHeight;
    else {
      const t = [...el.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.startsWith(where));
      if (t) el.scrollTop += t.getBoundingClientRect().top - el.getBoundingClientRect().top - 60;
    }
  }, where);
  await p.waitForTimeout(700);
}
/**
 * A long screen in parts, top to bottom (as the runner's takeLong), but the last part is the
 * screen's real end and a part that would repeat the one before is left out.
 */
async function long(p, take, file, caption, max = 5, wait = 2000) {
  await p.waitForTimeout(wait);
  const tops = await p.evaluate(() => {
    const els = [...document.querySelectorAll('#root *')].filter((e) => e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().height > 200);
    els.sort((a, b) => b.clientHeight - a.clientHeight);
    const el = els[0];
    window.__sc = el;
    if (!el) return [0];
    const end = el.scrollHeight - el.clientHeight, step = el.clientHeight * 0.8, out = [0];
    while (out[out.length - 1] + step < end) out.push(out[out.length - 1] + step);
    if (end - out[out.length - 1] > el.clientHeight * 0.15) out.push(end);
    else if (out.length > 1) out[out.length - 1] = end;
    return out;
  });
  const n = Math.min(tops.length, max);
  for (let i = 0; i < n; i++) {
    await p.evaluate((t) => { if (window.__sc) window.__sc.scrollTop = t; }, tops[i]);
    await take(p, n > 1 ? `${file}-${String.fromCharCode(97 + i)}` : file, n > 1 ? `${caption} · part ${i + 1} of ${n}` : caption, 600);
  }
  await p.evaluate(() => { if (window.__sc) window.__sc.scrollTop = 0; });
}
/** A screen with the map on top and a sheet under it: the first view, then the sheet's end. */
async function topAndEnd(p, take, file, caption) {
  await scrollTo(p, 'top');
  await take(p, `${file}-a`, `${caption} · part 1 of 2`, 2500);
  await scrollTo(p, 'end');
  await take(p, `${file}-b`, `${caption} · part 2 of 2`, 600);
  await scrollTo(p, 'top');
}
const tap = async (p, loc) => {
  await loc.waitFor({ state: 'visible', timeout: 30000 });
  await loc.click();
  await p.waitForTimeout(900);
};

export default async function run({ start, take }) {
  // ---- Hina's job, nobody has offered: the waiting screen, a raise, the cancel sheet.
  {
    const { b, p } = await start();
    await showPhotos(p);
    await signIn(p, '3001114444');
    const job = (await jobsOf(p, P.HINA)).find((j) => j.status === 'open');
    // Two technicians have her job open on their phones: "2 technicians are viewing your job" (A147).
    for (const who of [P.BILAL, P.ASAD]) console.log('  viewing', JSON.stringify(await rpc(p, who, 'pro_saw_job', { p_job: job.id })));
    await go(p, `/job/${job.id}`);
    await R(p).getByText('Searching for a technician').waitFor({ timeout: 30000 });
    await take(p, '27-job-finding', 'Searching for a technician: one clock, 2:30', 3500);
    // The heading turns every 4.5 seconds (A147): catch the next line too.
    await p.waitForTimeout(4600);
    await take(p, '27-job-turning', 'The heading turns: every line is true', 400);
    await tap(p, R(p).getByText('+', { exact: true }).last());
    await take(p, '27-job-raise', 'Raising her price');
    await R(p).getByText('−', { exact: true }).last().click().catch(() => {});
    await tap(p, R(p).getByText(/Cancel job/).first());
    await take(p, '28-job-cancel', 'Cancel this job?');
    await b.close();
  }
  // ---- The same, with the clock moved on: Still looking? with 45 seconds left, Still searching, No offer yet.
  {
    const { b, p } = await startWithClock();
    await showPhotos(p);
    await signIn(p, '3001114444');
    const job = (await jobsOf(p, P.HINA)).find((j) => j.status === 'open');
    await go(p, `/job/${job.id}`);
    await p.waitForTimeout(3000);
    await p.clock.fastForward('01:45');
    await p.getByText('Still looking for a technician?').last().waitFor({ timeout: 30000 });
    await take(p, '28-job-still-looking', 'Still looking? (with 45 seconds left)', 2000);
    await tap(p, p.getByText('Keep searching', { exact: true }).last());
    await p.clock.fastForward('01:00');
    await R(p).getByText('Still searching').waitFor({ timeout: 30000 }).catch(() => {});
    await take(p, '28-job-wider', 'Still searching: the clock has ended, all of Islamabad', 1500);
    await p.clock.fastForward('18:00');
    await p.getByText(/No offer yet/).last().waitFor({ timeout: 30000 });
    await take(p, '28-job-nobody-yet', 'No offer yet: you don’t have to wait here', 2500);
    await b.close();
  }
  // ---- Ayesha's leaking AC: an offer, choosing, him coming, working, a new price, checking, done.
  // The clock is Playwright's, so the work can take a believable time between pictures.
  {
    const { b, p } = await startWithClock();
    await showPhotos(p);
    await signIn(p, '3001112222');
    const id = (await openJobId(p)).id;
    const open = async (view) => {
      await go(p, '/');
      await go(p, view ? `/job/${id}?view=${view}` : `/job/${id}`);
      await p.waitForTimeout(2500);
    };
    await open();
    await R(p).getByText('Choose a technician').first().waitFor({ timeout: 30000 }).catch(() => {});
    await take(p, '30-job-offer-arrives', 'An offer arrives: the search slides away, the cards come up over the map', 2500);
    await open('choose');
    await take(p, '30-job-choose', 'Choose a technician (its own page, from a notification)', 2000);
    await tap(p, p.getByLabel(/profile$/).first());
    await long(p, take, '31-tech-profile', 'The technician’s profile, with Choose at its foot');

    await advance(p, 'chosen');
    await open();
    await take(p, '32-job-chosen', 'Technician chosen: only who is coming, how to reach him, and Job details', 2500);
    await open('details');
    await long(p, take, '32-job-details', 'Job details: the job, the start code, paying him, family, a report, cancelling', 4, 1500);
    await scrollTo(p, 'end');
    await tap(p, R(p).getByText('Cancel this job', { exact: true }).last());
    await scrollTo(p, 'Cancel PK-');
    await take(p, '32-job-cancel-ask', 'Cancel: asking why');

    await p.clock.fastForward('01:30');
    await advance(p, 'on_way');
    await open();
    await take(p, '33-job-on-the-way', 'He is on his way', 2500);
    await open('details');
    await scrollTo(p, 'end');
    await tap(p, R(p).getByText('Find another technician', { exact: true }).last());
    await scrollTo(p, 'Find another technician?');
    await take(p, '33-job-find-another', 'Find another technician?');

    await p.clock.fastForward('02:00');
    await advance(p, 'arrived');
    await open();
    await take(p, '34-job-arrived', 'He has arrived: one thing to do, I\'m coming to the door', 2500);
    await tap(p, R(p).getByText("I'm coming to the door", { exact: true }).last());
    await p.waitForTimeout(2000);
    // A174: every technician has a photo, so every customer answers this before the code shows.
    await scrollTo(p, 'top');
    await take(p, '34-job-arrived-photo', 'Then: is this the man in the photo?', 1500);
    await tap(p, R(p).getByText('Yes, this is the man in the photo', { exact: true }).last());
    await p.waitForTimeout(2000);
    await scrollTo(p, 'top');
    await take(p, '34-job-arrived-start-code', 'Then: her start code, large, to give him', 1500);
    await advance(p, 'working');
    await open();
    await take(p, '35-job-working', 'He is working', 2500);
    await p.clock.fastForward('20:00');
    await advance(p, 'change');
    await open();
    await long(p, take, '36-job-new-price', 'He asks for a new price', 5, 2500);
    await p.clock.fastForward('03:00');
    await advance(p, 'approve');
    await open();
    await long(p, take, '37-job-price-agreed', 'New price agreed');
    await advance(p, 'chat');
    await go(p, `/chat/${id}`);
    await take(p, '41-chat', 'Chat', 2000);

    await p.clock.fastForward('22:00');
    await advance(p, 'finish');
    await open();
    await long(p, take, '38-job-is-it-working', 'Is it working? (check the work)', 5, 2500);
    await scrollTo(p, 'end');
    await tap(p, R(p).getByText('Not finished yet', { exact: true }).last());
    await p.waitForTimeout(1200);
    await p.getByRole('radio').first().click().catch(() => {});
    await long(p, take, '38-job-not-finished', 'Not finished yet: tell him why (a page of its own)');

    await p.clock.fastForward('08:00');
    await advance(p, 'confirm');
    await open();
    await long(p, take, '39-job-done', 'A finished job', 5, 2500);
    await scrollTo(p, 'How was');
    await tap(p, p.getByLabel('5 stars', { exact: true }).last());
    await take(p, '39-job-done-rating', 'Rating: five stars picked');
    await go(p, `/steps/${id}`);
    await long(p, take, '43-job-steps', 'See every step (a page of its own)');

    await go(p, `/claim/${id}`);
    await p.getByLabel('What has gone wrong?').last().fill('Water is dripping from the indoor unit again.').catch(() => {});
    await long(p, take, '42-guarantee-claim', 'It has failed again (guarantee claim)');
    // Sent (with a photo, as the page needs): where it stands, as steps on her job.
    await rpc(p, P.AYESHA, 'claim_guarantee', { p_job: id, p_text: 'Water is dripping from the indoor unit again.', p_media: [await upload(p, P.AYESHA)] });
    await go(p, '/');
    await go(p, `/job/${id}`);
    await scrollTo(p, 'Your guarantee claim');
    await take(p, '42-guarantee-claim-tracker', 'Her guarantee claim, as steps on her job', 1500);

    const all = await jobsOf(p, P.AYESHA);
    const stopped = all.find((j) => j.status === 'stopped');
    const cancelled = all.find((j) => j.status === 'cancelled');
    await go(p, '/');
    await go(p, `/job/${stopped.id}`);
    await long(p, take, '44-job-visit-fee', 'A visit-fee job');
    await go(p, '/');
    await go(p, `/job/${cancelled.id}`);
    await long(p, take, '45-job-cancelled', 'A cancelled job');
    if (p.errs.length) console.log('  page errors:', p.errs.slice(0, 3));
    await b.close();
  }
  // ---- Emergency, pressed while he is on his way (its own copy, so it is not on the other pictures).
  {
    const { b, p } = await start();
    await showPhotos(p);
    await signIn(p, '3001112222');
    const id = (await openJobId(p)).id;
    await advance(p, 'chosen');
    await advance(p, 'on_way');
    await go(p, `/emergency/${id}`);
    await R(p).getByText(/Pechkas has been told/).first().waitFor({ timeout: 30000 }).catch(() => {});
    await take(p, '40-emergency', 'Emergency pressed', 2000);
    await R(p).getByText('Pressed by mistake', { exact: true }).last().click().catch(() => {});
    await take(p, '40-emergency-mistake', 'Emergency: pressed by mistake', 1500);
    await b.close();
  }
}
