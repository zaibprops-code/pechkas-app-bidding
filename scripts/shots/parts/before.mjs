// Before signing in: the welcome pages, the legal pages and Safety open signed out, sign-in by
// phone and by email, the code, and the first question every new account answers.
import { R, go, phoneBars } from '../lib.mjs';

/** Turn the welcome pages (a horizontal pager) to page n, as a swipe would. */
const pager = (p, n) => p.locator('[aria-label="What Pechkas is"]').evaluate((e, n) => { e.scrollLeft = e.clientWidth * n; }, n);

export const section = { id: 'before', title: 'Before signing in', blurb: 'The welcome pages, sign-in and the first question every new account answers.' };

export default async function run({ start, take }) {
  // The welcome pages, the legal pages and Safety, signed out.
  {
    const { b, p } = await start();
    const r = R(p);
    await take(p, '01-welcome-1', 'Welcome, page 1');
    // Pages 2 and 3 are green and ink: the phone draws its clock and icons in white there.
    await phoneBars(p, true);
    await pager(p, 1);
    await take(p, '01-welcome-2', 'Welcome, page 2', 1500);
    await pager(p, 2);
    await take(p, '01-welcome-3', 'Welcome, page 3', 1500);
    await pager(p, 0);
    await phoneBars(p, false);
    await p.waitForTimeout(800);
    await r.getByText('Terms of Use', { exact: true }).last().click();
    await take(p, '02-legal-terms', 'Terms of use (from the welcome screen)', 1800);
    await go(p, '/legal');
    await take(p, '02-legal-index', 'Legal documents', 1500);
    await go(p, '/safety');
    await take(p, '03-safety', 'Safety, signed out', 1500);
    await b.close();
  }
  // Sign in with phone: empty, then a whole number typed; the code, then the right code.
  {
    const { b, p } = await start();
    const r = R(p);
    await r.getByText('Continue with phone').click();
    await take(p, '04-sign-in-phone', 'Sign in with phone', 1200);
    await p.getByLabel('Mobile number', { exact: true }).last().fill('3009998881');
    await take(p, '04-sign-in-phone-typed', 'Number complete', 1200);
    await r.getByText('Continue', { exact: true }).last().click();
    await p.waitForTimeout(1500);
    await take(p, '05-verify-code', 'Enter the code', 600);
    await p.getByLabel('Code, 6 numbers', { exact: true }).last().fill('123456');
    await take(p, '05-verify-code-typing', 'Right code: verified', 300);
    await p.waitForTimeout(3500);
    await take(p, '06-choose-side', 'How will you use Pechkas? (a new account)', 1200);
    await r.getByText('I need a repair').first().click();
    await take(p, '07-welcome-customer', 'Welcome, customer (after tapping I need a repair)', 1500);
    // Change, back to the question, then the technician's way.
    await p.getByLabel('Change customer or technician').last().click();
    await p.waitForTimeout(1500);
    await r.getByText('I am a technician').first().click();
    await take(p, '08-welcome-technician', 'About you, technician (after tapping I am a technician)', 1500);
    await b.close();
  }
  // Sign in with email.
  {
    const { b, p } = await start();
    const r = R(p);
    await r.getByLabel('Continue with email').last().click();
    await p.waitForTimeout(1200);
    await p.getByLabel('Email address', { exact: true }).last().fill('sara@gmail.com');
    await take(p, '04-sign-in-email', 'Sign in with email', 1200);
    await b.close();
  }
}
