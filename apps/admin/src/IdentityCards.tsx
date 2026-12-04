import { useCallback, useEffect, useMemo, useState } from 'react';
import { CARD_REASONS, cardReasonLabel, cardReasonTells } from '@pechkas/shared/src/cards.ts';
import { Head } from './Duo.tsx';
import { ask, supabase } from './supabase.ts';
import { when } from './Guarantee.tsx';

/**
 * CNIC checks (A171): the owner looks at a technician's three photos beside
 * his profile photo and approves, or says why not with one tap. Until there
 * is a budget for the identity company, this is the identity check.
 *
 * Built to be fast: one technician at a time, oldest first; the four
 * pictures side by side, a tap makes one large; Approve is one tap; "Not
 * approved" is a row of ready-made reasons, each showing the exact sentence
 * he will read. The next one opens by itself. A decision can be changed
 * under "Decided".
 *
 * Only the owner's login can open the pictures (the storage rule), and no
 * CNIC number is ever typed here: the note box refuses one.
 */

type Card = {
  id: string;
  pro_id: string;
  full_name: string;
  phone: string | null;
  phone_checked: boolean;
  trades: string[];
  years: number;
  applied_at: string;
  pro_status: string;
  profile_face: string | null;
  front: string;
  back: string;
  face: string;
  sent_at: string;
  status: 'pending' | 'verified' | 'failed';
  reason: string | null;
  note: string | null;
  decided_at: string | null;
  decided_by: string | null;
  sends: number;
  earlier: { reason: string | null; at: string | null }[];
};
type Page = { mode: 'off' | 'hand' | 'company'; waiting: Card[]; decided: Card[]; files_gone: number };

const CHECK = [
  'It is a real CNIC card, front and back: all four corners, every word easy to read.',
  'The face on the card, the face holding it and his profile photo are the same man.',
  'The name on the card is the name written here.',
  'The card has not expired.',
];

/** How long ago, in the fewest words: "12 min", "3 h", "2 days". */
function ago(at: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 60000));
  if (min < 60) return `${min} min`;
  if (min < 60 * 48) return `${Math.round(min / 60)} h`;
  return `${Math.round(min / 1440)} days`;
}

