// Technician: during a job. Asad's side of Ayesha's leaking-AC job, moved along with
// lib's advance() (each call runs as the person whose step it is), photographed between steps.
import { signIn, go, rpc, upload, advance, openJobId, phoneBars, R, P } from '../lib.mjs';

export const section = {
  id: 'onjob',
  title: 'Technician: during a job',
  blurb: "Asad's side of Ayesha's job: on his way, at the door, working, a new price, finishing, and his account after.",
};

/** Jobs reads pro_my_jobs() again whenever it comes back to the front. */
async function fresh(p) {
  await go(p, '/notifications');
  await go(p, '/pro');
  await p.waitForTimeout(1500);
}
/** Scroll the screen so a text sits just under the fixed top bar. */
async function bring(p, text, offset = 140) {
  await R(p).getByText(text, { exact: true }).last().evaluate((el, offset) => {
    let s = el.parentElement;
    while (s && !(s.scrollHeight > s.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
    if (s) s.scrollTop += el.getBoundingClientRect().top - s.getBoundingClientRect().top - offset;
  }, offset);
  await p.waitForTimeout(500);
}
/**
 * takeLong, with only as many parts as bring something new: its last part
 * would otherwise repeat most of the one before when the screen is just over
 * a whole number of steps long. `least` is how much new (a share of the
 * screen) a last part must show; on Jobs the tail is only the other jobs.
 */
async function long(p, takeLong, file, caption, least = 0.4, wait = 1500) {
  await p.waitForTimeout(wait);
  const n = await p.evaluate((least) => {
    const els = [...document.querySelectorAll('#root *')].filter((e) => e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.getBoundingClientRect().height > 200);
    els.sort((a, b) => b.clientHeight - a.clientHeight);
    const el = els[0];
    if (!el) return 1;
    const ch = el.clientHeight, step = ch * 0.8, most = el.scrollHeight - ch;
    const all = Math.ceil((el.scrollHeight - 40) / step);
    let keep = 1;
    for (let i = 1; i < all; i++) if ((i - 1) * step < most - ch * least) keep = i + 1;
    return keep;
  }, least);
  await takeLong(p, file, caption, Math.min(n, 6), 300);
}
/**
 * The demo cannot use a camera: the browser's file picker is given an "Example photo" instead
 * (the same picture the demo shows for photos never really taken). A taken photo is drawn from
 * its storage address, which the browser itself cannot reach, so that address is answered here.
 */
async function examplePhotos(p) {
  const data = await p.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 400; c.height = 300;
    const g = c.getContext('2d');
    g.fillStyle = '#e9e4da'; g.fillRect(0, 0, 400, 300);
    g.fillStyle = '#5b6168'; g.font = '22px sans-serif'; g.textAlign = 'center'; g.fillText('Example photo', 200, 158);
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  });
  const jpg = Buffer.from(data, 'base64');
  p.on('filechooser', (fc) => fc.setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: jpg }));
  await p.route(/demo\.pechkas\.invalid\/storage\/v1\/object\/sign\//, (r) => r.fulfill({ status: 200, contentType: 'image/jpeg', body: jpg }));
}
async function addPhoto(p, label) {
  await R(p).getByLabel(label, { exact: true }).last().click();
  await p.waitForTimeout(2500);
}
async function top(p) {
  await p.evaluate(() => {
    for (const e of document.querySelectorAll('#root *')) if (e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 0;
  });
  await p.waitForTimeout(400);
}
const click = async (p, text, exact = true) => {
  await R(p).getByText(text, { exact }).last().click();
  await p.waitForTimeout(900);
};

/** A popup (a Sheet) is drawn outside #root. */
const tapSheet = async (p, text, wait = 900) => {
  await p.getByText(text, { exact: true }).last().click();
  await p.waitForTimeout(wait);
};
const close = async (p) => {
  // A message at the top covers the bar: closed first, as a person would.
  const msg = p.getByLabel('Close this message', { exact: true });
  if (await msg.count()) await msg.last().click().catch(() => {});
  await R(p).getByLabel('Close', { exact: true }).last().click();
  await p.waitForTimeout(1200);
};

export default async function run({ start, take, takeLong }) {
  const { b, p } = await start();
  try {
    // The owner's phone is on Pakistan's clock: greetings and chat times follow it.
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Karachi' });
    await examplePhotos(p);
    await advance(p, 'chosen');
    await signIn(p, '3003335555');
    await fresh(p);

    // Chosen: the map, one sheet, I am on my way (A154).
    await long(p, takeLong, '70-onjob-chosen', 'Chosen: the map and one sheet, I am on my way');

    // Running late: a quick choice from below, then her being told.
    await click(p, 'I’m running late');
    await p.getByText(/^In 30 min/).last().click();
    await p.waitForTimeout(500);
    await take(p, '70-onjob-running-late', "I'm running late: when he will be there");
    await tapSheet(p, 'Tell Ayesha', 1500);
    await take(p, '70-onjob-running-late-sent', 'Running late: Ayesha is told the new time', 600);

    // I can't come: its own page, a reason picked, before he says yes.
    await click(p, 'I can’t come', true);
    await p.waitForTimeout(800);
    await click(p, 'My bike or car broke down');
    await take(p, '70-onjob-cant-come', "I can't come: why, before he says yes");
    await close(p);

    // Report a problem: its own page.
    await R(p).getByLabel('Report a problem', { exact: true }).last().click();
    await p.waitForTimeout(1200);
    await R(p).getByLabel('What is wrong?', { exact: true }).last().fill('The customer’s lane is closed for roadworks.');
    await take(p, '70-onjob-report', 'Report a problem to Pechkas Support');
    await close(p);

    // On the way.
    await advance(p, 'on_way');
    await fresh(p);
    await long(p, takeLong, '71-onjob-on-the-way', 'On the way: I have arrived');

    // Arrived: the sheet, then the start code on its own page.
    await advance(p, 'arrived');
    await fresh(p);
    await long(p, takeLong, '72-onjob-arrived', 'Arrived: Enter the start code');
    await click(p, 'Enter the start code', 1500);
    await p.waitForTimeout(1200);
    await take(p, '72-onjob-door', 'At the door: the start code and the photo before');

    // Cannot get in: the guard says no, and Pechkas tells her.
    await click(p, 'Cannot get in?');
    await p.waitForTimeout(800);
    await R(p).getByLabel('The guard will not let me in', { exact: true }).last().click();
    await p.waitForTimeout(2000);
    await take(p, '72-onjob-cant-get-in', 'Cannot get in: Pechkas tells Ayesha the guard said no');
    await click(p, 'Back to the code');

    // A wrong code, with the photo taken (she has said it is him: the code is not read before that).
    await advance(p, 'face');
    await addPhoto(p, 'Photo before you start');
    await R(p).getByLabel('Start code', { exact: true }).last().fill('1111');
    await click(p, 'Start the job');
    await p.waitForTimeout(1500);
    await take(p, '72-onjob-wrong-code', 'At the door: a wrong start code');
    await close(p);

    // Working.
    await advance(p, 'working');
    await fresh(p);
    await long(p, takeLong, '73-onjob-working', 'Working: Work finished, or a new price');

    // The chat with her, from his side.
    await advance(p, 'chat');
    const job = await openJobId(p);
    await go(p, `/chat/${job.id}`);
    await take(p, '73-onjob-chat', 'Chat with Ayesha', 2000);
    await fresh(p);

    // A new price: its own page, filled in, with its photo.
    await click(p, 'Request a new price');
    await p.waitForTimeout(1000);
    await R(p).getByLabel('New price (PKR)', { exact: true }).last().fill('3500');
    await R(p).getByLabel('Reason: what did you find?', { exact: true }).last().fill('The drain pipe is cracked and needs replacing.');
    await addPhoto(p, 'Photo of the fault or the receipt');
    await take(p, '73-onjob-new-price-form', 'Request a new price');

    // Sent: waiting for her answer.
    await click(p, 'Send to the customer');
    await p.waitForTimeout(1500);
    await fresh(p);
    await long(p, takeLong, '74-onjob-new-price-waiting', 'Waiting for her answer');

    // She approves; Work finished pressed with no photo.
    await advance(p, 'approve');
    await fresh(p);
    await click(p, 'Work finished');
    await p.waitForTimeout(1200);
    await R(p).getByLabel('Work finished', { exact: true }).last().click();
    await p.waitForTimeout(900);
    await take(p, '73-onjob-finish-form', 'Work finished, pressed without a photo');
    await close(p);

    // Finished: waiting for her to check.
    await advance(p, 'finish');
    await fresh(p);
    await long(p, takeLong, '75-onjob-finished-checking', 'Waiting for her to check');

    // She says it is not finished: back to working, with her reason.
    const j2 = await openJobId(p);
    await rpc(p, P.AYESHA, 'not_finished', { p_job: j2.id, p_reason: 'unfinished', p_note: 'Water is still dripping from the pipe.' });
    await fresh(p);
    await long(p, takeLong, '75-onjob-not-finished', 'She said the work is not finished');

    // Finished again; she says it works.
    await rpc(p, P.ASAD, 'finish_work', { p_job: j2.id, p_photos: [await upload(p, P.ASAD)], p_parts_paisa: 50000, p_receipt: await upload(p, P.ASAD) });
    await advance(p, 'confirm');
    await fresh(p);
    await long(p, takeLong, '75-onjob-finished-today', 'After the job: Jobs near you, the job under Last 24 hours');

    // Pechkas' own camera, from "Record a video", before the phone allows it.
    await go(p, '/record');
    await phoneBars(p, true);
    await take(p, '59-tech-record', 'Video camera: asking for the camera and microphone', 2000);
    await phoneBars(p);

    // My account after the job: the green top and the rows, then When to pay.
    await go(p, '/pro/money');
    await R(p).getByText('Account lines', { exact: true }).waitFor({ timeout: 15000 }).catch(() => {});
    await long(p, takeLong, '76-tech-my-account-after-job', 'My account after the job', 0.1);
    await click(p, 'When to pay');
    await p.waitForTimeout(1500);
    await take(p, '76-tech-account-when', 'My account: When to pay');
    for (const [part, file, caption] of [
      ['pay', '76-tech-account-pay', 'My account: I have paid'],
      ['unpaid', '76-tech-account-unpaid', 'My account: Not paid in full?'],
      ['record', '76-tech-account-on-time', 'My account: Arriving on time'],
      ['fees', '76-tech-account-fees', 'My account: Visit fees'],
      ['bring', '76-tech-account-bring', 'My account: Bring a technician'],
      ['paid-to', '76-tech-account-paid-to', 'My account: How customers pay you'],
    ]) {
      await go(p, `/pro/account/${part}`);
      await take(p, file, caption, 2000);
    }

    // A guarantee claim on his work: the list, the claim, and I'll come.
    await rpc(p, P.AYESHA, 'claim_guarantee', { p_job: j2.id, p_text: 'Water is dripping from the indoor unit again.', p_media: [await upload(p, P.AYESHA)] });
    await go(p, '/pro/claims');
    await take(p, '77-tech-claims', 'Guarantee claims: one needs him', 2000);
    await R(p).getByText(/^Answer needed/).last().click();
    await p.waitForTimeout(1500);
    await take(p, '77-tech-claim', 'A claim: what she says, and I’ll come or This isn’t my work');
    await click(p, 'I’ll come');
    await p.getByRole('radio').first().click().catch(() => {});
    await take(p, '77-tech-claim-come', 'I’ll come: when, within 48 hours', 600);
    if (p.errs.length) console.log('page errors', p.errs.slice(0, 5));
  } finally {
    await b.close();
  }
}
