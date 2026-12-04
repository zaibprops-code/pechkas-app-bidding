import { useCallback, useEffect, useState } from 'react';
import { Head } from './Duo.tsx';
import { APP_EDITION, hourText, rupees } from '@pechkas/shared';
import { ask, supabase } from './supabase.ts';
import { PlaceSearch } from './PlaceSearch.tsx';

/**
 * The numbers the app runs on, from public.admin_settings(). Each one can be
 * changed only within the range written in the migration, and every change
 * is recorded with who made it. Money — commission, the repeat fee, the
 * credit limit, the guarantee reserve — and the 30-day guarantee are shown
 * but locked: they change only by migration, on purpose.
 */

type Setting = {
  key: string;
  value: number;
  unit: 'paisa' | 'basis_points' | 'minutes' | 'days' | 'count';
  meaning: string;
  editable: boolean;
  lo: number | null;
  hi: number | null;
  changed_at: string | null;
  changed_by: string | null;
};
type Sector = { name: string; live: boolean; pros: number; open_jobs: number };
type Change = { key: string; old: number | null; new: number; by: string | null; at: string };
type Report = { settings: Setting[]; sectors: Sector[]; changes: Change[] };

/** Plain names, in the order they appear. Anything not listed falls into "Other". */
const GROUPS: { title: string; keys: Record<string, string> }[] = [
  {
    title: 'Jobs and offers',
    keys: {
      offer_minutes: 'An offer waits for the customer to look at it for',
      offer_seconds: 'Seconds she has to choose once the offer is on her screen (15 to 600)',
      max_declines: 'Times a customer may say No thanks to the same technician on one job before it closes to him (1 closes it at the first)',
      escalate_minutes: 'A job with no offer comes to you after',
      prefer_minutes: 'A job asked for by name is his alone for',
      min_offer_paisa: 'Lowest price a customer may offer',
      min_price_bps: 'Lowest price for a job, as a share of its usual price (rounded up to PKR50)',
      max_counter_bps: 'Highest counter-offer, as a share of her price',
      max_open_jobs: 'Open jobs one customer may have',
      search_start_m: 'A new job first reaches technicians within (metres)',
      search_full_m: 'Distance that counts as all of Islamabad (metres)',
      search_full_seconds: 'Seconds for the search to grow to all of Islamabad',
      viewing_seconds: 'Seconds a technician counts as viewing a job after his phone last said so',
      max_night_posts: 'Jobs one customer may post in one night (they go out when jobs start in the morning)',
      night_hold_minutes: 'An offer made at night waits for its technician to go online, after jobs start in the morning, for (minutes)',
      place_search: 'The address search finds places by name through Google: 1 for yes, 0 for no (the card below has the switch)',
      search_keep_words: 'Keep the words that found no job in Search, with no name: 1 for yes, 0 for no (Demand has the switch)',
      nudge_night_minutes: 'A job posted at night is told "no offers yet" this long after jobs start in the morning (minutes)',
      route_every_seconds: 'While a technician is on his way, ask Google for fresh minutes at most every (seconds)',
      no_show_minutes: 'Minutes after a technician was due before he is a possible no-show',
      due_fallback_minutes: 'When Google gave no minutes, a chosen technician is due after (minutes)',
      position_fresh_minutes: 'A technician\u2019s last position counts for (minutes), then his home area',
      max_posts_per_day: 'Jobs one customer may post in a day',
    },
  },
  {
    title: 'At the door',
    keys: {
      // A flat fee since the owner's decision of 9 November 2026; the "largest" one is kept in the database for a fee by distance later.
      visit_fee_min_paisa: 'Visit fee (when she says no to a new price at the door)',
      code_tries: 'Wrong start codes before it locks',
    },
  },
  {
    title: 'Ratings',
    keys: {
      rating_min_count: 'Ratings before stars are shown',
      rating_days: 'Days after a job either side may rate it',
    },
  },
  {
    title: 'Prices',
    keys: {
      price_min_jobs: 'Finished jobs of one kind before a price range is shown (never below 10)',
      price_window_days: 'Price ranges look back',
      price_range_to_pros: 'Technicians see the range: 1 for yes, 0 for no',
    },
  },
  {
    title: 'Location checks',
    keys: {
      arrival_radius_m: 'Arrival counts as verified within (metres of her pin)',
      gps_accuracy_m: 'Worst location accuracy accepted (metres)',
      gps_max_age_s: 'Oldest location reading accepted (seconds)',
      location_keep_days: 'Exact coordinates erased after (days, 90 at most)',
    },
  },
  {
    title: 'Flags',
    keys: {
      flag_days: 'Flags look back',
      flag_min_jobs: 'Finished jobs before a share can flag him',
      flag_stopped_bps: 'Share of his jobs refused at the door',
      flag_raised_bps: 'Share of his jobs with a new price asked',
      flag_parts_bps: 'A job is parts-heavy when parts are at least',
      flag_parts_jobs: 'Parts-heavy jobs',
      flag_code_wrong: 'Wrong start codes on his jobs',
      flag_late_arrivals: 'His late arrivals (more than 30 minutes) before a review',
      flag_no_shows: 'His confirmed no-shows before a review',
      flag_problems: 'Problems or claims about somebody',
      flag_low_stars: 'Ratings of one or two stars',
      flag_same_pair: 'Jobs for one customer',
      flag_late_cancels: "A customer's late cancellations before a review",
      flag_unverified_arrivals: 'His arrivals not verified (nor approved) before a review',
      flag_late_withdrawals: 'His late "I can\'t come" (within 2 hours of his time) before a review',
      flag_not_home: 'Confirmed "nobody home" before a review of the customer',
      flag_not_home_reports: 'His own "nobody home" reports before a look',
      flag_unpaid_reports: 'His "not paid in full" reports before a look',
      flag_unpaid_jobs: 'Confirmed unpaid jobs before a review of the customer',
      flag_blocked: 'Customers who blocked him',
      flag_night_posts: 'Jobs a customer posted at night that ended with nobody chosen',
      flag_price_over_bps: 'A price counts as high when the work is above the top of its range by',
      flag_price_over_jobs: 'Jobs priced high like that',
      flag_unchecked_jobs: 'Jobs closed unchecked by the clock',
      flag_unchecked_bps: 'Share of his jobs closed unchecked',
      flag_overruled: 'Times a customer was found wrong about "not finished"',
      flag_guarantee_jobs: 'Guarantee claims in 60 days',
      flag_guarantee_review: 'Guarantee claims in 90 days before a review',
    },
  },
  {
    // D37: each starts at 0, "not set", and whatever needs it waits until it is set.
    title: 'First jobs',
    keys: {
      trial_price_cap_paisa: 'Highest price on a technician\'s first jobs',
      trial_customer_gap_m: 'Metres between the homes of customers whose jobs count for one technician',
      quiz_pass_bps: 'Pass mark for a quiz',
      quiz_retake_days: 'Days before a failed quiz may be taken again',
      risky_clean_jobs: 'Clean jobs in a trade before a checked risky job',
      risky_clean_days: 'Days, at least, that clean record must cover',
      risky_claim_free_days: 'Days with no guarantee claim found against him',
      risky_retry_days: 'Days after a checked job that did not pass before another',
      checker_fee_paisa: 'What Pechkas pays a checker',
      checker_answer_minutes: 'Time a checker has to say yes',
      checker_accountable_days: 'Days a checker answers for the man he passed',
      legacy_basic_jobs: 'Clean jobs that keep a technician approved before the rules approved',
      legacy_risky_jobs: 'Clean risky jobs that keep his risky work open',
      identity_legacy_days: 'Days after the identity service goes live before staff-seen identity stops counting',
    },
  },
  {
    title: 'Money and promises — changed only by Claude, in a migration',
    keys: {
      commission_bps: 'Commission, of the labour',
      repeat_commission_bps: 'Commission for a returning customer',
      credit_limit_paisa: 'Credit limit',
      reserve_bps: 'Guarantee reserve, of each commission',
      guarantee_days: 'Guarantee',
      guarantee_service_days: 'Guarantee on a service',
      check_hours: 'Hours a customer has to check a finished job',
      claim_answer_hours: 'Hours a technician has to answer a guarantee claim',
      claim_visit_hours: 'Hours within which his guarantee visit must start',
      appeal_days: 'Days a technician has to appeal a guarantee charge or a visit fee refund charge',
      pay_due_days: 'Days after a job before its Pechkas fee is due',
      pay_grace_days: 'Days of grace after the due date, before new offers stop',
      pay_verify_business_days: 'Business days the office has to check an "I have paid"',
      pay_extend_min_days: 'Shortest extra time the office may give',
      pay_extend_max_days: 'Longest extra time the office may give',
      pay_extend_default_days: 'Extra time offered first',
      trial_jobs: 'Good jobs that approve a trade (the owner\'s rule)',
    },
  },
];

