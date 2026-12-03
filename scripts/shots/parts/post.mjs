// Post a job, in three steps: show us the problem, where (on the map), and the price.
// Sara (300 111 3333) posts a leaking tap; then, with an address saved on her phone, the
// last address and the search; then a Helper job, which asks for hours instead.
import { R, go, signIn } from '../lib.mjs';

export const section = { id: 'post', title: 'Customer: posting a job', blurb: 'Post a job in three steps: the problem, where, and the price.' };

/** The browser has no geocoder; the map reads this as what is under the pin (Map.web.tsx). */
const PLACE = { texts: ['Street 34', 'F-11/3', 'Islamabad'], street: 'Street 34' };
const MIDDLE = { texts: ['Street 11', 'G-8/4', 'Islamabad'], street: 'Street 11' };
const HOME = { label: 'Home', sector: 'F-11', street: 'Street 34', house: 'House 12', landmark: 'Near the park', gateNote: '', lat: 33.6837, lng: 72.9876 };

async function openJob(p, trade, group, name) {
  await go(p, group == null ? `/work/${trade}` : `/group?trade=${trade}&group=${group}`);
  await p.waitForTimeout(800);
  await R(p).getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(2000);
}
const nextButton = (p) => R(p).getByText('Next', { exact: true }).last();