/** Signed links, an hour long: the card pictures from their own bucket, his profile photo from the jobs' bucket. */
function useLinks(c: Card | null) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const key = c ? `${c.id}:${c.front}` : '';
  useEffect(() => {
    setUrls({});
    setFailed(false);
    if (!supabase || !c) return;
    let live = true;
    const take = (data: { path: string | null; signedUrl: string | null }[] | null) => {
      if (!live || !data) return;
      setUrls((u) => {
        const next = { ...u };
        data.forEach((d) => {
          if (d.path && d.signedUrl) next[d.path] = d.signedUrl;
        });
        return next;
      });
    };
    supabase.storage
      .from('identity-cards')
      .createSignedUrls([c.front, c.back, c.face], 3600)
      .then(({ data, error }) => (error ? live && setFailed(true) : take(data)));
    if (c.profile_face) supabase.storage.from('job-media').createSignedUrls([c.profile_face], 3600).then(({ data }) => take(data));
    return () => {
      live = false;
    };
    // The check and its pictures decide the links; the object itself is new on every refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { urls, failed };
}

/** The four pictures side by side. A tap makes one large; the arrows and Escape work there. */
function Photos({ c }: { c: Card }) {
  const { urls, failed } = useLinks(c);
  const shots = useMemo(
    () => [
      { label: 'Profile photo (what customers see)', path: c.profile_face },
      { label: 'Front of the card', path: c.front },
      { label: 'Back of the card', path: c.back },
      { label: 'Him holding the card', path: c.face },
    ],
    [c.profile_face, c.front, c.back, c.face],
  );
  const [big, setBig] = useState<number | null>(null);
  useEffect(() => {
    if (big === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBig(null);
      if (e.key === 'ArrowRight') setBig((b) => (b === null ? b : (b + 1) % shots.length));
      if (e.key === 'ArrowLeft') setBig((b) => (b === null ? b : (b + shots.length - 1) % shots.length));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [big, shots.length]);

  if (failed) return <p className="error" role="alert">The pictures could not be opened. Only the owner's login can open them. Refresh and try again.</p>;
  const shown = big === null ? null : shots[big];
  return (
    <>
      <div className="id-photos">
        {shots.map((sh, i) => {
          const url = sh.path ? urls[sh.path] : null;
          return (
            <figure key={sh.label}>
              {url ? (
                <button type="button" className="id-photo" onClick={() => setBig(i)} aria-label={`${sh.label}: make it large`}>
                  <img src={url} alt={sh.label} />
                </button>
              ) : (
                <div className="id-photo empty">{sh.path ? 'Opening…' : 'No profile photo yet'}</div>
              )}
              <figcaption>{sh.label}</figcaption>
            </figure>
          );
        })}
      </div>
      {shown && shown.path && urls[shown.path] ? (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={shown.label} onClick={() => setBig(null)}>
          <img src={urls[shown.path]} alt={shown.label} />
          <p>
            {shown.label} · tap anywhere to close · ← → for the other pictures
          </p>
        </div>
      ) : null}
    </>
  );
}

/** Approve in one tap, or pick a ready-made reason and send. */
function Decide({ c, onDone }: { c: Card; onDone: (said: string) => void }) {
  const [saying, setSaying] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    setSaying(false);
    setReason(null);
    setNote('');
    setProblem(null);
  }, [c.id]);

  async function send(ok: boolean) {
    setBusy(true);
    setProblem(null);
    const r = await ask('admin_decide_cards', { p_check: c.id, p_ok: ok, p_reason: ok ? null : reason, p_note: ok ? null : note.trim() || null });
    setBusy(false);
    if (!r.ok) return setProblem(r.why);
    onDone(ok ? `${c.full_name}: approved. He is told in the app.` : `${c.full_name}: not approved (${cardReasonLabel(reason)}). He is told in the app and can send new photos.`);
  }

  const other = reason === 'other';
  const ready = reason !== null && (!other || note.trim().length >= 5);
  return (
    <div className="id-decide">
      {!saying ? (
        <div className="row">
          <button className="approve" disabled={busy || c.status === 'verified'} onClick={() => send(true)}>
            {c.status === 'verified' ? 'Approved' : 'Approve'}
          </button>
          <button className="secondary" disabled={busy} onClick={() => setSaying(true)}>
            Not approved…
          </button>
        </div>
      ) : (
        <>
          <p>
            <strong>Why not?</strong> One tap. He reads the sentence under it, and can send new photos.
          </p>
          <div className="chips" role="group" aria-label="Reason">
            {CARD_REASONS.map((r) => (
              <button key={r.code} type="button" className={reason === r.code ? 'chip on' : 'chip'} aria-pressed={reason === r.code} onClick={() => setReason(r.code)}>
                {r.label}
              </button>
            ))}
          </div>
          {reason && !other ? <p className="id-tells">He will read: “{cardReasonTells(reason)}”</p> : null}
          {reason ? (
            <label>
              {other ? 'What should he do? He reads this.' : 'Add a line of your own (not needed)'}
              <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={other ? 'For example: hold the card closer to the camera' : ''} />
            </label>
          ) : null}
          <p className="muted">Never type a CNIC number or a phone number here.</p>
          <div className="row">
            <button className="danger" disabled={busy || !ready} onClick={() => send(false)}>
              Send “not approved”
            </button>
            <button className="secondary" disabled={busy} onClick={() => setSaying(false)}>
              Back
            </button>
          </div>
        </>
      )}
      {problem ? <p className="error" role="alert">{problem}</p> : null}
    </div>
  );
}

function Who({ c, names }: { c: Card; names: Record<string, string> }) {
  return (
    <>
      <h2>{c.full_name}</h2>
      <p>
        {c.phone ? `+${c.phone}` : 'No number'}
        {c.phone && !c.phone_checked ? ' (not checked)' : ''} · {c.trades.map((t) => names[t] ?? t).join(', ')} · {c.years} {c.years === 1 ? 'year' : 'years'} in the trade · applied {when(c.applied_at)}
      </p>
      <p className="muted">
        Photos sent {ago(c.sent_at)} ago{c.sends > 1 ? ` · try ${c.sends}` : ''}
        {c.earlier.length ? ` · not approved before: ${c.earlier.map((e) => cardReasonLabel(e.reason)).join(', ')}` : ''}
      </p>
    </>
  );
}

export function IdentityCards({ trades = {} }: { trades?: Record<string, string> }) {
  const [d, setD] = useState<Page | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [cleared, setCleared] = useState(0);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_identity_cards');
    if (error) {
      return setProblem(
        /admin_identity_cards|schema cache|does not exist/i.test(error.message)
          ? 'This page needs database file 078 (078_cnic_checked_by_pechkas.sql).'
          : /owner/i.test(error.message)
            ? 'Only the owner can open CNIC photos.'
            : error.message,
      );
    }
    setProblem(null);
    setD(data as Page);
  }, []);

  // Pictures that must go (replaced, or their account deleted): the database cannot delete a file, so this page does.
  const sweep = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.rpc('admin_card_files_gone');
    const paths = (data as string[] | null) ?? [];
    if (!paths.length) return;
    await supabase.storage.from('identity-cards').remove(paths);
    const { data: n } = await supabase.rpc('admin_card_files_cleared', { p_paths: paths });
    if (typeof n === 'number' && n > 0) setCleared((c) => c + n);
  }, []);

  useEffect(() => {
    load();
    sweep();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load, sweep]);

  async function turn(on: boolean) {
    if (on && !window.confirm('Switch the CNIC check on?\n\nFrom that moment no technician can take a job until you have approved his CNIC photos here. Technicians already working are stopped too, until they send theirs.')) return;
    if (!on && !window.confirm('Switch the CNIC check off?\n\nTechnicians can take jobs again without it. Photos already sent stay here.')) return;
    const r = await ask('admin_identity_by_hand', { p_on: on });
    if (!r.ok) setProblem(r.why);
    load();
  }

  const first = d?.waiting[0] ?? null;
  return (
    <>
      <Head icon="shield" title="CNIC checks" />
      <p className="lead">
        Technicians send three photos from the app: the front of their CNIC, the back, and themselves holding it. You approve, or say why not with one tap. Only your login can
        open these pictures.
      </p>
      {problem ? <p className="error" role="alert">{problem}</p> : null}
      {said ? <p className="id-said" role="status">{said}</p> : null}
      {d ? (
        <div className="stack">
          <section className={d.mode === 'hand' ? 'card' : 'card urgent'}>
            <h2>{d.mode === 'hand' ? 'The CNIC check is on' : d.mode === 'company' ? 'The identity company is doing the checks' : 'The CNIC check is off'}</h2>
            <p>
              {d.mode === 'hand'
                ? 'No technician can take a job until you have approved his photos here. Customers see “CNIC checked by Pechkas” on his profile.'
                : d.mode === 'company'
                  ? 'Photos are not asked for while the identity company is switched on (First jobs → Identity service).'
                  : 'Nobody is asked for CNIC photos, and technicians start with their number and face photo only. The welcome screen says “Verified technicians”: switch this on before the app goes to the public.'}
            </p>
            {d.mode !== 'company' ? (
              <div className="row">
                <button className={d.mode === 'hand' ? 'secondary' : ''} onClick={() => turn(d.mode !== 'hand')}>
                  {d.mode === 'hand' ? 'Switch it off' : 'Switch it on'}
                </button>
              </div>
            ) : null}
          </section>

          {first ? (
            <section className="card id-card">
              <p className="id-count">
                Waiting: {d.waiting.length} · oldest first
              </p>
              <Who c={first} names={trades} />
              <Photos c={first} />
              <ul className="id-check">
                {CHECK.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
              <Decide
                c={first}
                onDone={(s) => {
                  setSaid(s);
                  load();
                  sweep();
                }}
              />
            </section>
          ) : (
            <section className="card">
              <h2>Nobody is waiting</h2>
              <p className="muted">When a technician sends his photos, your phone is told and he appears here. This page asks again every half minute.</p>
            </section>
          )}

          <section className="card">
            <h2>Decided</h2>
            {d.decided.length === 0 ? <p className="muted">Nothing yet.</p> : null}
            <div className="lines">
              {d.decided.map((c) => (
                <div key={c.id} className="line-item">
                  <div className="row">
                    <div className="grow">
                      <strong>{c.full_name}</strong>{' '}
                      <span className={c.status === 'verified' ? 'id-ok' : 'id-no'}>{c.status === 'verified' ? 'Approved' : `Not approved: ${cardReasonLabel(c.reason)}`}</span>
                      <div className="muted">
                        {c.decided_at ? when(c.decided_at) : ''}
                        {c.decided_by ? ` · by ${c.decided_by}` : ''}
                        {c.note ? ` · “${c.note}”` : ''}
                      </div>
                    </div>
                    <button className="small secondary" onClick={() => setOpen(open === c.id ? null : c.id)}>
                      {open === c.id ? 'Close' : 'Open'}
                    </button>
                  </div>
                  {open === c.id ? (
                    <div className="id-card">
                      <Who c={c} names={trades} />
                      <Photos c={c} />
                      <p className="muted">Changing the decision tells him again. Approved by mistake? Choose “Not approved…” and a reason: he can take no job until he is approved again.</p>
                      <Decide
                        c={c}
                        onDone={(s) => {
                          setSaid(s);
                          setOpen(null);
                          load();
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            <p className="muted">
              The newest 40. Any technician's pictures can be opened from Technicians → his card → First jobs. Pictures are kept while he is with Pechkas and deleted when
              he deletes his account{cleared ? `. ${cleared} old ${cleared === 1 ? 'picture was' : 'pictures were'} deleted just now` : ''}
              {d.files_gone > 0 && !cleared ? `. ${d.files_gone} old ${d.files_gone === 1 ? 'picture is' : 'pictures are'} being deleted` : ''}.
            </p>
          </section>
        </div>
      ) : null}
    </>
  );
}

/** One technician's CNIC pictures on his record, for an issue later. Owner only: for anybody else the database answers nothing. */
export function CardsOf({ pro }: { pro: string }) {
  const [c, setC] = useState<Card | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    setShown(false);
    supabase?.rpc('admin_cards_of', { p_pro: pro }).then(({ data }) => setC((data as Card | null) ?? null));
  }, [pro]);
  if (!c) return null;
  return (
    <div className="id-ref">
      <p>
        <strong>His CNIC photos are kept by Pechkas.</strong>{' '}
        {c.status === 'verified' ? `Approved ${c.decided_at ? when(c.decided_at) : ''}` : c.status === 'failed' ? `Not approved: ${cardReasonLabel(c.reason)}` : 'Waiting for you under CNIC checks'}
        {c.decided_by ? ` by ${c.decided_by}` : ''}.
      </p>
      <button className="small secondary" onClick={() => setShown(!shown)}>
        {shown ? 'Hide the photos' : 'Show his CNIC photos'}
      </button>
      {shown ? <Photos c={c} /> : null}
    </div>
  );
}
