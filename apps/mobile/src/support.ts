import type { Report } from './components/Reports.tsx';
import type { DuoName } from './components/DuoIcon';
import { CUSTOMER_HELP, TECHNICIAN_HELP, type HelpQA } from './help.ts';

/**
 * Help with one job (A139, the owner's design, 28 November 2026, after
 * looking at how big apps do it): the person picks the job, then what went
 * wrong in plain words; each problem shows the answer Help already gives
 * (`q` names the question in `src/help.ts`, so the words are never written
 * twice), then **Message Support** about it. "Something else" goes straight
 * to the message. Which problems are offered depends on where the job is,
 * so nobody is offered "It has failed again" on a job nobody has done.
 */

export type OfficeJob = { id: string; ref: string; title: string; status: string; trade: string | null };
/**
 * `icon` says the problem in a picture as well as words (many customers read
 * little); `photo` opens Message Support with the photo and voice note first.
 */
export type Problem = { title: string; q?: string; icon: DuoName; photo?: boolean };

/** How a job stands, in a few words, for a row. */
export const JOB_STATUS: Record<string, string> = {
  open: 'Looking for a technician',
  assigned: 'Happening now',
  done: 'Done',
  stopped: 'Visit fee only',
  cancelled: 'Cancelled',
};

const ELSE: Problem = { title: 'Something else', icon: 'help' };

/** D3 (A152): the technician is responsible; Support decides from the before photo. */
const DAMAGE: Problem = { title: 'Something got damaged', q: 'Something got damaged. What now?', icon: 'broken', photo: true };

const CUSTOMER: Record<string, Problem[]> = {
  open: [
    { title: 'Nobody has offered yet', q: 'Nobody has offered. What can I do?', icon: 'clock' },
    { title: 'I want to cancel', q: 'Can I cancel a job?', icon: 'trash' },
  ],
  assigned: [
    { title: 'He is late or cannot come', q: 'My technician is late or cannot come.', icon: 'clock' },
    { title: 'He asks for a higher price', q: 'He asks for a higher price. What now?', icon: 'tag' },
    DAMAGE,
    { title: 'Is this the man Pechkas sent?', q: 'Is this the man Pechkas sent?', icon: 'person' },
    { title: 'I want to cancel', q: 'Can I cancel a job?', icon: 'trash' },
  ],
  done: [
    { title: 'It has failed again', q: 'It has failed again. What now?', icon: 'medal' },
    DAMAGE,
    { title: 'Pechkas asks me about a payment', q: 'Pechkas asks me about a payment.', icon: 'wallet' },
    { title: 'Something unsafe happened', q: 'How do I report something unsafe?', icon: 'shield' },
    { title: 'I do not want him sent again', q: 'Can I stop a technician being sent again?', icon: 'lock' },
  ],
  stopped: [
    { title: 'I disagree with the visit fee', q: 'I disagree with a visit fee.', icon: 'tag' },
    DAMAGE,
    { title: 'Something unsafe happened', q: 'How do I report something unsafe?', icon: 'shield' },
    { title: 'I do not want him sent again', q: 'Can I stop a technician being sent again?', icon: 'lock' },
  ],
  cancelled: [{ title: 'Was anything charged?', q: 'Does cancelling cost anything?', icon: 'wallet' }],
};

const TECHNICIAN: Record<string, Problem[]> = {
  assigned: [
    { title: 'Nobody answers at the door', q: 'Nobody answers at the door.', icon: 'home' },
    { title: 'The guard will not let me in', q: 'The guard will not let me in.', icon: 'lock' },
    { title: 'The job needs more than the agreed price', q: 'The job needs more than the agreed price.', icon: 'tag' },
  ],
  done: [
    { title: 'The customer did not pay me in full', q: 'The customer did not pay me in full.', icon: 'wallet' },
    { title: 'The customer says it is not finished', q: 'The customer says it is not finished.', icon: 'jobs' },
  ],
  stopped: [{ title: 'The customer declined a new price', q: 'The customer declined a new price.', icon: 'tag' }],
};

export function problemsFor(status: string, pro: boolean): Problem[] {
  return [...((pro ? TECHNICIAN : CUSTOMER)[status] ?? []), ELSE];
}

/** The answer Help gives to a question, found by its words. */
export function answerTo(q: string | undefined, pro: boolean): HelpQA | null {
  if (!q) return null;
  for (const t of pro ? TECHNICIAN_HELP : CUSTOMER_HELP) for (const qa of t.qa) if (qa.q === q) return qa;
  return null;
}

/** Every problem a job can be offered, for the test that each one finds its answer. */
export const ALL_PROBLEMS = { customer: CUSTOMER, technician: TECHNICIAN };

/** Where a message to Pechkas Support stands, in a word for its row. */
export function stateOf(r: Report): { word: string; tone: 'wait' | 'done' | 'quiet' } {
  // The latest message decides (A141); an older database has only the one answer.
  const last = r.last_from ?? (r.kind === 'office' || r.answer ? 'support' : 'me');
  if (!r.open && r.kind !== 'office' && last === 'me') return { word: 'Closed', tone: 'quiet' };
  if (last === 'support') return { word: r.kind === 'office' && !r.replies ? 'From Support' : 'Answered', tone: 'done' };
  return { word: 'Waiting', tone: 'wait' };
}

/** The line under a conversation in the inbox: its latest words, or what its files were. */
export function lastLine(r: Report): string {
  // An older database has no last message: the first one stands in.
  const words = r.last_at !== undefined ? r.last_body : r.kind === 'office' ? r.answer : r.body;
  if (words) return `${r.last_from === 'support' ? 'Support: ' : ''}${words}`;
  if (r.kind === 'emergency' && !r.replies) return 'You pressed Emergency.';
  const m = (r.last_at !== undefined ? r.last_media : r.media) ?? [];
  if (m.some((x) => x.kind === 'voice')) return 'A voice note';
  if (m.some((x) => x.kind === 'video')) return 'A video';
  if (m.length) return m.length === 1 ? 'A photo' : `${m.length} photos`;
  return 'A message';
}

