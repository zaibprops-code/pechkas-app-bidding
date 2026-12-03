import { useCallback, useEffect, useState } from 'react';
import { ask, supabase } from './supabase.ts';

/**
 * The address search by name (A166). On the map step of Post a job, what a
 * customer types is asked of Google's Places service through the database,
 * with a key kept in Supabase Vault. This card says how that stands, from
 * public.admin_place_search(): the switch, whether the key and the http
 * extension are there, how much of Google's free amount this month has used,
 * and the last thing Google refused. "Try it now" asks Google once and says
 * in plain words whether it works.
 *
 * The card is drawn before any of it is set up (the owner's rule: every
 * built feature is shown), saying what is missing and where to put it right.
 * It never shows the key, or anything anybody typed: neither is kept.
 */
type Page = {
  on: boolean;
  key: boolean;
  http: boolean;
  ready: boolean;
  month: string;
  suggests: number;
  suggest_limit: number;
  details: number;
  detail_limit: number;
  per_day: number;
  ok_at: string | null;
  trouble: { at: string; kind: string; status: number | null; said: string | null } | null;
};

const time = (t: string) => new Date(t).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
const monthName = (m: string) => new Date(`${m}-15T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function PlaceSearch() {
  const [p, setP] = useState<Page | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState<{ ok: boolean; said: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_place_search');
    // A database from before file 075 has no such function: the card says so instead of hiding.
    if (error || !data) return setMissing(true);
    setMissing(false);
    setP(data as Page);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function flip(on: boolean) {
    setBusy(true);
    const r = await ask('admin_set_setting', { p_key: 'place_search', p_value: on ? 1 : 0 });
    setBusy(false);
    setProblem(r.ok ? null : r.why);
    await load();
  }

  async function tryIt() {
    if (!supabase) return;
    setBusy(true);
    setTried(null);
    const { data, error } = await supabase.rpc('admin_place_search_try');
    setBusy(false);
    setTried(error || !data ? { ok: false, said: 'Could not try it just now. Open this page again and try once more.' } : (data as { ok: boolean; said: string }));
    await load();
  }

  return (
    <section className="card">
      <h2>Address search by name</h2>
      <p className="muted">
        On the map step of Post a job, a customer can type a place by its name (a restaurant, a hospital, a market) and the app lists the
        places Google Maps knows, to tap. The words go to Google without her name, number or account, and Pechkas keeps none of them.
        When Google cannot be asked, the phone&rsquo;s own search stands in: it knows streets and sectors only.
      </p>
      {problem ? <p className="error" role="alert">{problem}</p> : null}

      {missing ? (
        <p className="lead">Not ready yet: the database needs file 075 (075_place_search.sql). Run it, then open this page again.</p>
      ) : !p ? (
        <p className="lead">Loading…</p>
      ) : (
        <>
          <div className="row">
            <p className="grow">
              <strong>
                {!p.on
                  ? 'Switched off.'
                  : !p.key
                    ? 'Not set up yet: there is no Google key.'
                    : !p.http
                      ? 'Not set up yet: the http extension is off.'
                      : p.trouble
                        ? 'Set up, but Google refused the last ask.'
                        : 'Working.'}
              </strong>{' '}
              <span className="muted">
                {!p.on
                  ? 'Only the phone’s own search is used.'
                  : !p.key
                    ? 'In Supabase open Project Settings, then Vault, and add a secret named google_places_key holding a Google key with “Places API (New)” allowed. The key the minutes use (google_routes_key) is used when there is no such secret.'
                    : !p.http
                      ? 'In Supabase open Database, then Extensions, find http and switch it on.'
                      : p.trouble
                        ? `${p.trouble.said ?? 'No reason given.'} (${time(p.trouble.at)}${p.trouble.status ? `, answer ${p.trouble.status}` : ''})`
                        : p.ok_at
                          ? `Google last answered ${time(p.ok_at)}.`
                          : 'Nobody has searched yet. Tap Try it now.'}
              </span>
            </p>
            <button className="small" disabled={busy || !p.on} onClick={tryIt}>
              Try it now
            </button>
            <button className="secondary small" disabled={busy} onClick={() => flip(!p.on)}>
              {p.on ? 'Switch off' : 'Switch on'}
            </button>
          </div>
          {tried ? (
            <p className={tried.ok ? 'lead' : 'error'} role="status">
              {tried.said}
            </p>
          ) : null}
          <table className="ledger">
            <thead>
              <tr>
                <th>{monthName(p.month)}, as Google counts the month</th>
                <th className="num">Used</th>
                <th className="num">Stops at</th>
                <th className="num">Free at Google</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Suggestions while typing</td>
                <td className="num">{p.suggests.toLocaleString('en-GB')}</td>
                <td className="num">{p.suggest_limit.toLocaleString('en-GB')}</td>
                <td className="num">10,000</td>
              </tr>
              <tr>
                <td>Going to the place she taps</td>
                <td className="num">{p.details.toLocaleString('en-GB')}</td>
                <td className="num">{p.detail_limit.toLocaleString('en-GB')}</td>
                <td className="num">10,000</td>
              </tr>
            </tbody>
          </table>
          <p className="muted">
            The app stops asking Google at these numbers, so it cannot pass the free amount; the phone&rsquo;s own search is used for the
            rest of the month. One account may cause {p.per_day} asks a day. Both limits are fixed in the database and change only when
            you decide to pay for more.
          </p>
        </>
      )}
    </section>
  );
}
