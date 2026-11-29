// A brand-new technician: his name, the application, its mistakes, and his first steps.
import { signIn, R, go } from '../lib.mjs';

export const section = { id: 'new', title: 'New technician applying', blurb: "A brand-new technician's application and his first steps." };

export default async function run({ start, take, takeLong }) {
  const { b, p } = await start();
  await signIn(p, '3007776666');
  await R(p).getByText('I am a technician', { exact: true }).first().click();
  await p.waitForTimeout(1500);
  await R(p).getByLabel('Your first name', { exact: true }).last().fill('Kamran');
  await take(p, '79-new-name', 'His first name, as a technician');
  await R(p).getByText('Continue to the application', { exact: true }).last().click();
  await p.waitForTimeout(2500);

  await takeLong(p, '80-apply', 'Work with Pechkas (application)', 7, 2000);

  // Sent with nothing filled in: the red line beside the box, and the message at the top.
  await R(p).getByText('Submit application', { exact: true }).last().click();
  await p.waitForTimeout(1200);
  // Bring the marked box into view under the message at the top.
  await p.evaluate(() => {
    const box = [...document.querySelectorAll('#root input')].find((e) => e.getAttribute('aria-label') === 'Full name, as on your ID card');
    const sc = window.__sc;
    if (box && sc) sc.scrollTop += box.getBoundingClientRect().top - 330;
  });
  await take(p, '81-apply-mistakes', 'Application sent with a mistake', 2000);

  await R(p).getByLabel('Full name, as on your ID card', { exact: true }).last().fill('Kamran Iqbal');
  for (const t of ['Plumber', 'Water tank']) await R(p).getByText(t, { exact: true }).first().click();
  for (let i = 0; i < 5; i++) await R(p).getByLabel('+1', { exact: true }).first().click();
  for (const s of ['G‑13', 'G‑14', 'G‑15']) await R(p).getByText(s, { exact: true }).first().click();
  await R(p).getByLabel('About you (optional)').last().fill('Trained at a plumbing workshop in Rawalpindi. Taps, geysers, water motors and overhead tanks.').catch(() => {});
  await R(p).getByText('Submit application', { exact: true }).last().click();
  await p.waitForTimeout(3000);
  await takeLong(p, '82-apply-received', 'Application received', 3, 1500);

  await R(p).getByLabel('Menu', { exact: true }).first().click();
  await take(p, '83-new-menu', 'Menu, before he is approved');
  await R(p).getByLabel('Close the menu', { exact: true }).last().click();
  await p.waitForTimeout(600);

  await go(p, '/pro/first-jobs');
  await takeLong(p, '83-new-first-jobs', 'Your first jobs, before the first job', 4, 2500);
  await go(p, '/pro/check-number');
  await take(p, '84-check-number', 'Check your number', 2000);
  await go(p, '/pro/quiz?key=rules');
  await take(p, '85-quiz', 'The rules quiz (opened while it is off)', 2500);
  if (p.errs.length) console.log('  page errors:', p.errs.slice(0, 3));
  await b.close();
}
