import { useCallback, useEffect, useState } from 'react';
import { Head } from './Duo.tsx';
import { rupees } from '@pechkas/shared';
import { ask, supabase } from './supabase.ts';
import { WriteTo } from './WriteTo.tsx';
import { MediaList } from './Jobs.tsx';

/**
 * Everything somebody has told Pechkas is wrong: emergencies first, then
 * guarantee claims and problems. Each has the address and a way to write to each side in the app
 * and, for an emergency, where the phone was. Nothing is closed without a
 * note of what was done.
 *
 * The office answers in writing, never by a call (the owner's rule): the
 * answer box is what the person reads in the app, on the job and in Help;
 * their notification says only that the office answered. The closing note
 * is the office's own record and is never shown to them.
 */

type Media = { path: string; kind: 'photo' | 'voice' | 'video'; seconds: number | null };
type ThreadMessage = { from_support: boolean; staff: string | null; body: string | null; media: Media[]; at: string };

type Problem = {
  /** Since A141: the files of the first message, and everything said after it, in order. */
  media?: Media[];
  thread?: ThreadMessage[];
  /** The last word is theirs: it waits for Support. */
  waiting?: boolean;
  id: string;
  kind: 'problem' | 'guarantee' | 'emergency' | 'message' | 'office';
  side: 'customer' | 'pro';
  body: string | null;
  lat: number | null;
  lng: number | null;
  mistake: boolean;
  status: 'open' | 'closed';
  office_note: string | null;
  created_at: string;
  closed_at: string | null;
  closed_by: string | null;
  answer: string | null;
  answered_at: string | null;
  answered_by: string | null;
  can_answer: boolean;
  urgent: boolean;
  /** Who wrote (or, for `office`, who the office wrote to). */
  person: { name: string | null };
  /** None when they wrote about nothing in particular. */
  job: { id: string; ref: string; title: string; status: string; stage: string | null; address: string; job_lat: number | null; job_lng: number | null; finished_at: string | null; collect_paisa: number | null } | null;
  customer: { name: string } | null;
  pro: { name: string } | null;
};

const KIND = { emergency: 'EMERGENCY', guarantee: 'Guarantee claim', problem: 'Problem', message: 'Message', office: 'The office wrote' } as const;
const time = (t: string) => new Date(t).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
const map = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

export function Problems() {
  const [status, setStatus] = useState<'open' | 'closed'>('open');
  const [rows, setRows] = useState<Problem[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_problems', { p_status: status });
    if (error) return setProblem(`Could not load: ${error.message}`);
    setProblem(null);
    setRows((data as Problem[]) ?? []);
  }, [status]);

  useEffect(() => {
    setRows(null);
    load();
    // Every 15 seconds: an emergency must not wait for a click.
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <>
      <Head icon="help" title="Problems" />
      <nav className="tabs" aria-label="Problems">
        <button className={status === 'open' ? 'tab on' : 'tab'} aria-pressed={status === 'open'} onClick={() => setStatus('open')}>Open</button>
        <button className={status === 'closed' ? 'tab on' : 'tab'} aria-pressed={status === 'closed'} onClick={() => setStatus('closed')}>Closed</button>
        <button className="tab" onClick={load}>Refresh</button>
      </nav>
      {problem ? <p className="error" role="alert">{problem}</p> : null}
      {rows === null ? <p className="lead">Loading…</p> : null}
      {rows?.length === 0 ? <p className="lead">{status === 'open' ? 'Nothing open. Nobody has told us anything is wrong.' : 'Nothing closed yet.'}</p> : null}
      <div className="list">
        {rows?.map((p) => <ProblemCard key={p.id} p={p} onChanged={load} />)}
      </div>
    </>
  );
}

