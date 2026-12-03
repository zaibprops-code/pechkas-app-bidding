import { useCallback, useEffect, useState } from 'react';
import { Head } from './Duo.tsx';
import { SearchWords } from './SearchWords.tsx';
import { supabase } from './supabase.ts';

/**
 * Where Pechkas is short of people, and where it is wanted but not yet
 * working. Read from public.admin_demand(); every number is a count of real
 * jobs and real requests, and nothing here changes anything.
 */

type Served = {
  sector: string;
  trade: string;
  trade_name: string;
  posted: number;
  nobody_offered: number;
  by_hand: number;
  done: number;
  cancelled: number;
  pros: number;
};
type Asked = { sector: string; people: number; last_at: string; trades: Record<string, number> | null; pros: number };
type ClosedAsk = { trade: string; trade_name: string; job_type: string; sector: string; people: number; waiting: number; last_at: string; open_now: boolean };
type Report = {
  days: number;
  served: Served[];
  uncovered: { sector: string; trade: string; trade_name: string }[];
  asked: Asked[];
  /** D37: risky kinds of job nobody can do yet, where customers tapped "Tell me when it is". */
  closed_asks?: ClosedAsk[];
};

/** A149: what happens to jobs posted at night, from the nameless record (public.admin_night()). */
type Night = {
  days: number;
  posted: number;
  offered_by_9: number;
  chosen: number;
  done: number;
  cancelled_before_out: number;
  cancelled: number;
  closed: number;
  night_offers: number;
  night_offers_live: number;
  by_hour: { hour: number; posted: number }[];
  by_trade: { trade: string; trade_name: string; posted: number; done: number; cancelled_before_out: number }[];
  by_sector: { sector: string; posted: number }[];
};
const hourText = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;

const WINDOWS = [7, 30, 90] as const;
const day = (t: string) => new Date(t).toLocaleDateString('en-GB', { dateStyle: 'medium' });

