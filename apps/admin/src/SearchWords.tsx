import { useCallback, useEffect, useMemo, useState } from 'react';
import { ask, supabase } from './supabase.ts';

/**
 * Search learns the words people use (A165). What customers typed in Search
 * when no job matched, read from public.admin_search_misses(): the words and
 * how often, never who. Choosing the job a phrase means and tapping Add puts
 * it into Search on every phone, with no new copy of the app.
 *
 * Nothing is kept until it is switched on here (search_keep_words), and the
 * card is drawn either way (the owner's rule: every built feature is shown).
 * Adding a word by hand works while it is off: that keeps nothing about
 * anybody.
 */
type Miss = { words: string; times: number; first_day?: string; last_day: string };
type Added = { words: string; job_type_id: number; job: string; trade: string; added_at: string };
type Job = { id: number; name: string; trade: string };
type Page = { on: boolean; keep_days: number; open: Miss[]; open_count: number; set_aside: Miss[]; added: Added[]; jobs: Job[] };

/** Pakistan's day, as the database counts it. */
const pkDay = (back = 0) => new Date(Date.now() + 5 * 3600e3 - back * 864e5).toISOString().slice(0, 10);
const dayText = (d: string) =>
  d === pkDay() ? 'Today' : d === pkDay(1) ? 'Yesterday' : new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function JobSelect({ jobs, value, onChange, label }: { jobs: Job[]; value: string; onChange: (v: string) => void; label: string }) {
  const groups = useMemo(() => {
    const by: [string, Job[]][] = [];
    for (const j of jobs) {
      const last = by[by.length - 1];
      if (last && last[0] === j.trade) last[1].push(j);
      else by.push([j.trade, [j]]);
    }
    return by;
  }, [jobs]);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">Choose a job…</option>
      {groups.map(([trade, list]) => (
        <optgroup key={trade} label={trade}>
          {list.map((j) => (
            <option key={j.id} value={j.id}>
              {j.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export function SearchWords() {
  const [p, setP] = useState<Page | null>(null);
  const [missing, setMissing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** The job chosen for each phrase on the list, before Add is tapped. */
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [own, setOwn] = useState({ words: '', job: '' });

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_search_misses');
    // A database from before file 074 has no such function: the card says so instead of hiding.
    if (error || !data) return setMissing(true);
    setMissing(false);
    setP(data as Page);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn: string, args: Record<string, unknown>) => {
    setBusy(true);
    const r = await ask(fn, args);
    setBusy(false);
    setProblem(r.ok ? null : r.why);
    await load();
    return r.ok;
  };

  return (
    <section className="card">
      <h2>Words people searched that found nothing</h2>
      <p className="muted">
        What customers typed in Search when no job matched. Choose the job a word means and tap Add: from then on the app finds it, on
        every phone, with no update. A word for work Pechkas does not offer yet shows what people are asking for. Words only: no name
        or number is kept with them.
      </p>
      {problem ? <p className="error" role="alert">{problem}</p> : null}

      {missing ? (
        <p className="lead">Not ready yet: the database needs file 074 (074_search_words.sql). Run it, then open this page again.</p>
      ) : !p ? (
        <p className="lead">Loading…</p>
      ) : (
        <>
          {p.on ? (
            <div className="row">
              <p className="muted grow">
                Switched on. A phrase nobody types again for {p.keep_days} days is deleted, unless you added it.
              </p>
              <button className="secondary small" disabled={busy} onClick={() => act('admin_set_setting', { p_key: 'search_keep_words', p_value: 0 })}>
                Switch off
              </button>
            </div>
          ) : (
            <div className="search-off">
              <p>
                <strong>Not switched on yet.</strong> Nothing people type is kept until you switch it on. Switch it on only after the
                privacy page says that words typed in Search may be kept without a name. Until then you can still add words yourself,
                below.
              </p>
              <button className="small" disabled={busy} onClick={() => act('admin_set_setting', { p_key: 'search_keep_words', p_value: 1 })}>
                Switch on
              </button>
            </div>
          )}

          {p.open.length === 0 ? (
            <p className="lead">{p.on ? 'Nothing on the list. Every search has found a job.' : 'Nothing on the list.'}</p>
          ) : (
            <div className="scroll">
              <table className="ledger">
                <thead>
                  <tr>
                    <th>What they typed</th>
                    <th className="num">Times</th>
                    <th>Last typed</th>
                    <th>The job it means</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {p.open.map((m) => (
                    <tr key={m.words}>
                      <td>
                        <strong>{m.words}</strong>
                      </td>
                      <td className="num">{m.times}</td>
                      <td>{dayText(m.last_day)}</td>
                      <td>
                        <JobSelect jobs={p.jobs} value={chosen[m.words] ?? ''} onChange={(v) => setChosen((c) => ({ ...c, [m.words]: v }))} label={`The job “${m.words}” means`} />
                      </td>
                      <td>
                        <div className="buttons">
                          <button
                            className="small"
                            disabled={busy || !chosen[m.words]}
                            onClick={() => act('admin_search_add', { p_words: m.words, p_job_type: Number(chosen[m.words]) })}
                          >
                            Add
                          </button>
                          <button className="secondary small" disabled={busy} onClick={() => act('admin_search_set_aside', { p_words: m.words })}>
                            Not a job
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {p.open_count > p.open.length ? <p className="muted">Showing the {p.open.length} most typed of {p.open_count}.</p> : null}

          <h3>Add a word yourself</h3>
          <p className="muted">A word you know customers use. Plain letters only; numbers are dropped.</p>
          <div className="row">
            <input
              className="grow"
              value={own.words}
              onChange={(e) => setOwn((o) => ({ ...o, words: e.target.value }))}
              placeholder="The words, as people type them"
              aria-label="The words, as people type them"
              maxLength={60}
            />
            <JobSelect jobs={p.jobs} value={own.job} onChange={(v) => setOwn((o) => ({ ...o, job: v }))} label="The job these words mean" />
            <button
              className="small"
              disabled={busy || !own.words.trim() || !own.job}
              onClick={async () => {
                if (await act('admin_search_add', { p_words: own.words, p_job_type: Number(own.job) })) setOwn({ words: '', job: '' });
              }}
            >
              Add
            </button>
          </div>

          <details open={p.added.length > 0 && p.added.length <= 8}>
            <summary>Words you have added ({p.added.length})</summary>
            {p.added.length === 0 ? (
              <p className="muted">None yet.</p>
            ) : (
              <div className="scroll">
                <table className="ledger">
                  <tbody>
                    {p.added.map((a) => (
                      <tr key={a.words}>
                        <td>
                          <strong>{a.words}</strong>
                        </td>
                        <td>
                          {a.job} <span className="muted">· {a.trade}</span>
                        </td>
                        <td>
                          <button className="secondary small" disabled={busy} onClick={() => act('admin_search_remove', { p_words: a.words })}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>

          {p.set_aside.length ? (
            <details>
              <summary>Not a job ({p.set_aside.length})</summary>
              <div className="scroll">
                <table className="ledger">
                  <tbody>
                    {p.set_aside.map((m) => (
                      <tr key={m.words}>
                        <td>
                          <strong>{m.words}</strong>
                        </td>
                        <td className="num">{m.times}</td>
                        <td>
                          <button className="secondary small" disabled={busy} onClick={() => act('admin_search_set_aside', { p_words: m.words, p_back: true })}>
                            Put back
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ) : null}
        </>
      )}
    </section>
  );
}
