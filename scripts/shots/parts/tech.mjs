// Technician: Bilal's everyday screens (he is approved, online, AC and Electrician).
import { signIn, R, go, phoneBars, rpc, P } from '../lib.mjs';

export const section = { id: 'tech', title: 'Technician: everyday screens', blurb: "Bilal's side: jobs near him, making an offer, his account, settings and help." };

const BILAL = '3003334444';

/** Close a sheet or the menu by its own close button, if one is open. */
async function close(p, label) {
  const b = R(p).getByLabel(label, { exact: true });
  if (await b.count()) await b.last().click().catch(() => {});
  await p.waitForTimeout(700);
}

export default async function run({ start, take: plainTake, takeLong: plainLong }) {
  // Green-topped screens ask the phone for a light status bar (StatusBar style="light"), so the
  // picture draws the clock and icons in white there, as the phone would.
  const LIGHT = /^(52-|53-tech-offer-sent|53-tech-offer-held|53-tech-offer-not-taken|61-tech-settings($|-rating|-delete)|62-|63-(?!tech-support-thread|tech-message-sent))/; // the Sent page is light, so its clock is dark
  const take = async (p, file, ...rest) => {
    const light = LIGHT.test(file);
    if (light) await phoneBars(p, true);
    await plainTake(p, file, ...rest);
    if (light) await phoneBars(p);
  };
  const takeLong = async (p, file, ...rest) => {
    const light = LIGHT.test(file);
    if (light) await phoneBars(p, true);
    await plainLong(p, file, ...rest);
    if (light) await phoneBars(p);
  };
  // ---- At night (A150): Sara's job posted at night goes out at 7am; Bilal may offer for the morning.
  {
    const { b, p } = await start();
    await p.evaluate(() => { window.__pechkasNight = true; });
    const j = await rpc(p, P.SARA, 'post_job', {
      p_trade: 'electrician', p_job_type: null, p_description: 'The lights in the kitchen keep tripping the switch.', p_offer_paisa: 150000,
      p_when_kind: 'today', p_when_part: null, p_sector: 'F-11', p_street: 'Street 9', p_house: 'House 3',
      p_lat: 33.6850, p_lng: 72.9900, p_media: [], p_when_date: new Date(Date.now() + 29 * 3600e3).toISOString().slice(0, 10), p_when_from: null,
    });
    console.log('  night job', JSON.stringify(j));
    await signIn(p, BILAL);
    await R(p).getByText(/Goes out at/).first().waitFor({ timeout: 30000 }).catch(() => console.log('  (no night tag)'));
    await p.waitForTimeout(1500);
    await take(p, '50-tech-jobs-night', 'At night: a job that goes out at 7am');
    await R(p).getByText(/Goes out at/).first().click();
    await p.waitForTimeout(2500);
    await take(p, '52-tech-offer-night', 'A night job: offer for 7am');
    await R(p).getByText(/^Offer for/).last().click();
    await p.waitForTimeout(2500);
    await take(p, '53-tech-offer-held', 'Offer saved for 7am: it reaches her then, if he is online');
    await b.close();
  }
  // ---- Jobs, the menu, an offer, his account, settings and deleting the account.
  {
    const { b, p } = await start();
    await signIn(p, BILAL);
    // Let Google's minutes arrive on the cards (the demo answers them itself).
    await R(p).getByText(/min away/).first().waitFor({ timeout: 30000 }).catch(() => console.log('  (no minutes yet)'));
    await p.waitForTimeout(1500);
    await take(p, '50-tech-jobs', 'Jobs near you (Bilal online)');

    await R(p).getByLabel('Menu', { exact: true }).first().click();
    await take(p, '51-tech-menu', 'Menu');
    await close(p, 'Close the menu');

    // A request opens on its own page.
    await R(p).getByText('Ceiling fan installation').first().click();
    await p.waitForTimeout(2500);
    await take(p, '52-tech-offer-sheet', 'A job, to make an offer');
    await R(p).getByText('+PKR200', { exact: true }).first().click();
    await take(p, '52-tech-offer-more', 'A job: asking for PKR200 more');
    await R(p).getByText('+PKR200', { exact: true }).first().click();
    await p.waitForTimeout(500);
    await R(p).getByText(/^Accept for PKR/).last().click();
    await p.waitForTimeout(2500);
    await take(p, '53-tech-offer-sent', 'A job: offer sent to Sara, with Change and Withdraw');

    await go(p, '/pro');
    await p.waitForTimeout(3000);
    await take(p, '53-tech-jobs-offer-sent', 'Jobs list, after his offer is sent');

    // A175: she says No thanks. The job stays with him, says so, and he may send another offer.
    {
      const feed = await rpc(p, P.BILAL, 'pro_feed');
      const fan = (feed.jobs ?? []).find((j) => j.title === 'Ceiling fan installation');
      const offers = await rpc(p, P.SARA, 'job_offers', { p_job: fan.id });
      await rpc(p, P.SARA, 'decline_offer', { p_offer: offers[0].id });
      await go(p, '/');
      await go(p, '/pro');
      await p.waitForTimeout(3000);
      await take(p, '53-tech-jobs-offer-not-taken', 'Jobs list, after she said No thanks: the job is still his to offer on');
      await go(p, `/pro/request/${fan.id}`);
      await p.waitForTimeout(2500);
      await take(p, '53-tech-offer-not-taken', 'A job after No thanks: he may send another offer');
      await go(p, '/pro');
      await p.waitForTimeout(1500);
    }

    await R(p).getByRole('switch').first().click();
    await p.waitForTimeout(2500);
    await take(p, '54-tech-offline', 'Offline');
    await R(p).getByRole('switch').first().click();
    await p.waitForTimeout(2500);

    await go(p, '/pro/money');
    await take(p, '55-tech-my-account', 'My account', 2500);
    await go(p, '/pro/claims');
    await take(p, '56-tech-guarantee-claims', 'Guarantee claims', 2000);
    await go(p, '/pro/first-jobs');
    await takeLong(p, '57-tech-first-jobs', 'Your first jobs', 5, 2500);
    await go(p, '/pro/checks');
    await take(p, '58-tech-checks', 'Checks', 2000);

    await go(p, '/notifications');
    await takeLong(p, '60-tech-notifications', 'Notifications', 5, 2500);
    await R(p).getByText('What Pechkas tells you about').first().click();
    await take(p, '60-tech-notifications-about', 'What Pechkas tells you about');
    await close(p, 'Close');

    await go(p, '/me');
    await take(p, '61-tech-settings', 'Settings', 2500);
    await R(p).getByText('no ratings yet').first().click();
    await take(p, '61-tech-settings-rating', 'Settings: your rating', 2000);
    await go(p, '/me');
    await p.waitForTimeout(1500);
    await R(p).getByText('Delete my account', { exact: true }).first().click();
    await take(p, '61-tech-settings-delete', 'Delete account', 2500);
    await R(p).getByText('Delete my account', { exact: true }).last().click();
    await take(p, '61-tech-settings-delete-hold', 'Delete account: hold to delete');
    const hold = p.getByText('Hold to delete', { exact: true }).last();
    const box = await hold.boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.waitForTimeout(2800);
    await p.mouse.up();
    await p.waitForTimeout(3000);
    await take(p, '61-tech-settings-goodbye', 'Account deleted');
    if (p.errs.length) console.log('  page errors:', p.errs.slice(0, 3));
    await b.close();
  }

  // ---- Help, with Pechkas Support inside it (a fresh Bilal: the first one was deleted above).
  {
    const { b, p } = await start();
    await signIn(p, BILAL);
    await go(p, '/help');
    await takeLong(p, '62-tech-help', 'Help (with Pechkas Support inside)', 5, 2000);
    await R(p).getByLabel('Search help', { exact: true }).first().fill('paid');
    await take(p, '62-tech-help-search', 'Help: searching');
    await R(p).getByLabel('Clear the search', { exact: true }).first().click();
    await p.waitForTimeout(800);
    await R(p).getByText('Getting paid', { exact: true }).first().click();
    await take(p, '62-tech-help-topic', 'Help: a topic', 2000);

    await go(p, '/office');
    await take(p, '63-tech-support-empty', 'Support messages, nothing sent yet', 2000);
    await go(p, '/office/write');
    await p.waitForTimeout(1500);
    await take(p, '63-tech-message-support', 'Message Support');
    await R(p).getByLabel('What happened, and what do you need?', { exact: true }).first().fill('Can I add Plumber to my trades? I have done plumbing work for five years.');
    await take(p, '63-tech-message-written', 'Message Support: written, ready to send', 800);
    await R(p).getByText('Send to Pechkas Support', { exact: true }).last().click();
    await take(p, '63-tech-message-sent', 'Sent to Pechkas Support', 2500);
    await R(p).getByText('See my messages', { exact: true }).last().click();
    await take(p, '63-tech-support-messages', 'Support messages', 2500);
    await R(p).getByText(/add Plumber/).first().click();
    await take(p, '63-tech-support-thread', 'Support messages: one conversation', 2500);
    if (p.errs.length) console.log('  page errors:', p.errs.slice(0, 3));
    await b.close();
  }
}