/** The First jobs numbers by their plain names, for the First jobs page's "not set yet" card. */
export const FIRST_JOB_NAMES: Record<string, string> = GROUPS.find((g) => g.title === 'First jobs')?.keys ?? {};

/**
 * The first-job numbers the owner decided (A102 and A104, 18 November 2026), as the database
 * keeps them (paisa, basis points). They are never put in by a migration: a number is set when
 * he sets it. This list only saves him typing fourteen boxes: the First jobs page offers to save
 * the ones still empty, and he presses the button. A number he decides again changes here too.
 */
export const FIRST_JOB_DECIDED: Record<string, number> = {
  trial_price_cap_paisa: 500000,
  trial_customer_gap_m: 500,
  quiz_pass_bps: 8000,
  quiz_retake_days: 3,
  risky_clean_jobs: 5,
  risky_clean_days: 30,
  risky_claim_free_days: 60,
  risky_retry_days: 30,
  checker_fee_paisa: 100000,
  checker_answer_minutes: 60,
  checker_accountable_days: 30,
  legacy_basic_jobs: 3,
  legacy_risky_jobs: 10,
  identity_legacy_days: 30,
};

const UNIT: Record<Setting['unit'], string> = { paisa: 'PKR', basis_points: '%', minutes: 'minutes', days: 'days', count: '' };
/** What the office types: rupees, not paisa; per cent, not basis points. */
const toShown = (s: Pick<Setting, 'unit'>, v: number) => (s.unit === 'paisa' ? v / 100 : s.unit === 'basis_points' ? v / 100 : v);
const toStored = (s: Pick<Setting, 'unit'>, v: number) => Math.round(s.unit === 'paisa' || s.unit === 'basis_points' ? v * 100 : v);
export const show = (s: Pick<Setting, 'unit'>, v: number) =>
  s.unit === 'paisa' ? rupees(v) : s.unit === 'basis_points' ? `${v / 100}%` : `${v}${UNIT[s.unit] ? ` ${UNIT[s.unit]}` : ''}`;