export function Demand() {
  const [days, setDays] = useState<(typeof WINDOWS)[number]>(30);
  const [r, setR] = useState<Report | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [night, setNight] = useState<Night | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_demand', { p_days: days });
    if (error) return setProblem(`Could not load: ${error.message}`);
    setProblem(null);
    setR(data as Report);
    // An older database has no night report yet: the page simply leaves that part out.
    const n = await supabase.rpc('admin_night', { p_days: days });
    setNight(n.error ? null : (n.data as Night));
  }, [days]);

  useEffect(() => {
    setR(null);
    load();
  }, [load]);

  // Grouped by sector, so a short list reads at a glance.
  const uncovered = r
    ? Object.entries(
        r.uncovered.reduce<Record<string, string[]>>((acc, u) => {
          (acc[u.sector] ??= []).push(u.trade_name);
          return acc;
        }, {}),
      )
    : [];

  return (
    <>
      <Head icon="pin" title="Demand" />
      <nav className="tabs" aria-label="How far back">
        {WINDOWS.map((d) => (
          <button key={d} className={days === d ? 'tab on' : 'tab'} aria-pressed={days === d} onClick={() => setDays(d)}>
            Last {d} days
          </button>
        ))}
        <button className="tab" onClick={load}>Refresh</button>
      </nav>
      {problem ? <p className="error" role="alert">{problem}</p> : null}
      {r === null && !problem ? <p className="lead">Loading…</p> : null}

      {r ? (
        <div className="stack">
          <SearchWords />
          <section className="card">
            <h2>Jobs, by sector and trade</h2>
            <p className="muted">
              “No offer” means nobody offered at all, and either it waited long enough to come to you as “No offers”, or the office had
              to place it by hand. A job cancelled a minute after posting is not counted there.
            </p>
            {r.served.length === 0 ? (
              <p className="lead">No jobs posted in the last {r.days} days.</p>
            ) : (
              <div className="scroll">
                <table className="ledger">
                  <thead>
                    <tr>
                      <th>Sector</th>
                      <th>Trade</th>
                      <th className="num">Posted</th>
                      <th className="num">No offer</th>
                      <th className="num">Placed by hand</th>
                      <th className="num">Done</th>
                      <th className="num">Cancelled</th>
                      <th className="num">Technicians</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.served.map((x) => (
                      <tr key={`${x.sector}-${x.trade}`} className={x.nobody_offered > 0 ? 'short' : undefined}>
                        <td>{x.sector}</td>
                        <td>{x.trade_name}</td>
                        <td className="num">{x.posted}</td>
                        <td className="num">{x.nobody_offered}</td>
                        <td className="num">{x.by_hand}</td>
                        <td className="num">{x.done}</td>
                        <td className="num">{x.cancelled}</td>
                        <td className="num">{x.pros === 0 ? <strong>none</strong> : x.pros}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {night ? (
            <section className="card">
              <h2>Jobs posted at night</h2>
              <p className="muted">
                Posted in the night; each goes out when jobs start in the morning (Settings, Job hours). “Cancelled before it went out” means she could not wait: if it grows, it is the
                proof that night jobs are needed. Counts only, from a record that names nobody.
              </p>
              {night.posted === 0 ? (
                <p className="lead">No jobs posted at night in the last {night.days} days.</p>
              ) : (
                <>
                  <ul className="extras">
                    <li><strong>{night.posted}</strong> posted · <strong>{night.offered_by_9}</strong> had an offer by 9am · <strong>{night.chosen}</strong> had a technician chosen · <strong>{night.done}</strong> done</li>
                    <li><strong>{night.cancelled_before_out}</strong> cancelled before it went out · <strong>{night.cancelled}</strong> cancelled later · <strong>{night.closed}</strong> closed with nobody</li>
                    <li><strong>{night.night_offers}</strong> offers made at night by technicians · <strong>{night.night_offers_live}</strong> of them went live in the morning</li>
                    <li>By hour: {night.by_hour.map((h) => `${hourText(h.hour)} ${h.posted}`).join(' · ')}</li>
                    <li>By sector: {night.by_sector.map((x) => `${x.sector} ${x.posted}`).join(' · ')}</li>
                  </ul>
                  <div className="scroll">
                    <table className="ledger">
                      <thead>
                        <tr>
                          <th>Trade</th>
                          <th className="num">Posted</th>
                          <th className="num">Done</th>
                          <th className="num">Cancelled before it went out</th>
                        </tr>
                      </thead>
                      <tbody>
                        {night.by_trade.map((x) => (
                          <tr key={x.trade} className={x.cancelled_before_out > 0 ? 'short' : undefined}>
                            <td>{x.trade_name}</td>
                            <td className="num">{x.posted}</td>
                            <td className="num">{x.done}</td>
                            <td className="num">{x.cancelled_before_out}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          ) : null}

          <section className="card">
            <h2>Nobody to send</h2>
            <p className="muted">Trades in the sectors Pechkas works in with no approved technician at all. A customer can post these and nobody will see them.</p>
            {uncovered.length === 0 ? (
              <p className="lead">Every trade has somebody in every live sector.</p>
            ) : (
              <ul className="extras">
                {uncovered.map(([sector, names]) => (
                  <li key={sector}>
                    <strong>{sector}:</strong> {names.join(', ')}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>Kinds of job not available yet</h2>
            <p className="muted">
              Risky work nobody can do yet in that sector, where customers tapped “Tell me when it is”. All time. They are told when it opens.
              The trade at the top is where an assessor would open the most work.
            </p>
            {!r.closed_asks?.length ? (
              <p className="lead">Nobody has asked yet.</p>
            ) : (
              <div className="scroll">
                <table className="ledger">
                  <thead>
                    <tr>
                      <th>Trade</th>
                      <th>Kind of job</th>
                      <th>Sector</th>
                      <th className="num">People</th>
                      <th className="num">Still waiting</th>
                      <th>Last asked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.closed_asks.map((x) => (
                      <tr key={`${x.trade}:${x.job_type}:${x.sector}`}>
                        <td>{x.trade_name}</td>
                        <td>{x.job_type}{x.open_now ? ' (open now)' : ''}</td>
                        <td>{x.sector}</td>
                        <td className="num">{x.people}</td>
                        <td className="num">{x.waiting}</td>
                        <td>{day(x.last_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2>Asked for, not served yet</h2>
            <p className="muted">
              Customers who tapped “My sector is not listed” and chose their sector. One person counts once per sector however many times
              they ask.
            </p>
            {r.asked.length === 0 ? (
              <p className="lead">Nobody has asked in the last {r.days} days.</p>
            ) : (
              <div className="scroll">
                <table className="ledger">
                  <thead>
                    <tr>
                      <th>Sector</th>
                      <th className="num">People</th>
                      <th>For</th>
                      <th className="num">Technicians who work there</th>
                      <th>Last asked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.asked.map((x) => (
                      <tr key={x.sector}>
                        <td>{x.sector}</td>
                        <td className="num">{x.people}</td>
                        <td>
                          {Object.entries(x.trades ?? {})
                            .sort((a, b) => b[1] - a[1])
                            .map(([name, n]) => `${name} ${n}`)
                            .join(' · ')}
                        </td>
                        <td className="num">{x.pros}</td>
                        <td>{day(x.last_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
