// The customer's everyday screens: home, the kinds of work, My jobs, notifications, Settings,
// Help and Pechkas Support, legal, safety. Ayesha (300 111 2222) is the seeded customer with
// an open job, a finished one Support answered about, a visit fee and a cancelled job.
import { R, go, rpc, signIn, P } from '../lib.mjs';

export const section = { id: 'cust', title: 'Customer: everyday screens', blurb: 'Home, the kinds of work, My jobs, notifications, Settings, Help and Pechkas Support, legal and safety.' };

/** Saved addresses live on the phone only (src/post/places.ts); put two there, as Post a job would. */
const PLACES = [
  { label: 'Home', sector: 'F-11', street: 'Street 34', house: 'House 12', landmark: 'Near the park', gateNote: '', lat: 33.6837, lng: 72.9876 },
  { label: 'Office', sector: 'F-7', street: 'Street 3', house: 'Office 5, first floor', landmark: '', gateNote: '', lat: 33.7213, lng: 73.0566 },
];

export default async function run({ start, take, takeLong }) {
  // A brand-new customer's home.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3009998882');
    await r.getByText('I need a repair').first().click();
    await p.waitForTimeout(1500);
    await p.getByLabel('Your first name', { exact: true }).last().fill('Maryam');
    await r.getByText('Continue', { exact: true }).last().click();
    await p.waitForTimeout(3500);
    await takeLong(p, '09-home-new', 'Home, a new customer', 3, 2500);
    // With nothing open she may delete her account: the page, the held button, goodbye.
    await go(p, '/delete');
    await take(p, '15-settings-delete-new', 'Delete account, nothing open', 2500);
    await r.getByText('Delete my account', { exact: true }).last().click();
    await take(p, '15-settings-delete-hold', 'Delete account: hold the button for 2 seconds', 1500);
    const hold = p.getByLabel('Delete my account now', { exact: true }).last();
    const box = await hold.boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.waitForTimeout(3000);
    await p.mouse.up();
    await take(p, '15-settings-goodbye', 'After deleting: goodbye', 3500);
    await b.close();
  }

  // Ayesha: home, search, the kinds of work, the menu.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001112222');
    await p.waitForTimeout(2000);
    await takeLong(p, '10-home', 'Home (Ayesha)', 3, 2500);
    await go(p, '/find');
    await take(p, '18-find-a', 'Search', 1500);
    await p.locator('input').last().fill('leak');
    await take(p, '18-find-b', 'Search: typing “leak”', 1500);
    await p.locator('input').last().fill('pani garam nahi ho raha');
    await take(p, '18-find-c', 'Search: Urdu words in English letters', 1500);
    await p.locator('input').last().fill('gyser kharab');
    await take(p, '18-find-d', 'Search: a spelling mistake still finds it', 1500);
    await p.locator('input').last().fill('pankha xyz');
    await take(p, '18-find-e', 'Search: the closest jobs when a word is not known', 1500);

    const trades = [
      ['plumber', '19-work-plumber', 'A kind of work: Plumber'],
      ['ac', '19-work-ac', 'AC'],
      ['electrician', '19-work-electrician', 'Electrician'],
      ['solar', '19-work-solar', 'A kind of work: Solar'],
      ['appliances', '19-work-appliances', 'Home appliances'],
      ['cctv', '19-work-cctv', 'CCTV and door security'],
      ['wifi', '19-work-wifi', 'Wi-Fi and internet'],
      ['painting', '19-work-painting', 'Painting'],
      ['computers', '19-work-computers', 'Computers'],
      ['carpentry', '19-work-carpentry', 'Carpentry'],
      ['ups', '19-work-ups', 'A kind of work: UPS and inverter'],
      ['tank', '19-work-tank', 'A kind of work: Water tank'],
      ['cleaning', '19-work-cleaning', 'A kind of work: Cleaning'],
      ['mason', '19-work-mason', 'A kind of work: Masonry and tiles'],
      ['garden', '19-work-garden', 'A kind of work: Garden'],
      ['welding', '19-work-welding', 'A kind of work: Welding'],
      ['helper', '19-work-helper', 'A kind of work: Helper'],
    ];
    for (const [t, file, cap] of trades) {
      await go(p, `/work/${t}`);
      await take(p, file, cap, 1800);
    }
    const groups = [
      ['plumber', 0, '19-work-plumber-taps', 'Plumber: taps, sinks and showers (a group’s own page)'],
      ['plumber', 2, '19-work-plumber-geyser', 'Plumber: geyser'],
      ['ac', 0, '19-work-ac-service', 'AC: service and repair'],
      ['electrician', 3, '19-work-electrician-power', 'Electrician: power and wiring'],
      ['carpentry', 0, '19-work-carpentry-doors', 'Carpentry: doors and windows'],
    ];
    for (const [t, g, file, cap] of groups) {
      await go(p, `/group?trade=${t}&group=${g}`);
      await take(p, file, cap, 1800);
    }

    await go(p, '/');
    await p.waitForTimeout(1000);
    await r.getByLabel('Menu', { exact: true }).first().click();
    await take(p, '11-menu', 'Menu', 1500);
    await b.close();
  }

  // Ayesha: My jobs, notifications, Settings.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001112222');
    await p.evaluate((places) => localStorage.setItem('pechkas.places', JSON.stringify(places)), PLACES);
    await go(p, '/jobs');
    await take(p, '13-my-jobs-after', 'My jobs, Now', 2500);
    await r.getByLabel('Past', { exact: true }).first().click();
    await take(p, '13-my-jobs-past', 'My jobs, Past', 2500);
    await r.getByLabel(/^Filters/).first().click();
    await take(p, '13-my-jobs-filters', 'My jobs, Past: the filters (a page of their own)', 1800);
    await r.getByLabel(/^When:/).first().click();
    await take(p, '13-my-jobs-when', 'My jobs, Past: choosing dates', 1500);

    await go(p, '/notifications');
    await takeLong(p, '14-notifications', 'Notifications', 3, 2500);
    await r.getByText('What Pechkas tells you about').last().click();
    await take(p, '14-notifications-about', 'What Pechkas tells you about', 1500);

    await go(p, '/me');
    await take(p, '15-settings', 'Settings', 2500);
    await r.getByLabel('Change your first name').first().click();
    await take(p, '15-settings-name', 'Settings: your first name', 1500);
    await go(p, '/addresses');
    await take(p, '15-settings-addresses', 'Settings: saved addresses (a page of its own)', 1800);
    await go(p, '/delete');
    await takeLong(p, '15-settings-delete', 'Delete account, a job still open', 3, 2500);
    await b.close();
  }

  // Ayesha: Help and Pechkas Support.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001112222');
    const jobs = await rpc(p, P.AYESHA, 'my_jobs');
    const done = jobs.find((j) => j.status === 'done');
    await go(p, '/help');
    await takeLong(p, '12-help', 'Help', 3, 2500);
    await p.getByLabel('Search help', { exact: true }).last().fill('guarantee');
    await take(p, '12-help-search', 'Help: searching', 1500);
    await p.getByLabel('Search help', { exact: true }).last().fill('');
    await p.waitForTimeout(800);
    await r.getByText(/^See all/).first().click();
    await p.waitForTimeout(800);
    await r.getByText('Help topics', { exact: true }).first().evaluate((e) => {
      e.scrollIntoView({ block: 'start' });
      let s = e.parentElement;
      while (s && !(s.scrollHeight > s.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
      if (s) s.scrollTop -= 140;
    });
    await take(p, '12-help-topics', 'Help: every topic', 1200);
    await r.getByText('Guarantee', { exact: true }).first().click();
    await take(p, '12-help-topic', 'Help: a topic', 1800);

    // Support's answer, on the finished job's own page.
    await go(p, `/job/${done.id}`);
    await p.waitForTimeout(1500);
    await r.getByText(/^Thank you for telling us/).first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await take(p, '12-help-answer', 'Pechkas Support’s answer, on the job', 1200);

    // A job's own help, from "Need help with a job?".
    await go(p, '/help');
    await r.getByText(done.title, { exact: true }).first().click();
    await take(p, '12-help-job', 'Help with one job: what went wrong?', 1800);
    await r.getByText('It has failed again', { exact: true }).first().click();
    await take(p, '12-help-job-answer', 'Help with one job: the answer, and Message Support about this', 1500);

    // Message Support, with the job and the problem already chosen; then sent.
    await r.getByText('Message Support about this', { exact: true }).first().click();
    await p.waitForTimeout(1500);
    await p.getByLabel('What happened, and what do you need?', { exact: true }).last().fill('The indoor unit is dripping again this morning, in the same place as before.');
    await take(p, '12-help-office-a', 'Message Support (the job and the problem already chosen)', 1200);
    await r.getByText('Send to Pechkas Support', { exact: true }).last().click();
    await take(p, '12-help-office-b', 'Sent to Pechkas Support', 2000);

    // Something got damaged (A152): its answer, then Message Support with the photo and voice note first.
    await go(p, '/help');
    await r.getByText(done.title, { exact: true }).first().click();
    await p.waitForTimeout(1200);
    await r.getByText('Something got damaged', { exact: true }).first().click();
    await take(p, '12-help-damage', 'Help with one job: Something got damaged', 1500);
    await r.getByText('Message Support about this', { exact: true }).first().click();
    await take(p, '12-help-damage-write', 'Message Support about damage: the photo and the voice note come first', 1800);

    // Support messages: the inbox, and a conversation Support answered.
    await go(p, '/office');
    await take(p, '12-help-inbox', 'Support messages', 2000);
    await r.getByText('Answered', { exact: true }).first().click();
    await take(p, '12-help-thread', 'A conversation with Pechkas Support', 2000);

    // Legal, safety, and a page the app does not have.
    await go(p, '/legal');
    await takeLong(p, '16-legal', 'Legal documents', 3, 1500);
    await go(p, '/legal/privacy');
    await take(p, '16-legal-privacy', 'Privacy policy', 1500);
    await go(p, '/safety');
    await takeLong(p, '17-safety', 'Safety', 3, 1500);
    await go(p, '/no-such-page');
    await take(p, '99-not-found', 'Page not in the app', 1500);
    await b.close();
  }
}