const time = (t: string) => new Date(t).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });

export function Settings() {
  const [r, setR] = useState<Report | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_settings');
    if (error) return setProblem(`Could not load: ${error.message}`);
    setProblem(null);
    setR(data as Report);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byKey = new Map(r?.settings.map((s) => [s.key, s]) ?? []);
  // The two hours have their own card (JobHours), so they are not listed again under "Other".
  const named = new Set([...GROUPS.flatMap((g) => Object.keys(g.keys)), ...Object.keys(HOURS)]);
  const other = r?.settings.filter((s) => !named.has(s.key)) ?? [];
  const label = (key: string) => GROUPS.find((g) => key in g.keys)?.keys[key] ?? key;

  return (
    <>
      <Head icon="settings" title="Settings" />
      <p className="lead">
        Each number can be set only within a safe range, and every change is kept with your name. Money and the 30-day guarantee are
        locked here: ask Claude to change those.
      </p>
      {problem ? <p className="error" role="alert">{problem}</p> : null}
      {r === null && !problem ? <p className="lead">Loading…</p> : null}
      {r ? (
        <div className="stack">
          <AppSwitches onChanged={load} />
          <JobHours opens={byKey.get('day_opens_hour')} closes={byKey.get('day_closes_hour')} onChanged={load} />
          <PlaceSearch />
          <Sectors sectors={r.sectors} onChanged={load} />
          <Holidays />
          {GROUPS.map((g) => (
            <section key={g.title} className="card">
              <h2>{g.title}</h2>
              {Object.keys(g.keys).map((k) => {
                const s = byKey.get(k);
                return s ? <Row key={k} s={s} label={g.keys[k]} onChanged={load} /> : null;
              })}
            </section>
          ))}
          {other.length ? (
            <section className="card">
              <h2>Other</h2>
              {other.map((s) => (
                <Row key={s.key} s={s} label={s.key} onChanged={load} />
              ))}
            </section>
          ) : null}
          <section className="card">
            <h2>Recent changes</h2>
            {r.changes.length === 0 ? <p className="lead">Nothing changed from here yet.</p> : null}
            <ul className="events">
              {r.changes.map((c, i) => {
                const sector = c.key.startsWith('sector:') ? c.key.slice(7) : null;
                const s = byKey.get(c.key);
                if (c.key === 'app:paused' || c.key === 'app:min_edition') {
                  return (
                    <li key={i}>
                      {time(c.at)} · {c.by ?? 'unknown'}:{' '}
                      {c.key === 'app:paused'
                        ? c.new ? 'paused the app' : 'let the app carry on'
                        : c.new ? `asked copies older than edition ${c.new} to update` : 'stopped asking anybody to update'}
                    </li>
                  );
                }
                if (c.key in HOURS) {
                  return (
                    <li key={i}>
                      {time(c.at)} · {c.by ?? 'unknown'}: {HOURS[c.key]} {c.old !== null ? hourText(c.old) : '—'} → {hourText(c.new)}
                    </li>
                  );
                }
                return (
                  <li key={i}>
                    {time(c.at)} · {c.by ?? 'unknown'}:{' '}
                    {sector
                      ? `${sector} ${c.new ? 'opened' : 'closed'} for new jobs`
                      : `${label(c.key)} ${c.old !== null && s ? show(s, c.old) : '—'} → ${s ? show(s, c.new) : c.new}`}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      ) : null}
    </>
  );
}

/** The two hours jobs run between, by their plain names. */
const HOURS: Record<string, string> = { day_opens_hour: 'Jobs start at', day_closes_hour: 'Jobs end at' };

/**
 * The hours jobs run (A168, the owner: "a setting so I can change the time I
 * want"). Two lists of times to choose from, never a number to type: the
 * database keeps an hour as 7 or 22, and nobody should have to know that.
 * Each list offers only what the database allows (its range), and a change is
 * confirmed first, in words that say what will happen on every phone.
 */
function JobHours({ opens, closes, onChanged }: { opens?: Setting; closes?: Setting; onChanged: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!opens || !closes) return null;
  const ready = opens.editable && closes.editable;
  /** Midnight to midnight: jobs run all day and all night (A169, for testing). */
  const allHours = opens.value === 0 && closes.value === 24;
  /** Any hours may be chosen only once 077 has run. */
  const anyHours = ready && (closes.hi ?? 0) >= 24;
  /** In a list, midnight says which it is: "12am" alone could be either end of the day. */
  const inList = (h: number) => (h === 0 || h === 24 ? '12am (midnight)' : hourText(h));

  async function change(s: Setting, hour: number) {
    if (hour === s.value) return;
    const start = s.key === 'day_opens_hour';
    const all = start ? hour === 0 && closes!.value === 24 : hour === 24 && opens!.value === 0;
    const question = all
      ? 'Run jobs all day and all night? A job will go out at once, whenever it is posted. Jobs already waiting for the morning keep the time they were given.'
      : start
        ? `Start jobs at ${hourText(hour)} instead of ${hourText(s.value)}? A job posted in the night will go out at ${hourText(hour)}. Jobs already waiting for the morning keep the time they were given.`
        : `End jobs at ${hourText(hour)} instead of ${hourText(s.value)}? A job nobody took will close at ${hourText(hour)}, and a job posted after ${hourText(hour - 1)} will wait for the next morning.`;
    if (!window.confirm(question)) return;
    setBusy(true);
    setMsg(null);
    const r = await ask('admin_set_setting', { p_key: s.key, p_value: hour });
    setBusy(false);
    if (!r.ok) return setMsg(r.why ?? 'The database refused.');
    onChanged();
  }

  const pick = (s: Setting) => {
    const lo = s.lo ?? s.value;
    const hi = s.hi ?? s.value;
    const choices = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    return (
      <div className="setting" key={s.key}>
        <div className="setting-text">
          <strong>{HOURS[s.key]}</strong>
          <span className="muted">
            {allHours
              ? 'Midnight to midnight: a job goes out at once, whenever it is posted.'
              : s.key === 'day_opens_hour'
                ? 'A job posted in the night goes out at this time, and technicians are told then.'
                : `A job nobody took closes at this time. A job posted after ${hourText(s.value - 1)}, one hour before it, waits for the next morning.`}
          </span>
          {s.changed_at ? <span className="muted">Last changed {time(s.changed_at)}{s.changed_by ? ` by ${s.changed_by}` : ''}.</span> : null}
        </div>
        <div className="setting-edit">
          {ready ? (
            <>
              <label>
                <span className="sr">{HOURS[s.key]}</span>
                <select value={s.value} disabled={busy} onChange={(e) => change(s, Number(e.target.value))}>
                  {choices.map((h) => (
                    <option key={h} value={h}>{inList(h)}</option>
                  ))}
                </select>
              </label>
              <span className="muted small">{hourText(lo)} to {hourText(hi)}</span>
            </>
          ) : (
            <>
              <strong>{hourText(s.value)}</strong>
              <span className="muted small">Locked</span>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="card">
      <h2>Job hours</h2>
      <p className="muted small">
        {allHours ? 'Jobs run all day and all night now.' : `Jobs run from ${hourText(opens.value)} to ${hourText(closes.value)} now, on Pakistan's clock.`}{' '}
        Choose another time and every phone follows within a few minutes; nobody needs a new copy of the app.
      </p>
      {ready ? null : (
        <p className="muted small">To change these here, run the database change 076_job_hours.sql.</p>
      )}
      {ready && !anyHours ? (
        <p className="muted small">To choose any hours while testing, also all day and all night, run the database change 077_any_job_hours.sql.</p>
      ) : null}
      {anyHours ? (
        <p className="muted small">
          While you are testing, any hours can be chosen. For all day and all night, choose 12am (midnight) in both lists. To see the night
          screens by day: in the afternoon, end jobs at an hour that has passed; in the morning, start them at an hour still to come. Before
          the app goes to the public, tell Claude to put the safe limits back.
        </p>
      ) : null}
      {pick(opens)}
      {pick(closes)}
      <p className="muted small">
        The terms on pechkas.net say 7am to 10pm. If you choose other hours, tell Claude, so that page is changed to match.
      </p>
      {msg ? <p className="error" role="alert">{msg}</p> : null}
    </section>
  );
}

function Row({ s, label, onChanged }: { s: Setting; label: string; onChanged: () => void }) {
  const [typed, setTyped] = useState(String(toShown(s, s.value)));
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setTyped(String(toShown(s, s.value))), [s.value, s.unit]);

  async function save() {
    const v = Number(typed);
    if (!Number.isFinite(v)) return setMsg('Write a number.');
    setBusy(true);
    setMsg(null);
    const r = await ask('admin_set_setting', { p_key: s.key, p_value: toStored(s, v) });
    setBusy(false);
    if (!r.ok) {
      // The database speaks in paisa and basis points; say the range as typed.
      return setMsg(r.field === 'value' && s.lo !== null && s.hi !== null && /^Choose a value/.test(r.why) ? `Choose from ${show(s, s.lo)} to ${show(s, s.hi)}.` : r.why);
    }
    onChanged();
  }

  const changed = typed !== String(toShown(s, s.value));
  return (
    <div className="setting">
      <div className="setting-text">
        <strong>{label}</strong>
        <span className="muted">{s.meaning}</span>
        {s.changed_at ? <span className="muted">Last changed {time(s.changed_at)}{s.changed_by ? ` by ${s.changed_by}` : ''}.</span> : null}
      </div>
      {s.editable ? (
        <div className="setting-edit">
          <label>
            <span className="sr">{label}</span>
            <span className="unit-field">
              {s.unit === 'paisa' ? <span>PKR</span> : null}
              <input inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} aria-describedby={`${s.key}-range`} />
              {s.unit !== 'paisa' && UNIT[s.unit] ? <span>{UNIT[s.unit]}</span> : null}
            </span>
          </label>
          <span id={`${s.key}-range`} className="muted small">
            {s.lo !== null && s.hi !== null ? `${show(s, s.lo)} to ${show(s, s.hi)}` : ''}
          </span>
          <button className="small" disabled={busy || !changed} onClick={save}>Save</button>
          {msg ? <p className="error" role="alert">{msg}</p> : null}
        </div>
      ) : (
        <div className="setting-edit">
          <strong>{show(s, s.value)}</strong>
          <span className="muted small">Locked</span>
        </div>
      )}
    </div>
  );
}

function Sectors({ sectors, onChanged }: { sectors: Sector[]; onChanged: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const live = sectors.filter((s) => s.live);
  const rest = sectors.filter((s) => !s.live);

  async function flip(s: Sector) {
    const question = s.live
      ? `Close ${s.name}? Nobody will be able to post a new job there.`
      : `Open ${s.name} for new jobs? ${s.pros} approved ${s.pros === 1 ? 'technician works' : 'technicians work'} there.`;
    if (!window.confirm(question)) return;
    setBusy(s.name);
    setMsg(null);
    const r = await ask('admin_set_sector', { p_name: s.name, p_live: !s.live });
    setBusy(null);
    if (!r.ok) return setMsg(r.why);
    onChanged();
  }

  return (
    <section className="card">
      <h2>Sectors taking jobs</h2>
      <p className="muted">
        A sector can open only once an approved technician works there. Closing one stops new jobs; jobs already posted there carry on.
        The website and the store pages name the live sectors too — when you open or close one, tell Claude so they say the same.
      </p>
      <div className="chips">
        {live.map((s) => (
          <button key={s.name} className="chip on" aria-pressed="true" disabled={busy !== null} onClick={() => flip(s)}>
            {s.name} · {s.pros} {s.pros === 1 ? 'technician' : 'technicians'}
            {s.open_jobs ? ` · ${s.open_jobs} jobs on` : ''} · Close
          </button>
        ))}
      </div>
      <details>
        <summary>Open another sector</summary>
        <div className="chips">
          {rest.map((s) => (
            <button key={s.name} className="chip" aria-pressed="false" disabled={busy !== null} onClick={() => flip(s)}>
              {s.name} · {s.pros} {s.pros === 1 ? 'technician' : 'technicians'}
            </button>
          ))}
        </div>
      </details>
      {msg ? <p className="error" role="alert">{msg}</p> : null}
    </section>
  );
}

type Control = { min_edition: number; paused: boolean; pause_note: string; changed_at: string; changed_by: string | null };

/**
 * The two switches every phone obeys (public.app_control): pause the app
 * while something is worked on, and ask old copies to update. Both are
 * read by every copy of the app when it opens and when it comes back to
 * the front; while one is on, phones ask again every half minute.
 */
type Holiday = { day: string; name: string; by: string | null };
type HolidayLog = { day: string; name: string | null; action: 'added' | 'removed'; by: string | null; at: string };

/**
 * Official public holidays (the owner's decision D36), typed from the
 * government's notice — never guessed, because Eid follows the moon and is
 * announced late. They only decide when a payment the office has not checked
 * "needs attention": a technician's offers never stop because of this list.
 */
function Holidays() {
  const [d, setD] = useState<{ days: Holiday[]; log: HolidayLog[] } | null>(null);
  const [day, setDay] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_holidays');
    if (error) return setMsg(/admin_holidays|schema cache|does not exist/i.test(error.message)
      ? 'Public holidays need the database change 031_pay_by_date.sql.' : `Could not load: ${error.message}`);
    setD(data as { days: Holiday[]; log: HolidayLog[] });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function set(onDay: string, on: boolean, holidayName: string | null) {
    setBusy(true);
    setMsg(null);
    const r = await ask('admin_set_holiday', { p_day: onDay, p_name: holidayName, p_on: on });
    setBusy(false);
    if (!r.ok) return setMsg(r.why ?? 'The database refused.');
    if (on) {
      setDay('');
      setName('');
    }
    load();
  }

  return (
    <section className="card">
      <h2>Public holidays</h2>
      <p className="muted small">
        Type each one from the government's official notice. They are left out when counting the 3 business days you have to check an "I have
        paid". A missing or wrong day never stops a technician's offers: it only changes when you are reminded.
      </p>
      {d?.days.length ? (
        <ul>
          {d.days.map((h) => (
            <li key={h.day}>
              {new Date(`${h.day}T12:00:00+05:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' })} ·{' '}
              {h.name}{' '}
              <button className="secondary small" disabled={busy} onClick={() => set(h.day, false, null)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">None entered.</p>
      )}
      <div className="row">
        <label>
          Day
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label className="grow">
          Name, as in the notice
          <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="buttons">
          <button disabled={busy || !day} onClick={() => set(day, true, name)}>
            Add holiday
          </button>
        </div>
      </div>
      {msg ? <p className="error" role="alert">{msg}</p> : null}
      {d?.log.length ? (
        <details>
          <summary>Changes ({d.log.length})</summary>
          <ul>
            {d.log.map((l, i) => (
              <li key={i}>
                {l.day}: {l.action === 'added' ? `added “${l.name ?? ''}”` : 'removed'} by {l.by ?? 'the office'}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

function AppSwitches({ onChanged }: { onChanged: () => void }) {
  const [c, setC] = useState<Control | null>(null);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_app_control');
    if (error) {
      setC(null);
      return setMsg(/function|does not exist|schema cache/i.test(error.message)
        ? 'These switches need the database change 017_update_and_pause.sql. Run it in Supabase first.'
        : `Could not load: ${error.message}`);
    }
    setMsg(null);
    setC(data as Control);
    setNote((data as Control | null)?.pause_note ?? '');
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: string, args: Record<string, unknown>) {
    setBusy(true);
    setMsg(null);
    const r = await ask(fn, args);
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    await load();
    onChanged();
  }

  const pause = () => {
    if (!window.confirm('Pause the app for everybody? Every phone will show "Pechkas is paused" with your note, including anybody in the middle of a job. The emergency numbers stay on their screen. Office logins still see the app.')) return;
    run('admin_set_pause', { p_paused: true, p_note: note });
  };
  const carryOn = () => run('admin_set_pause', { p_paused: false, p_note: note });
  const askUpdate = () => {
    if (!window.confirm(`Only do this once edition ${APP_EDITION} is live on Google Play and the App Store. Every phone with an older copy will be stopped until it updates. Carry on?`)) return;
    run('admin_set_min_edition', { p_edition: APP_EDITION });
  };
  const stopAsking = () => run('admin_set_min_edition', { p_edition: 0 });

  return (
    <section className="card">
      <h2>App switches</h2>
      {msg ? <p className="error" role="alert">{msg}</p> : null}
      {c ? (
        <>
          <div className="setting">
            <div className="setting-text">
              <strong>Pause the app</strong>
              <span className="muted">
                For when something is being worked on, such as running a database change. Every phone shows one screen saying Pechkas is
                paused, with your note, and opens again by itself within half a minute of you pressing Carry on. It does not switch the
                database off. Office logins still see the app.
              </span>
              <span className="muted">
                {c.paused ? 'Paused now' : 'Running'}
                {c.changed_by ? ` · last changed ${time(c.changed_at)} by ${c.changed_by}` : ''}
              </span>
            </div>
            <div className="setting-edit">
              <label>
                <span className="muted small">Note everybody will read (optional, no phone numbers)</span>
                <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Back by 3 pm." />
              </label>
              {c.paused ? (
                <>
                  <button className="small" disabled={busy || note === c.pause_note} onClick={() => run('admin_set_pause', { p_paused: true, p_note: note })}>
                    Change the note
                  </button>
                  <button className="small" disabled={busy} onClick={carryOn}>Carry on</button>
                </>
              ) : (
                <button className="small" disabled={busy} onClick={pause}>Pause the app</button>
              )}
            </div>
          </div>
          <div className="setting">
            <div className="setting-text">
              <strong>Ask old copies to update</strong>
              <span className="muted">
                This admin panel is edition {APP_EDITION}. Phones show their edition under Settings, This copy of the app. Asking makes
                every older copy stop and show "Please update Pechkas" with a button to the store. Do it only after this edition is live
                in the stores, or nobody will be able to get the update. Stop asking puts it right at once.
              </span>
              <span className="muted">
                {c.min_edition ? `Asking every copy older than edition ${c.min_edition} to update.` : 'Not asking anybody to update.'}
              </span>
            </div>
            <div className="setting-edit">
              {APP_EDITION <= 1 ? (
                <span className="muted small">Nothing to ask yet: edition 1 is the first copy that can be asked.</span>
              ) : null}
              {APP_EDITION > 1 && c.min_edition < APP_EDITION ? (
                <button className="small" disabled={busy} onClick={askUpdate}>Ask copies older than {APP_EDITION} to update</button>
              ) : null}
              {c.min_edition > 0 ? <button className="small" disabled={busy} onClick={stopAsking}>Stop asking</button> : null}
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
