// A brand-new technician, the inDrive way (A153): the start page, his work, the parts of
// the form one by one (with what a missing box looks like), Thank you, his application page
// as it fills in, the quiz, "You are approved", going online and his home area.
import { signIn, R, go } from '../lib.mjs';

export const section = { id: 'new', title: 'New technician applying', blurb: "A brand-new technician's start, the inDrive way: his work, his photo and name, his identity, then approval and going online." };

const FACE = new URL('../../../apps/mobile/assets/apply/good.webp', import.meta.url).pathname;
const CARD = new URL('../../../apps/mobile/assets/apply/card.webp', import.meta.url).pathname;
const sql = (p, q) => p.evaluate((q) => window.__pechkasSql(q), q);
/** A popup (a Sheet) is drawn outside #root. */
const tap = async (p, text, wait = 900) => {
  await p.getByText(text, { exact: true }).last().click();
  await p.waitForTimeout(wait);
};
const click = async (p, text, wait = 900) => {
  await R(p).getByText(text, { exact: true }).last().click();
  await p.waitForTimeout(wait);
};

export default async function run({ start, take, takeLong }) {
  const { b, p } = await start();
  // The identity company's check and the rules quiz switched on, as the office can: so every page shows.
  await sql(p, `UPDATE public.identity_service SET is_on = true, service = 'example' WHERE id = 1`);
  await sql(p, `UPDATE public.quizzes SET is_on = true WHERE key = 'rules'`);

  await signIn(p, '3007776666');
  await click(p, 'I am a technician', 1800);
  await take(p, '79-new-start', 'Earn with Pechkas (before the application)');

  await click(p, 'Technician', 1500);
  await take(p, '80-new-work', 'Choose your work');
  await click(p, 'Plumber', 300);
  await click(p, 'Water tank', 300);
  await take(p, '80-new-work-chosen', 'Choose your work · two chosen');
  await R(p).getByText('Next · 2 chosen', { exact: true }).last().click();
  await p.waitForTimeout(250);
  await take(p, '81-new-loading', 'Getting his form ready', 100);
  await p.waitForTimeout(900);

  await take(p, '82-new-part1', '1 of 3 · Personal information');
  // Help from the form, before his account has a mode: the technician's answers, and Support once he has set up.
  await click(p, 'Help', 1800);
  await take(p, '82-new-help', 'Help, opened from the application');
  await R(p).getByText('Message Support', { exact: true }).last().scrollIntoViewIfNeeded();
  await click(p, 'Message Support', 900);
  await take(p, '82-new-help-support', 'Help from the application: Support answers once he has set up', 300);
  await p.goBack();
  await p.waitForTimeout(1200);
  await click(p, 'Next', 700);
  await take(p, '82-new-part1-missing', '1 of 3 · Personal information, with what is missing in red');

  await R(p).getByLabel('Your photo', { exact: true }).last().click();
  await p.waitForTimeout(900);
  await take(p, '83-new-photo-guide', 'Your photo: right and wrong, then Take a picture');
  // A browser has no camera: the picture is handed to the file picker, as a phone's camera would.
  const [chooser] = await Promise.all([p.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null), click(p, 'Take a picture', 300)]);
  if (chooser) await chooser.setFiles(FACE);
  await p.waitForTimeout(1500);
  await R(p).getByLabel('Full name (as on your ID card)', { exact: true }).last().fill('Kamran Iqbal');
  await take(p, '83-new-part1-done', '1 of 3 · Personal information, done');
  await click(p, 'Next', 1200);

  await take(p, '84-new-part2', '2 of 3 · Your work');
  await R(p).getByLabel('Years of experience', { exact: true }).last().click();
  await p.waitForTimeout(900);
  await take(p, '84-new-years', 'Years of experience: a list from below');
  await tap(p, '6 years', 800);
  await R(p).getByLabel('Code from a technician', { exact: true }).last().click();
  await p.waitForTimeout(800);
  await take(p, '84-new-code', 'Code from a technician (optional)');
  const code = (await sql(p, `SELECT public.referral_code(id) AS c FROM public.pros WHERE status = 'approved' LIMIT 1`))[0]?.c ?? '';
  await p.getByLabel('Code from a technician', { exact: true }).last().fill(code);
  await tap(p, 'OK', 600);
  await take(p, '85-new-part2-done', '2 of 3 · Your work, done');
  await click(p, 'Next', 3000);

  await take(p, '86-new-part3', '3 of 3 · Your identity (with the identity company, kept for later)');
  await R(p).getByLabel('CNIC card and your face', { exact: true }).last().click();
  await p.waitForTimeout(900);
  await take(p, '86-new-id-guide', 'The identity company: right and wrong, then Start the check (kept for later)');
  // The check itself is the identity company's own page (not Pechkas'): the demo stops here.
  await R(p).getByLabel('Back', { exact: true }).first().click();
  await p.waitForTimeout(700);

  // A171: until there is a budget for the company, Pechkas checks the card itself, from three
  // photos he sends. The owner's switch (office panel, CNIC checks), set here as that button sets it.
  await sql(p, `UPDATE public.identity_service SET is_on = true, by_hand = true, service = 'Pechkas' WHERE id = 1`);
  // The form reads which way is on whenever he comes back to it: Help and back, as he might.
  await click(p, 'Help', 1500);
  await p.goBack();
  await p.waitForTimeout(1500);
  await take(p, '86-new-part3-cnic', '3 of 3 · Your identity, when Pechkas checks the CNIC itself');
  await R(p).getByLabel('CNIC card and your face', { exact: true }).last().click();
  await p.waitForTimeout(1500);
  await take(p, '86-new-cnic', 'Your CNIC, checked by Pechkas: three photos');
  // A browser has no camera: each picture is handed to the file picker. A card with no writing, a cartoon face.
  for (const [label, file] of [['Front of your card', CARD], ['Back of your card', CARD], ['You, holding your card', FACE]]) {
    const [pick] = await Promise.all([p.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null), R(p).getByLabel(label, { exact: true }).last().click()]);
    if (pick) await pick.setFiles(file);
    await p.waitForTimeout(1200);
  }
  await take(p, '86-new-cnic-ready', 'Your CNIC: the three photos taken');
  await click(p, 'Send to Pechkas', 3000);
  await take(p, '86-new-cnic-sent', 'Your CNIC: sent, Pechkas is checking');
  await click(p, 'OK', 1500);
  await take(p, '86-new-part3-sent', '3 of 3 · Your identity, his CNIC photos sent');
  await click(p, 'Next', 1200);
  await take(p, '87-new-thanks', 'Thank you');
  await click(p, 'OK', 2500);

  await take(p, '88-new-application', 'His application: his CNIC is being checked');
  // Pechkas could not read the card: one tap on a ready-made reason in the office panel, and he reads what to do.
  await sql(p, `UPDATE public.identity_checks SET status = 'failed', reason = 'blurry', decided_at = now() WHERE by_hand AND pro_id = (SELECT id FROM public.pros WHERE full_name = 'Kamran Iqbal')`);
  await go(p, '/pro/money');
  await go(p, '/pro');
  await take(p, '88-new-application-again', 'His application: the CNIC photos need another try', 2000);
  await go(p, '/pro/cnic');
  await take(p, '88-new-cnic-again', 'Your CNIC: why the photos were not accepted, and another try', 1500);
  await p.goBack();
  await p.waitForTimeout(1200);
  // Approved in the office panel: one tap.
  await sql(p, `UPDATE public.identity_checks SET status = 'verified', reason = NULL, decided_at = now() WHERE by_hand AND pro_id = (SELECT id FROM public.pros WHERE full_name = 'Kamran Iqbal')`);
  await go(p, '/pro/money');
  await go(p, '/pro');
  await take(p, '88-new-application-checked', 'His application: CNIC checked by Pechkas', 2000);

  await R(p).getByLabel('Menu', { exact: true }).first().click();
  await take(p, '89-new-menu', 'Menu, before he is approved');
  await R(p).getByLabel('Close the menu', { exact: true }).last().click();
  await p.waitForTimeout(600);

  await R(p).getByText('Take quiz', { exact: true }).last().click();
  await p.waitForTimeout(2000);
  await take(p, '90-new-quiz', 'The rules quiz, one question a page (once it is switched on)');
  await go(p, '/pro');
  await sql(p, `UPDATE public.quizzes SET is_on = false WHERE key = 'rules'`);
  await go(p, '/pro/quiz?key=rules');
  await take(p, '90-new-quiz-off', 'The rules quiz, opened while it is off', 2000);

  await go(p, '/pro/check-number');
  await take(p, '91-new-check-number', 'Check your mobile number (an email account)', 1500);

  // Approved by the rules: "You are approved", once.
  await sql(p, `UPDATE public.pros SET status = 'approved', approved_how = 'rule' WHERE full_name = 'Kamran Iqbal'`);
  await go(p, '/pro/money');
  await go(p, '/pro');
  await take(p, '92-new-approved', 'You are approved', 2000);

  // Going online: why location, then the home area, asked once.
  await p.context().grantPermissions(['geolocation']);
  await p.context().setGeolocation({ latitude: 33.6837, longitude: 72.9876, accuracy: 8 });
  await click(p, 'Go online', 2500);
  if (await R(p).getByText('Allow location', { exact: false }).count()) {
    await take(p, '93-new-where', 'Why Pechkas needs his location');
    await R(p).getByText('Allow location', { exact: false }).last().click();
    await p.waitForTimeout(3000);
  }
  await take(p, '94-new-home-area', 'Is this where you usually work? (asked once, the first time he goes online)', 1500);

  // A174: nobody goes online without a photo. Only an account from before photos were required
  // can meet this, so the shot takes Kamran's photo away and has him try again.
  await tap(p, 'Not now', 1200).catch(() => {});
  await sql(p, `DELETE FROM public.pro_faces WHERE pro_id = (SELECT id FROM public.pros WHERE full_name = 'Kamran Iqbal')`);
  await sql(p, `UPDATE public.pros SET online = false WHERE full_name = 'Kamran Iqbal'`);
  await go(p, '/pro/money');
  await go(p, '/pro');
  await p.waitForTimeout(1500);
  await click(p, 'Go online', 3000);
  await take(p, '95-new-photo-first', 'Add your photo to go online (an account from before photos were required)', 1200);
  if (p.errs.length) console.log('  page errors:', p.errs.slice(0, 3));
  await b.close();
}