export default async function run({ start, take }) {
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001113333');
    await p.evaluate((place) => { localStorage.removeItem('pechkas.places'); window.__pechkasPlace = place; }, PLACE);
    await openJob(p, 'plumber', 0, 'Wash basin or kitchen sink fitting');
    await take(p, '20-post-1-problem', 'Step 1: show us the problem', 1500);
    await r.getByText('Rather type it?').last().click();
    await p.waitForTimeout(800);
    await p.getByLabel('What is wrong, in words', { exact: true }).last().fill('A new kitchen sink to fit, with its pipes. The old one is cracked.');
    await take(p, '20-post-1-typed', 'Step 1: typed instead', 1200);
    // The browser's map opens on Islamabad's middle and cannot be moved (Map.web.tsx), so what
    // is under the pin is said for that spot: a street off Agha Shahi Avenue in G-8.
    await p.evaluate((place) => { window.__pechkasPlace = place; }, MIDDLE);
    await nextButton(p).click();
    await p.waitForTimeout(4000);
    await take(p, '21-post-2-where', 'Step 2: where, on the map', 2500);
    await r.getByText('Confirm this spot', { exact: true }).last().click();
    await p.waitForTimeout(1200);
    await p.getByLabel('House or flat', { exact: true }).last().fill('House 7');
    await take(p, '22-post-2-house', 'Step 2: the house number', 1500);
    await nextButton(p).click();
    await p.waitForTimeout(2500);
    await take(p, '23-post-3-price', 'Step 3: your price, as it opens (it starts at the usual price)', 1500);
    for (let i = 0; i < 4; i++) await p.getByLabel(/^Lower by/).last().click().catch(() => {});
    await take(p, '23-post-3-moved', 'Step 3: after −, the usual price appears under it', 800);
    for (let i = 0; i < 40; i++) await p.getByLabel(/^Lower by/).last().click().catch(() => {});
    await take(p, '23-post-3-lowest', 'Step 3: at the lowest', 1200);
    await p.getByLabel('How paying works', { exact: true }).last().click();
    await take(p, '23-post-3-paying', 'Step 3: how paying works', 1500);
    await b.close();
  }
  // With her home saved on the phone: her last address under the pin, and the search.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001113333');
    await p.evaluate(([home, place]) => { localStorage.setItem('pechkas.places', JSON.stringify([home])); window.__pechkasPlace = place; }, [HOME, PLACE]);
    await openJob(p, 'electrician', 0, 'Ceiling fan repair');
    await r.getByText('Rather type it?').last().click();
    await p.getByLabel('What is wrong, in words', { exact: true }).last().fill('The fan in the bedroom makes a grinding noise.');
    await nextButton(p).click();
    await p.waitForTimeout(4000);
    await take(p, '24-post-2-saved', 'Step 2: her last address', 2500);
    await p.getByLabel('Search a street or place', { exact: true }).last().click();
    await take(p, '25-post-2-search', 'Step 2: the search, saved places first', 1500);
    // A166: typed words are asked of Google Maps through the database, and the places it knows by name are rows to tap.
    await p.getByLabel('Search a street or place', { exact: true }).last().fill('mall');
    await take(p, '25-post-2-search-b', 'Step 2: typing a name lists places from Google Maps', 2500);
    await p.evaluate(() => { window.__pechkasPlace = { texts: ['Jinnah Avenue', 'F-8', 'Islamabad'], street: 'Jinnah Avenue' }; });
    await r.getByText('The Centaurus Mall').last().click();
    await take(p, '25-post-2-search-c', 'Step 2: the map goes to the place she tapped', 3500);
    // Words Google does not know as a place go to the phone's own map service: a street and a sector, one row to tap.
    await p.getByLabel('Search a street or place', { exact: true }).last().click();
    await p.evaluate(([place]) => { window.__pechkasPlace = place; window.__pechkasFind = { latitude: 33.6837, longitude: 72.9876 }; }, [PLACE]);
    await p.getByLabel('Search a street or place', { exact: true }).last().fill('street 34 f-11');
    await take(p, '25-post-2-search-d', 'Step 2: a street Google does not list, found by the phone', 2500);
    // Google cannot be asked (no key yet, or the month's free amount is used) on a phone that has not allowed location:
    // Android looks a place up for an app only when it has.
    await p.evaluate(() => { window.__pechkasNamesOff = true; window.__pechkasFind = 'refused'; });
    await p.getByLabel('Search a street or place', { exact: true }).last().fill('street 34 f-11 markaz');
    await take(p, '25-post-2-search-e', 'Step 2: without Google, on a phone that has not allowed location', 2500);
    await b.close();
  }
  // A kind of job nobody on Pechkas can take yet (D37, risky work): said once, on step 1, as soon as her
  // sector is known, and the price step is never reached. The demo is shown that way by __pechkasClosed.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001112222');
    await p.evaluate(([home, place]) => { localStorage.setItem('pechkas.places', JSON.stringify([home])); window.__pechkasPlace = place; window.__pechkasClosed = true; }, [HOME, PLACE]);
    await openJob(p, 'ac', 0, 'AC not cooling');
    await r.getByText('Rather type it?').last().click();
    await p.getByLabel('What is wrong, in words', { exact: true }).last().fill('The AC runs but the room stays warm.');
    await nextButton(p).click().catch(() => {});
    await p.waitForTimeout(4000);
    await nextButton(p).click().catch(() => {});
    await r.getByText('This kind of job is not available on Pechkas yet.').first().waitFor({ timeout: 15000 }).catch(() => console.log('  (no closed card)'));
    await take(p, '26-post-closed', 'A kind of job nobody can take yet: said once, before the price', 1500);
    await b.close();
  }
  // A customer who has had a job done (Ayesha): how Pechkas works is no longer said, the visit fee is
  // one quiet line by the button, and the job's picture fills the top (A148).
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001112222');
    await p.evaluate(([home, place]) => { localStorage.setItem('pechkas.places', JSON.stringify([home])); window.__pechkasPlace = place; }, [HOME, PLACE]);
    await openJob(p, 'plumber', 0, 'Wash basin or kitchen sink fitting');
    await r.getByText('Rather type it?').last().click();
    await p.getByLabel('What is wrong, in words', { exact: true }).last().fill('A new kitchen sink to fit, with its pipes.');
    await nextButton(p).click();
    await p.waitForTimeout(4000);
    await nextButton(p).click();
    await p.waitForTimeout(2500);
    await take(p, '23-post-3-returning', 'Step 3 for a customer who has had a job done', 1500);
    await b.close();
  }
  // A Helper job is bought by time: the price step asks how long first.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001113333');
    await p.evaluate(([home, place]) => { localStorage.setItem('pechkas.places', JSON.stringify([home])); window.__pechkasPlace = place; }, [HOME, PLACE]);
    await openJob(p, 'helper', null, 'Furniture moved within the house');
    await r.getByText('Rather type it?').last().click();
    await p.getByLabel('What is wrong, in words', { exact: true }).last().fill('Move a sofa and two beds to the upstairs rooms.');
    await nextButton(p).click();
    await p.waitForTimeout(4000);
    await nextButton(p).click();
    await p.waitForTimeout(2500);
    await r.getByLabel('Half a day', { exact: false }).first().click().catch(() => r.getByText('Half a day').first().click());
    await take(p, '26-post-3-hours', 'Step 3 for a Helper: how long do you need him?', 1500);
    await b.close();
  }
  // At night (A149): the job goes out at 7am. The demo is shown "at night" by __pechkasNight.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001112222');
    await p.evaluate(([home, place]) => { localStorage.setItem('pechkas.places', JSON.stringify([home])); window.__pechkasPlace = place; window.__pechkasNight = true; }, [HOME, PLACE]);
    await openJob(p, 'plumber', 0, 'Wash basin or kitchen sink fitting');
    await r.getByText('Rather type it?').last().click();
    await p.getByLabel('What is wrong, in words', { exact: true }).last().fill('Water is leaking under the kitchen sink.');
    await nextButton(p).click();
    await p.waitForTimeout(4000);
    await nextButton(p).click();
    await p.waitForTimeout(2500);
    await take(p, '23-post-3-night', 'Step 3 at night: what to do now, and "Goes out at 7am" on the button', 1500);
    await r.getByText(/^Post job/).last().click();
    await r.getByText(/goes out at/).first().waitFor({ timeout: 20000 }).catch(() => console.log('  (no night waiting screen)'));
    await take(p, '27-job-night', 'Posted at night: the job goes out at 7am', 2500);
    await b.close();
  }
  // From Search (A164): what she typed is already her description, so the job she taps opens on the price.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001112222');
    await p.evaluate(([home, place]) => { localStorage.setItem('pechkas.places', JSON.stringify([home])); localStorage.removeItem('pechkas.draft.job'); window.__pechkasPlace = place; }, [HOME, PLACE]);
    await go(p, '/find');
    await p.locator('input').last().fill('kitchen tap leaking badly');
    await take(p, '28-from-search-a', 'From Search: she types what is wrong and taps the job', 1500);
    await r.getByText('Leaking tap repair or replacement', { exact: true }).first().click();
    await p.waitForTimeout(3500);
    await take(p, '28-from-search-b', 'From Search: straight to the price, her words already the description', 1500);
    await r.getByText('Your words', { exact: false }).last().click();
    await p.waitForTimeout(1500);
    await take(p, '28-from-search-c', 'From Search: her words row opens step 1, to add a voice note or photo', 1500);
    await b.close();
  }
  // The same with no address saved on the phone: the map comes first.
  {
    const { b, p } = await start();
    const r = R(p);
    await signIn(p, '3001113333');
    await p.evaluate((place) => { localStorage.removeItem('pechkas.places'); localStorage.removeItem('pechkas.draft.job'); window.__pechkasPlace = place; }, PLACE);
    await go(p, '/find');
    await p.locator('input').last().fill('kitchen tap leaking badly');
    await p.waitForTimeout(1200);
    await r.getByText('Leaking tap repair or replacement', { exact: true }).first().click();
    await p.waitForTimeout(4000);
    await take(p, '28-from-search-d', 'From Search with no saved address: the map comes first', 1500);
    await b.close();
  }
}