function ProblemCard({ p, onChanged }: { p: Problem; onChanged: () => void }) {
  const [note, setNote] = useState('');
  const [answer, setAnswer] = useState(p.thread ? '' : (p.answer ?? ''));
  const [msg, setMsg] = useState<string | null>(null);
  const [answerMsg, setAnswerMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const who = `${p.kind === 'office' ? 'To ' : ''}${p.side === 'customer' ? 'the customer' : 'the technician'}, ${p.person.name ?? 'who has left Pechkas'}`;

  async function send() {
    setBusy(true);
    const r = await ask('admin_answer_problem', { p_id: p.id, p_answer: answer });
    setBusy(false);
    if (!r.ok) return setAnswerMsg(r.why);
    setAnswerMsg(null);
    if (p.thread) setAnswer('');
    onChanged();
  }

  async function close() {
    setBusy(true);
    const r = await ask('admin_close_problem', { p_id: p.id, p_note: note });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    onChanged();
  }

  return (
    <article className={p.urgent ? 'card urgent' : 'card'}>
      <div className="card-head">
        <div>
          <p className={p.kind === 'emergency' && !p.mistake ? 'kind emergency' : 'kind'}>
            {KIND[p.kind]}
            {p.mistake ? ' — pressed by mistake, they say' : ''}
          </p>
          <h2>{p.job ? `${p.job.ref} · ${p.job.title}` : 'Not about a job'}</h2>
          <p className="muted">
            {who} · {time(p.created_at)}
          </p>
        </div>
      </div>
      {p.body && p.kind !== 'emergency' ? <p className="about">“{p.body}”</p> : null}
      {p.media?.length ? <MediaList items={p.media} /> : null}
      {p.waiting ? <p className="kind">Waiting for Support's answer</p> : null}
      {p.job ? (
        <>
      <p>
        <strong>Where:</strong> {p.job!.address}
        {p.job!.job_lat !== null && p.job!.job_lng !== null ? (
          <>
            {' · '}
            <a href={map(p.job!.job_lat, p.job!.job_lng)} target="_blank" rel="noreferrer">the job's pin</a>
          </>
        ) : null}
      </p>
      {p.lat !== null && p.lng !== null ? (
        <p>
          <strong>The phone was here when the button was pressed:</strong>{' '}
          <a href={map(p.lat, p.lng)} target="_blank" rel="noreferrer">open in Google Maps</a>
        </p>
      ) : p.kind === 'emergency' ? (
        <p className="muted">The phone did not say where it was.</p>
      ) : null}
      <p className="muted">
        Job: {p.job!.status}
        {p.job!.stage ? ` · ${p.job!.stage.replace('_', ' ')}` : ''}
        {p.job!.collect_paisa ? ` · collected ${rupees(p.job!.collect_paisa)}` : ''}
        {p.job!.finished_at ? ` · finished ${time(p.job!.finished_at)}` : ''}
      </p>
        </>
      ) : null}
      {/* The other side of the job, in the app: the office never calls. */}
      {p.job && p.kind !== 'office' ? (
        <div className="buttons">
          {p.side === 'pro' && p.customer ? <WriteTo name={p.customer.name} job={p.job.id} side="customer" /> : null}
          {p.side === 'customer' && p.pro ? <WriteTo name={p.pro.name} job={p.job.id} side="pro" /> : null}
        </div>
      ) : null}
      {/* The whole conversation since the first message (A141). An older database has only the latest answer. */}
      {p.thread?.length ? (
        <ol className="chat">
          {p.thread.map((m, i) => (
            <li key={i} className={m.from_support ? 'pro' : undefined}>
              <span className="muted">
                {time(m.at)} · {m.from_support ? `Support${m.staff ? ` (${m.staff})` : ''}` : (p.person.name ?? 'They').split(' ')[0]}
              </span>
              {m.body ? <p>{m.body}</p> : null}
              {m.media?.length ? <MediaList items={m.media} /> : null}
            </li>
          ))}
        </ol>
      ) : p.answer ? (
        <p>
          <strong>{p.kind === 'office' ? 'What Support wrote' : 'Your answer in the app'}{p.answered_at ? `, ${time(p.answered_at)}` : ''}{p.answered_by ? ` by ${p.answered_by}` : ''}:</strong> {p.answer}
        </p>
      ) : null}
      {p.kind === 'office' && !p.thread ? null : p.can_answer ? (
        <section className="decide">
          <label>
            {p.thread ? `Reply to ${(p.person.name ?? 'them').split(' ')[0]} in the app (they read exactly this)` : p.answer ? 'Correct your answer' : `Answer ${(p.person.name ?? 'them').split(' ')[0]} in the app (they read exactly this)`}
            <textarea value={answer} maxLength={500} rows={3} onChange={(e) => setAnswer(e.target.value)} />
          </label>
          <p className="muted">They are told the office answered, with the job number only; the words stay in the app. No CNIC numbers.</p>
          <div className="buttons">
            <button disabled={busy || answer.trim().length < 3} onClick={send}>{p.thread ? 'Send' : p.answer ? 'Send the correction' : 'Send the answer'}</button>
          </div>
          {answerMsg ? <p className="error" role="alert">{answerMsg}</p> : null}
        </section>
      ) : (
        <p className="muted">The person who sent this has deleted their account, so nobody can read an answer.</p>
      )}
      {p.status === 'open' ? (
        <section className="decide">
          <label>
            What was done about it (the office's own record, never shown to them)
            <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="buttons">
            <button disabled={busy} onClick={close}>Close it</button>
          </div>
          {msg ? <p className="error" role="alert">{msg}</p> : null}
        </section>
      ) : (
        <p>
          <strong>Closed {p.closed_at ? time(p.closed_at) : ''}{p.closed_by ? ` by ${p.closed_by}` : ''}:</strong> {p.office_note}
        </p>
      )}
    </article>
  );
}
