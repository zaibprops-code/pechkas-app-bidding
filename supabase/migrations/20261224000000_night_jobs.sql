-- Jobs posted at night (A149, A150, the owner, 29–30 November 2026).
--
-- Jobs run 7am to 10pm (locked). A job posted from 9pm (`last_post_hour()`) to 7am
-- (`day_opens_hour`) is for the morning, and now it GOES OUT at 7am: its announcement
-- (`jobs.announced_at`) is moved to 7am by `out_at()`, the one rule, and `held_until` says
-- which 7am. Until then:
--   - nobody is buzzed about it: `tell()` sends no new_job, job_again or asked_again for a
--     job that has not gone out;
--   - technicians who open the app may see it (the whole city: `reach_at()` is full before
--     the job goes out) and may make an offer FOR THE MORNING (A150): the `offers_held`
--     trigger turns it into status `held`, which every reader of live offers already
--     ignores (they read `pending`), so she sees nothing and nothing is chosen.
-- At 7am (`night_clock()`, every minute):
--   - she is told once, "Your job has gone out" (`job_out`);
--   - the search grows from near to all of Islamabad as by day; when it has reached
--     everybody, each technician who may see any of the morning's jobs gets ONE
--     notification, "3 jobs are waiting near you" (`night_jobs`), instead of one per job;
--   - a held offer goes live only while he is online with a position from the last 10
--     minutes (he is awake, and Google's minutes are asked from where he really is), and only
--     if every rule of a new offer still lets him (`held_may_go_live()`); still held an hour
--     after 7am (`night_hold_minutes`), it is dropped quietly, with no mark against him.
-- The guards (the owner's yes): at most `max_night_posts` (2) jobs a night per account
-- (`night_cap_why()`, trigger `job_night_cap`), the no-offer nudge an hour after 7am
-- (`nudge_night_minutes`), and the flag `night_posts` (night jobs that never had anybody
-- chosen). `night_jobs` is a nameless record of every night job (A149: what was posted,
-- when, where, what became of it), read by the office through `admin_night()`; like
-- `price_record`, it outlives an account.
--
-- `night_hold` (1, locked) switches all of it on. The tests run on the real clock, so the
-- harness switches it off after the migrations and nighttime.test.mjs switches it on.
--
-- Safe to run twice.

BEGIN;

INSERT INTO public.settings (key, value, unit, meaning) VALUES
  ('night_hold', 1, 'count', '1: a job posted from 9pm to 7am goes out at 7am. Locked; the tests switch it off.'),
  ('night_hold_minutes', 60, 'minutes', 'How long after 7am an offer made at night waits for its technician to go online before it is dropped.'),
  ('nudge_night_minutes', 60, 'minutes', 'How long after 7am a job posted at night waits with no offer before the customer is told she can raise her price.'),
  ('max_night_posts', 2, 'count', 'Most jobs one account may post between 9pm and 7am.'),
  ('flag_night_posts', 3, 'count', 'Flag a customer whose jobs posted at night never had a technician chosen, this many times in the flag period.')
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.setting_limits (key, lo, hi) VALUES
  ('night_hold_minutes', 30, 180),
  ('nudge_night_minutes', 20, 180),
  ('max_night_posts', 1, 5),
  ('flag_night_posts', 2, 20)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;
DELETE FROM public.setting_limits WHERE key = 'night_hold';

ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS held_until timestamptz;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS night_post boolean NOT NULL DEFAULT false;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS out_told_at timestamptz;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS night_told_at timestamptz;
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS held_at timestamptz;

ALTER TABLE public.offers DROP CONSTRAINT IF EXISTS offers_status_check;
ALTER TABLE public.offers ADD CONSTRAINT offers_status_check
  CHECK (status IN ('pending', 'withdrawn', 'accepted', 'rejected', 'declined', 'held'));

-- --- The one rule: when a job posted at a moment goes out ------------------------------------------

/** When a job announced at `p_at` goes out: 7am that morning if `p_at` is from 9pm to 7am, else `p_at`. */
CREATE OR REPLACE FUNCTION public.out_at(p_at timestamptz)
RETURNS timestamptz
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_at IS NULL OR public.setting('night_hold') <> 1 THEN p_at
    WHEN extract(hour FROM p_at AT TIME ZONE 'Asia/Karachi') >= public.last_post_hour()
      THEN public.day_open_at((p_at AT TIME ZONE 'Asia/Karachi')::date + 1)
    WHEN extract(hour FROM p_at AT TIME ZONE 'Asia/Karachi') < public.setting('day_opens_hour')
      THEN public.day_open_at((p_at AT TIME ZONE 'Asia/Karachi')::date)
    ELSE p_at
  END;
$$;

/** When the night `p_at` is in began (9pm), or NULL by day. */
CREATE OR REPLACE FUNCTION public.night_began(p_at timestamptz)
RETURNS timestamptz
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN public.out_at(p_at) <= p_at THEN NULL
    WHEN extract(hour FROM p_at AT TIME ZONE 'Asia/Karachi') >= public.last_post_hour()
      THEN ((p_at AT TIME ZONE 'Asia/Karachi')::date + make_time(public.last_post_hour(), 0, 0)) AT TIME ZONE 'Asia/Karachi'
    ELSE (((p_at AT TIME ZONE 'Asia/Karachi')::date - 1) + make_time(public.last_post_hour(), 0, 0)) AT TIME ZONE 'Asia/Karachi'
  END;
$$;

/** For Post a job: when a job posted now would go out, or NULL when it goes out at once. */
CREATE OR REPLACE FUNCTION public.goes_out_at()
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN public.out_at(now()) > now() THEN public.out_at(now()) END;
$$;

/** Every announcement passes here: one made at night is moved to 7am. */
CREATE OR REPLACE FUNCTION public.job_out_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_out timestamptz;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.announced_at IS NOT DISTINCT FROM OLD.announced_at THEN
    RETURN NEW;
  END IF;
  NEW.announced_at := coalesce(NEW.announced_at, now());
  v_out := public.out_at(NEW.announced_at);
  IF v_out > NEW.announced_at THEN
    NEW.announced_at := v_out;
    NEW.held_until := v_out;
  ELSE
    NEW.held_until := NULL;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.night_post := NEW.held_until IS NOT NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS jobs_out_at ON public.jobs;
CREATE TRIGGER jobs_out_at BEFORE INSERT OR UPDATE OF announced_at ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.job_out_at();

/** The guard: at most `max_night_posts` jobs a night per account. NULL when she may post. */
CREATE OR REPLACE FUNCTION public.night_cap_why(p_customer uuid, p_at timestamptz)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN public.night_began(p_at) IS NULL THEN NULL
    WHEN (SELECT count(*) FROM public.jobs j
          WHERE j.customer_id = p_customer AND j.night_post AND NOT coalesce(j.paid_by_pechkas, false)
            AND j.created_at >= public.night_began(p_at)) < public.setting('max_night_posts') THEN NULL
    ELSE 'At night you can post ' || CASE WHEN public.setting('max_night_posts') = 1 THEN 'one job'
                                         ELSE public.setting('max_night_posts')::integer || ' jobs' END
         || '. They go out at 7am, and you can post more from then.'
  END;
$$;

CREATE OR REPLACE FUNCTION public.job_night_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_why text;
BEGIN
  IF coalesce(NEW.paid_by_pechkas, false) THEN
    RETURN NEW;
  END IF;
  v_why := public.night_cap_why(NEW.customer_id, now());
  IF v_why IS NOT NULL THEN
    RAISE EXCEPTION '%', v_why USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS job_night_cap ON public.jobs;
CREATE TRIGGER job_night_cap BEFORE INSERT ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.job_night_cap();

-- --- Offers made at night ---------------------------------------------------------------------------

/** A new or renewed offer on a job that has not gone out is held for the morning (A150). */
CREATE OR REPLACE FUNCTION public.offer_held()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_out timestamptz;
BEGIN
  IF NEW.status <> 'pending' THEN
    RETURN NEW;
  END IF;
  SELECT announced_at INTO v_out FROM public.jobs WHERE id = NEW.job_id;
  IF v_out > now() THEN
    NEW.status := 'held';
    NEW.held_at := now();
    NEW.expires_at := v_out + make_interval(mins => public.setting('night_hold_minutes')::integer);
  END IF;
  RETURN NEW;
END;
$$;
-- Named to run before offers_where (triggers of one kind run in name order), which then
-- asks Google nothing for a held offer: it asks only for a pending one.
DROP TRIGGER IF EXISTS offers_held ON public.offers;
CREATE TRIGGER offers_held BEFORE INSERT OR UPDATE OF price_paisa, expires_at, status ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.offer_held();

/** Whether his held offer may go live now: every rule make_offer() keeps, again, and he is awake. */
CREATE OR REPLACE FUNCTION public.held_may_go_live(p_offer uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.offers o
    JOIN public.jobs j ON j.id = o.job_id
    JOIN public.pros r ON r.id = o.pro_id
    WHERE o.id = p_offer
      AND o.status = 'held' AND o.expires_at > now()
      AND j.status = 'open' AND j.announced_at <= now()
      AND r.status = 'approved' AND r.online
      AND EXISTS (SELECT 1 FROM public.pro_positions pp WHERE pp.pro_id = r.id AND pp.at > now() - interval '10 minutes')
      AND public.pro_may_see_as(j.id, r.id)
      AND public.pro_owed(r.id) <= public.setting('credit_limit_paisa')
      AND NOT public.pay_blocked(r.id)
      AND public.claim_blocks(r.id) IS NULL
      AND NOT public.pay_paused(r.id)
      AND public.pro_pause_until(r.id) IS NULL
      AND public.trial_cap_why(r.id, j.trade, o.price_paisa - coalesce(o.parts_paisa, 0)) IS NULL
      AND o.price_paisa <= CASE WHEN j.paid_by_pechkas
                                THEN least(j.offered_paisa * public.setting('max_counter_bps') / 10000, j.pay_cap_paisa)
                                ELSE j.offered_paisa * public.setting('max_counter_bps') / 10000 END
  );
$$;

-- --- The nameless record of night jobs (A149) -------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.night_jobs (
  id               bigserial PRIMARY KEY,
  job_id           uuid UNIQUE,            -- no foreign key: cleared when the job is deleted
  posted_at        timestamptz NOT NULL,
  posted_hour      smallint NOT NULL,      -- Pakistan's clock
  out_at           timestamptz NOT NULL,
  trade            text NOT NULL,
  job_type_id      integer,
  sector           text,
  night_offers     integer NOT NULL DEFAULT 0,  -- offers made for the morning
  night_offers_live integer NOT NULL DEFAULT 0, -- of those, how many went live
  first_offer_at   timestamptz,            -- the first live offer
  chosen_at        timestamptz,
  ended            text CHECK (ended IN ('done', 'stopped', 'cancelled_before_out', 'cancelled', 'closed')),
  ended_at         timestamptz
);
ALTER TABLE public.night_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.night_jobs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.night_jobs_id_seq FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.night_record_job()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      IF NEW.night_post THEN
        INSERT INTO public.night_jobs (job_id, posted_at, posted_hour, out_at, trade, job_type_id, sector)
        VALUES (NEW.id, NEW.created_at, extract(hour FROM NEW.created_at AT TIME ZONE 'Asia/Karachi')::smallint,
                NEW.announced_at, NEW.trade, NEW.job_type_id, NEW.sector)
        ON CONFLICT (job_id) DO NOTHING;
      END IF;
    ELSIF NEW.night_post AND NEW.status IS DISTINCT FROM OLD.status THEN
      UPDATE public.night_jobs n SET
        chosen_at = CASE WHEN NEW.status = 'assigned' THEN coalesce(n.chosen_at, now()) ELSE n.chosen_at END,
        ended = CASE
          WHEN NEW.status = 'done' THEN 'done'
          WHEN NEW.status = 'stopped' THEN 'stopped'
          WHEN NEW.status = 'cancelled' AND NEW.cancelled_by = 'nobody' THEN 'closed'
          WHEN NEW.status = 'cancelled' AND now() < n.out_at THEN 'cancelled_before_out'
          WHEN NEW.status = 'cancelled' THEN 'cancelled'
          ELSE n.ended END,
        ended_at = CASE WHEN NEW.status IN ('done', 'stopped', 'cancelled') THEN now() ELSE n.ended_at END
      WHERE n.job_id = NEW.id;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'night_record_job: %', SQLERRM;
  END;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS jobs_night_record ON public.jobs;
CREATE TRIGGER jobs_night_record AFTER INSERT OR UPDATE OF status ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.night_record_job();

CREATE OR REPLACE FUNCTION public.night_forget_job()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.night_jobs SET job_id = NULL WHERE job_id = OLD.id;
  RETURN OLD;
END;
$$;
DROP TRIGGER IF EXISTS jobs_night_forget ON public.jobs;
CREATE TRIGGER jobs_night_forget BEFORE DELETE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.night_forget_job();

CREATE OR REPLACE FUNCTION public.night_record_offer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  BEGIN
    -- Once per technician: an offer taken back and made again is the same man.
    IF NEW.status = 'held' AND (TG_OP = 'INSERT' OR OLD.held_at IS NULL) THEN
      UPDATE public.night_jobs SET night_offers = night_offers + 1 WHERE job_id = NEW.job_id;
    ELSIF NEW.status = 'pending' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'pending') THEN
      UPDATE public.night_jobs SET
        first_offer_at = coalesce(first_offer_at, now()),
        night_offers_live = night_offers_live + CASE WHEN TG_OP = 'UPDATE' AND OLD.status = 'held' THEN 1 ELSE 0 END
      WHERE job_id = NEW.job_id;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'night_record_offer: %', SQLERRM;
  END;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS offers_night_record ON public.offers;
CREATE TRIGGER offers_night_record AFTER INSERT OR UPDATE OF status ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.night_record_offer();

-- --- 7am --------------------------------------------------------------------------------------------

/**
 * Every minute. She is told her job has gone out; once the search has reached everybody,
 * each technician gets one notification for the morning's jobs; held offers go live for
 * technicians who are online, and are dropped an hour after 7am.
 */
CREATE OR REPLACE FUNCTION public.night_clock()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_job   public.jobs%ROWTYPE;
  v_pro   record;
  v_offer uuid;
  v_n     integer := 0;
BEGIN
  -- 1. She is told, once each morning her job goes out.
  FOR v_job IN
    UPDATE public.jobs j SET out_told_at = now()
    WHERE j.status = 'open' AND j.held_until IS NOT NULL AND j.held_until <= now()
      AND j.held_until > now() - interval '3 hours'
      AND (j.out_told_at IS NULL OR j.out_told_at < j.held_until)
    RETURNING j.*
  LOOP
    PERFORM public.tell(v_job.customer_id, 'job_out', v_job.id, '/jobs', public.job_vars(v_job));
    v_n := v_n + 1;
  END LOOP;

  -- 2. Held offers of technicians who are online and may still make them go live: the order
  --    he went online in decides, never the hour of the night he offered at.
  FOR v_offer IN
    SELECT o.id FROM public.offers o JOIN public.jobs j ON j.id = o.job_id
    WHERE o.status = 'held' AND o.expires_at > now() AND j.announced_at <= now()
    ORDER BY random()
  LOOP
    IF public.held_may_go_live(v_offer) THEN
      UPDATE public.offers SET status = 'pending', created_at = now(), updated_at = now(),
                               expires_at = now() + make_interval(mins => public.setting('offer_minutes')::integer)
      WHERE id = v_offer AND status = 'held';
      v_n := v_n + 1;
    END IF;
  END LOOP;

  -- 3. Once the morning's search has reached everybody: one notification each.
  IF EXISTS (SELECT 1 FROM public.jobs j
             WHERE j.status = 'open' AND j.held_until IS NOT NULL
               AND j.held_until + make_interval(secs => public.setting('search_full_seconds')) <= now()
               AND j.held_until > now() - interval '3 hours'
               AND (j.night_told_at IS NULL OR j.night_told_at < j.held_until)) THEN
    FOR v_pro IN
      SELECT r.id, count(*) AS n
      FROM public.pros r
      JOIN public.jobs j ON j.status = 'open' AND j.held_until IS NOT NULL
        AND j.held_until + make_interval(secs => public.setting('search_full_seconds')) <= now()
        AND j.held_until > now() - interval '3 hours'
        AND (j.night_told_at IS NULL OR j.night_told_at < j.held_until)
      WHERE r.status = 'approved' AND r.id <> j.customer_id
        AND public.pro_may_see_as(j.id, r.id)
        -- Once a morning, whoever he is.
        AND NOT EXISTS (SELECT 1 FROM public.push_log l WHERE l.user_id = r.id AND l.kind = 'night_jobs'
                          AND l.created_at > now() - interval '12 hours')
      GROUP BY r.id
    LOOP
      PERFORM public.tell(v_pro.id, 'night_jobs', NULL, '/pro',
        jsonb_build_object('count', v_pro.n,
                           'jobs', CASE WHEN v_pro.n = 1 THEN '1 job is' ELSE v_pro.n || ' jobs are' END));
      v_n := v_n + 1;
    END LOOP;
    UPDATE public.jobs j SET night_told_at = now()
    WHERE j.status = 'open' AND j.held_until IS NOT NULL
      AND j.held_until + make_interval(secs => public.setting('search_full_seconds')) <= now()
      AND j.held_until > now() - interval '3 hours'
      AND (j.night_told_at IS NULL OR j.night_told_at < j.held_until);
  END IF;
  RETURN v_n;
END;
$$;

INSERT INTO public.push_words (key, sort, ur, en, who) VALUES
  ('job_out.title',    920, 'Your job has gone out', 'Your job has gone out', 'customer'),
  ('job_out.body',     921, '{trade}, {ref}. Technicians near you can see it now.',
                            '{trade}, {ref}. Technicians near you can see it now.', 'customer'),
  ('night_jobs.title', 922, '{jobs} waiting near you', '{jobs} waiting near you', 'technician'),
  ('night_jobs.body',  923, 'Go online to see them and make an offer.', 'Go online to see them and make an offer.', 'technician')
ON CONFLICT (key) DO UPDATE SET en = excluded.en, ur = excluded.ur, who = excluded.who, sort = excluded.sort;

-- --- The office's report (A149) ---------------------------------------------------------------------

/** What happens to jobs posted at night: counts only, from the nameless record. */
CREATE OR REPLACE FUNCTION public.admin_night(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_days  integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365));
BEGIN
  IF NOT public.is_staff() THEN
    RETURN NULL;
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'days', v_days,
      'posted', count(*),
      'offered_by_9', count(*) FILTER (WHERE n.first_offer_at < n.out_at + interval '2 hours'),
      'chosen', count(*) FILTER (WHERE n.chosen_at IS NOT NULL),
      'done', count(*) FILTER (WHERE n.ended = 'done'),
      'cancelled_before_out', count(*) FILTER (WHERE n.ended = 'cancelled_before_out'),
      'cancelled', count(*) FILTER (WHERE n.ended = 'cancelled'),
      'closed', count(*) FILTER (WHERE n.ended = 'closed'),
      'night_offers', coalesce(sum(n.night_offers), 0),
      'night_offers_live', coalesce(sum(n.night_offers_live), 0),
      'by_hour', coalesce((SELECT jsonb_agg(jsonb_build_object('hour', h.posted_hour, 'posted', h.c) ORDER BY (h.posted_hour + 3) % 24)
                           FROM (SELECT x.posted_hour, count(*) AS c FROM public.night_jobs x WHERE x.posted_at >= v_since GROUP BY x.posted_hour) h), '[]'::jsonb),
      'by_trade', coalesce((SELECT jsonb_agg(jsonb_build_object('trade', t.trade, 'trade_name', coalesce(tr.name, t.trade), 'posted', t.c,
                                                                'done', t.d, 'cancelled_before_out', t.b) ORDER BY t.c DESC, t.trade)
                            FROM (SELECT x.trade, count(*) AS c, count(*) FILTER (WHERE x.ended = 'done') AS d,
                                         count(*) FILTER (WHERE x.ended = 'cancelled_before_out') AS b
                                  FROM public.night_jobs x WHERE x.posted_at >= v_since GROUP BY x.trade) t
                            LEFT JOIN public.trades tr ON tr.slug = t.trade), '[]'::jsonb),
      'by_sector', coalesce((SELECT jsonb_agg(jsonb_build_object('sector', s.sector, 'posted', s.c) ORDER BY s.c DESC, s.sector)
                             FROM (SELECT coalesce(x.sector, '—') AS sector, count(*) AS c FROM public.night_jobs x
                                   WHERE x.posted_at >= v_since GROUP BY coalesce(x.sector, '—')) s), '[]'::jsonb)
    )
    FROM public.night_jobs n WHERE n.posted_at >= v_since
  );
END;
$$;

-- --- Existing functions, copied from their latest versions with one change each -----------------

-- tell: copied from 20261020000000_who_else_hears.sql; a job not yet out is announced to nobody.
CREATE OR REPLACE FUNCTION public.tell(
  p_user uuid, p_kind text, p_job uuid, p_url text, p_vars jsonb,
  p_body_key text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_body text := coalesce(p_body_key, p_kind || '.body');
BEGIN
  -- A149: a job posted at night is announced at 7am, never before (night_clock() tells them then).
  IF p_kind IN ('new_job', 'job_again', 'asked_again')
     AND EXISTS (SELECT 1 FROM public.jobs WHERE id = p_job AND announced_at > now()) THEN
    RETURN;
  END IF;
  PERFORM public.send_push(
    p_user, p_kind, p_job, p_url,
    public.say(p_kind || '.title', 'en', p_vars), public.say(v_body, 'en', p_vars),
    public.say(p_kind || '.title', 'ur', p_vars), public.say(v_body, 'ur', p_vars)
  );
END;
$$;

-- reach_at: copied from 20261222000000_search_seconds.sql; before 7am a night job reaches the whole city.
CREATE OR REPLACE FUNCTION public.reach_at(p_job uuid, p_at timestamptz)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN public.setting('search_full_seconds') <= 0 THEN public.setting('search_full_m')::integer
         -- A150: a job posted at night is open to every technician of its trade until it goes out (now, never p_at: widen_reach() asks about two minutes ago).
         WHEN j.announced_at > now() THEN public.setting('search_full_m')::integer
         ELSE least(public.setting('search_full_m'),
                    public.setting('search_start_m')
                    + (public.setting('search_full_m') - public.setting('search_start_m'))
                      * greatest(0, extract(epoch FROM p_at - coalesce(j.announced_at, j.created_at)))
                      / public.setting('search_full_seconds'))::integer END
  FROM public.jobs j WHERE j.id = p_job;
$$;

-- widen_reach: copied from 20261203000000_jobs_near_him.sql; held jobs are left to night_clock().
CREATE OR REPLACE FUNCTION public.widen_reach()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_job  public.jobs%ROWTYPE;
  v_pro  uuid;
  v_vars jsonb;
  v_n    integer := 0;
BEGIN
  FOR v_job IN
    SELECT * FROM public.jobs j
    WHERE j.status = 'open' AND j.lat IS NOT NULL
      AND coalesce(j.announced_at, j.created_at) > now() - interval '12 hours'
      -- Still growing, or full within the last two minutes.
      AND public.reach_at(j.id, now() - interval '2 minutes') < public.setting('search_full_m')
      -- A149: a job held till 7am is told by night_clock(), once, with the rest of the morning's.
      AND j.held_until IS NULL
  LOOP
    v_vars := public.job_vars(v_job) || jsonb_build_object('price', public.rs(v_job.offered_paisa));
    FOR v_pro IN
      SELECT r.id FROM public.pros r
      WHERE r.online
        AND r.id <> v_job.customer_id
        AND public.pro_may_see_as(v_job.id, r.id)
        AND NOT EXISTS (SELECT 1 FROM public.push_log l
                        WHERE l.user_id = r.id AND l.job_id = v_job.id AND l.kind IN ('new_job', 'job_again', 'asked_again'))
      ORDER BY r.last_seen_at DESC NULLS LAST
      LIMIT 100
    LOOP
      PERFORM public.tell(v_pro, 'new_job', v_job.id, '/pro', v_vars);
      v_n := v_n + 1;
    END LOOP;
  END LOOP;
  RETURN v_n;
END;
$$;

-- nudge_no_offers: copied from 20261107000000_guarantee_followups.sql; a night job waits nudge_night_minutes after 7am.
CREATE OR REPLACE FUNCTION public.nudge_no_offers()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_job public.jobs%ROWTYPE;
  v_n   integer := 0;
BEGIN
  FOR v_job IN
    UPDATE public.jobs j SET nudged_at = now()
    WHERE j.status = 'open'
      AND j.nudged_at IS NULL
      AND (j.preferred_until IS NULL OR j.preferred_until <= now())
      AND j.announced_at <= now() - make_interval(mins => (CASE WHEN j.held_until IS NOT NULL THEN public.setting('nudge_night_minutes')
                                                                 WHEN j.when_kind = 'now' OR j.when_date <= (now() AT TIME ZONE 'Asia/Karachi')::date
                                                                 THEN public.setting('nudge_today_minutes')
                                                                 ELSE public.setting('nudge_later_minutes') END)::integer)
      AND NOT EXISTS (SELECT 1 FROM public.offers o WHERE o.job_id = j.id AND o.updated_at >= j.announced_at)
    RETURNING j.*
  LOOP
    IF v_job.paid_by_pechkas THEN
      PERFORM public.tell_office('replacement_waiting', v_job.id,
        public.job_vars(v_job) || jsonb_build_object('cap', public.rs(v_job.pay_cap_paisa)));
    ELSE
      PERFORM public.tell(v_job.customer_id, 'no_offers', v_job.id, '/jobs', public.job_vars(v_job));
    END IF;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;

-- withdraw_offer: copied from 20261018000000_bidding.sql; a held offer can be taken back too.
CREATE OR REPLACE FUNCTION public.withdraw_offer(p_job uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.offers SET status = 'withdrawn', updated_at = now()
  WHERE job_id = p_job AND pro_id = auth.uid() AND status IN ('pending', 'held');
  IF NOT FOUND THEN
    RETURN public.refuse('There is no offer of yours to take back.');
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- job_search: copied from 20261223000000_viewing_now.sql; goes_out_at, and the night nudge.
CREATE OR REPLACE FUNCTION public.job_search(p_job uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH j AS (SELECT * FROM public.jobs WHERE id = p_job AND customer_id = auth.uid()),
  near AS (
    SELECT r.id, round(pp.lat::numeric, 3)::double precision AS lat, round(pp.lng::numeric, 3)::double precision AS lng,
           upper(left(coalesce(nullif(btrim(pf.first_name), ''), split_part(r.full_name, ' ', 1)), 1)) AS l
    FROM j
    JOIN public.pros r ON r.status = 'approved' AND r.online
    JOIN public.pro_positions pp ON pp.pro_id = r.id AND pp.at > now() - interval '10 minutes'
    LEFT JOIN public.profiles pf ON pf.id = r.id
    WHERE j.status = 'open' AND r.id <> j.customer_id AND public.pro_may_see_as(j.id, r.id)
    ORDER BY public.distance_m(pp.lat, pp.lng, j.lat, j.lng) NULLS LAST
    LIMIT 30
  ),
  viewing AS (
    SELECT upper(left(coalesce(nullif(btrim(p.first_name), ''), split_part(r.full_name, ' ', 1)), 1)) AS l, v.last_at
    FROM j
    JOIN public.job_views v ON v.job_id = j.id
    JOIN public.pros r ON r.id = v.pro_id
    LEFT JOIN public.profiles p ON p.id = v.pro_id
    WHERE j.status = 'open'
      AND v.last_at > now() - make_interval(secs => public.setting('viewing_seconds'))
      AND public.pro_may_see_as(j.id, v.pro_id)
  )
  SELECT jsonb_build_object(
    'reach_m', public.reach_at(j.id, now()),
    'start_m', public.setting('search_start_m'),
    'full_m', public.setting('search_full_m'),
    'full', public.reach_at(j.id, now()) >= public.setting('search_full_m'),
    'announced_at', coalesce(j.announced_at, j.created_at),
    'full_at', coalesce(j.announced_at, j.created_at) + make_interval(secs => public.setting('search_full_seconds')),
    'nudge_at', coalesce(j.announced_at, j.created_at) + make_interval(mins => (CASE WHEN j.held_until IS NOT NULL
                THEN public.setting('nudge_night_minutes') ELSE public.setting('nudge_today_minutes') END)::integer),
    -- A149: posted at night, it goes out at this moment (NULL once it has).
    'goes_out_at', CASE WHEN j.announced_at > now() THEN j.announced_at END,
    'seen', (SELECT count(*) FROM public.job_views v WHERE v.job_id = j.id),
    'letters', coalesce((SELECT jsonb_agg(x.l ORDER BY x.first_at DESC) FROM (
                  SELECT upper(left(coalesce(nullif(btrim(p.first_name), ''), split_part(r.full_name, ' ', 1)), 1)) AS l, v.first_at
                  FROM public.job_views v JOIN public.pros r ON r.id = v.pro_id LEFT JOIN public.profiles p ON p.id = v.pro_id
                  WHERE v.job_id = j.id ORDER BY v.first_at DESC LIMIT 4) x), '[]'::jsonb),
    'viewing', (SELECT count(*) FROM viewing),
    'viewing_letters', coalesce((SELECT jsonb_agg(x.l ORDER BY x.last_at DESC) FROM (SELECT * FROM viewing ORDER BY last_at DESC LIMIT 4) x), '[]'::jsonb),
    'near', coalesce((SELECT jsonb_agg(jsonb_build_object('lat', n.lat, 'lng', n.lng)) FROM near n), '[]'::jsonb),
    'near_count', (SELECT count(*) FROM near),
    'near_letters', coalesce((SELECT jsonb_agg(x.l) FROM (SELECT n.l FROM near n LIMIT 4) x), '[]'::jsonb),
    'auto_choose', j.auto_choose,
    'price_paisa', j.offered_paisa,
    'usual_paisa', (SELECT t.list_paisa FROM public.job_types t WHERE t.id = j.job_type_id),
    'raises_left', greatest(public.setting('max_raises') - coalesce(j.raises, 0), 0),
    'can_raise', NOT coalesce(j.paid_by_pechkas, false),
    'has_pin', j.lat IS NOT NULL
  )
  FROM j;
$$;

-- pro_feed: copied from 20261218000000_helper_jobs.sql; out_at added.
CREATE OR REPLACE FUNCTION public.pro_feed()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_online boolean;
  v_owed   bigint;
BEGIN
  SELECT online INTO v_online FROM public.pros WHERE id = auth.uid() AND status = 'approved';
  IF v_online IS NULL THEN
    RETURN jsonb_build_object('approved', false, 'online', false, 'jobs', '[]'::jsonb);
  END IF;
  UPDATE public.pros SET last_seen_at = now() WHERE id = auth.uid();
  v_owed := public.pro_owed(auth.uid());

  RETURN jsonb_build_object(
    'approved', true,
    'online', v_online,
    'commission_bps', public.setting('commission_bps'),
    'repeat_commission_bps', public.setting('repeat_commission_bps'),
    'min_offer_paisa', public.setting('min_offer_paisa'),
    'max_counter_bps', public.setting('max_counter_bps'),
    'owed_paisa', v_owed,
    'credit_limit_paisa', public.setting('credit_limit_paisa'),
    'blocked', v_owed > public.setting('credit_limit_paisa'),
    -- D36: an overdue fee stops new offers on its own.
    'pay_blocked', public.pay_blocked(auth.uid()),
    'overdue_paisa', (public.pay_state(auth.uid()) ->> 'overdue_paisa')::bigint,
    -- Paused by Pechkas Support (D11): until when, and Pechkas Support's reason.
    'paused_until', public.pro_pause_until(auth.uid()),
    'pause_note', (SELECT l.note FROM public.pro_pause_log l WHERE l.pro_id = auth.uid() AND l.action = 'pause'
                   AND public.pro_pause_until(auth.uid()) IS NOT NULL ORDER BY l.at DESC LIMIT 1),
    -- A5: paused by rule for payments, with no end date.
    'pay_pause', public.pay_pause_view(auth.uid()),
    'guarantee_block', (SELECT jsonb_build_object('claim_id', c.id, 'ref', j.ref, 'customer', p.first_name,
                                                   'can_answer', c.status = 'waiting' OR (c.why_replacing = 'no_answer' AND c.replacement_job_id IS NULL))
                        FROM public.guarantee_claims c JOIN public.jobs j ON j.id = c.job_id JOIN public.profiles p ON p.id = c.customer_id
                        WHERE c.id = public.claim_blocks(auth.uid())),
    'open_claims', (SELECT count(*) FROM public.guarantee_claims c WHERE c.pro_id = auth.uid() AND c.status IN ('waiting', 'coming')),
    'jobs', CASE WHEN NOT v_online THEN '[]'::jsonb ELSE coalesce((
      SELECT jsonb_agg(jsonb_build_object(
          'id', j.id, 'ref', j.ref, 'trade', j.trade, 'title', j.title,
          'description', j.description, 'offered_paisa', j.offered_paisa,
          'list_paisa', t.list_paisa, 'when_kind', j.when_kind, 'when_part', j.when_part,
          'when_date', j.when_date, 'when_from', j.when_from,
          'sector', j.sector, 'power', j.power, 'parts', j.parts,
          'customer_first_name', p.first_name, 'created_at', j.created_at,
          -- A150: posted at night, it goes out at this moment; an offer on it waits till then.
          'out_at', CASE WHEN j.announced_at > now() THEN j.announced_at END,
          'paid_by_pechkas', j.paid_by_pechkas, 'pay_cap_paisa', j.pay_cap_paisa, 'work_hours', j.work_hours,
          'visit_fee_paisa', public.visit_fee(j.id),
          'asked_you', coalesce(j.preferred_pro_id = auth.uid() AND j.preferred_until > now(), false),
          'asked_until', CASE WHEN j.preferred_pro_id = auth.uid() AND j.preferred_until > now() THEN j.preferred_until END,
          'repeat', public.repeat_pair(j.customer_id, auth.uid(), j.id),
          -- A99: the launch rate if she chose him now, and until when.
          'launch', public.launch_applies(auth.uid(), j.trade, now()),
          'launch_until', CASE WHEN public.launch_applies(auth.uid(), j.trade, now()) THEN public.launch_until(auth.uid(), j.trade) END,
          'commission_bps', public.commission_rate(j.customer_id, auth.uid(), j.id),
          'media', coalesce((SELECT jsonb_agg(jsonb_build_object('kind', m.kind, 'path', m.path, 'seconds', m.seconds) ORDER BY m.id)
                             FROM public.job_media m WHERE m.job_id = j.id), '[]'::jsonb),
          'my_offer', (SELECT jsonb_build_object('price_paisa', o.price_paisa, 'parts_paisa', o.parts_paisa, 'eta_minutes', o.eta_minutes, 'arrive_from', o.arrive_from,
                                                 'note', o.note, 'status', o.status, 'expires_at', o.expires_at,
                                                 'live', o.status = 'pending' AND o.expires_at > now())
                       FROM public.offers o WHERE o.job_id = j.id AND o.pro_id = auth.uid())
        ) ORDER BY coalesce(j.preferred_pro_id = auth.uid() AND j.preferred_until > now(), false) DESC, j.created_at DESC)
      FROM public.jobs j
      JOIN public.profiles p ON p.id = j.customer_id
      LEFT JOIN public.job_types t ON t.id = j.job_type_id
      WHERE j.status = 'open'
        -- Two days for a job wanted now; a job for a day stays until that day
        -- has passed, and goes the day after, offered on or not.
        AND (j.created_at > now() - interval '48 hours'
             OR (j.when_kind <> 'now' AND j.when_date >= (now() AT TIME ZONE 'Asia/Karachi')::date))
        AND (j.when_kind = 'now' OR j.when_date IS NULL OR j.when_date >= (now() AT TIME ZONE 'Asia/Karachi')::date)
        AND j.customer_id <> auth.uid()
        AND public.pro_may_see(j.id)
    ), '[]'::jsonb) END
  );
END;
$$;

-- admin_flags: copied from 20261117100000_launch_offers.sql; the night_posts flag added.
CREATE OR REPLACE FUNCTION public.admin_flags()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_since timestamptz := now() - make_interval(days => public.setting('flag_days')::integer);
  v_min   bigint := public.setting('flag_min_jobs');
  v_rows  jsonb;
BEGIN
  IF NOT public.is_staff() THEN
    RETURN NULL;
  END IF;

  WITH pro AS (
    SELECT r.id, r.full_name AS name, public.phone_of(u.id) AS phone, r.status,
      (SELECT count(*) FROM public.jobs j WHERE j.pro_id = r.id AND j.status IN ('done', 'stopped') AND j.finished_at >= v_since) AS finished,
      (SELECT count(*) FROM public.jobs j WHERE j.pro_id = r.id AND j.status = 'stopped' AND j.finished_at >= v_since) AS stopped,
      (SELECT count(*) FROM public.jobs j WHERE j.pro_id = r.id AND j.status IN ('done', 'stopped') AND j.finished_at >= v_since
         AND EXISTS (SELECT 1 FROM public.job_changes c WHERE c.job_id = j.id)) AS raised,
      (SELECT count(*) FROM public.jobs j WHERE j.pro_id = r.id AND j.status = 'done' AND j.finished_at >= v_since
         AND j.parts_paisa * 10000 >= j.collect_paisa * public.setting('flag_parts_bps')) AS parts,
      (SELECT count(*) FROM public.job_events e JOIN public.jobs j ON j.id = e.job_id
         WHERE j.pro_id = r.id AND e.what = 'code_wrong' AND e.at >= v_since) AS codes,
      -- His own lateness only (cancellations): never a customer changing her mind.
      (SELECT count(*) FROM public.pro_incidents i WHERE i.pro_id = r.id AND i.kind = 'late_arrival'
         AND i.status <> 'dismissed' AND i.detected_at >= v_since) AS late_arrivals,
      (SELECT count(*) FROM public.pro_incidents i WHERE i.pro_id = r.id AND i.kind = 'no_show'
         AND i.status = 'confirmed' AND i.detected_at >= v_since) AS no_shows,
      -- "Nobody home" reports he made (D34), except those still disputed.
      (SELECT count(*) FROM public.not_home_reports x WHERE x.pro_id = r.id AND x.reason = 'nobody_home'
         AND x.status IN ('submitted', 'confirmed', 'rejected') AND x.submitted_at >= v_since) AS not_home_reports,
      -- Arrivals tapped but never verified, nor approved by Pechkas Support, nor proved by the start code.
      (SELECT count(*) FROM public.jobs x WHERE x.pro_id = r.id AND x.arrival_review_status IN ('pending', 'rejected')
         AND x.arrived_at >= v_since)
      + (SELECT count(*) FROM public.job_assignments x WHERE x.pro_id = r.id AND x.arrival_review_status IN ('pending', 'rejected')
         AND x.arrived_at >= v_since) AS unverified_arrivals,
      -- "I can't come" within 2 hours of his time, or after it began (D11).
      (SELECT count(*) FROM public.pro_withdrawals x WHERE x.pro_id = r.id AND x.kind = 'late' AND x.at >= v_since) AS late_withdrawals,
      -- D36: a fee past its grace, his new offers stopped.
      CASE WHEN public.pay_blocked(r.id) THEN 1 ELSE 0 END AS overdue,
      -- D35: his not-paid reports, and any Pechkas Support found false.
      (SELECT count(*) FROM public.payment_cases x WHERE x.pro_id = r.id AND x.created_at >= v_since) AS unpaid_reports,
      (SELECT count(*) FROM public.payment_cases x WHERE x.pro_id = r.id AND x.false_report AND x.office_at >= v_since) AS false_unpaid,
      -- A5: his own payments Pechkas Support marked "Not received" or "Received less".
      (SELECT count(*) FROM public.payment_claims x WHERE x.pro_id = r.id AND x.status IN ('not_received', 'received_less') AND x.corrected_at >= v_since) AS short_payments,
      -- A100: newcomers he brought in whose first jobs failed the customer checks.
      (SELECT count(DISTINCT n.id) FROM public.pros n JOIN public.trial_jobs x ON x.pro_id = n.id
        WHERE n.referred_by = r.id AND x.status = 'not_counted'
          AND x.why IN ('same_person', 'repeat_customer', 'too_close', 'new_account')) AS referral_pattern,
      (SELECT count(*) FROM public.problems x JOIN public.jobs j ON j.id = x.job_id
         WHERE j.pro_id = r.id AND x.side = 'customer' AND x.kind IN ('problem', 'guarantee') AND x.created_at >= v_since) AS complaints,
      (SELECT count(*) FROM public.ratings x WHERE x.to_id = r.id AND x.side = 'customer' AND x.stars <= 2 AND x.created_at >= v_since) AS low_stars,
      (SELECT coalesce(max(n), 0) FROM (
         SELECT count(*) AS n FROM public.jobs j WHERE j.pro_id = r.id AND j.status = 'done' AND j.finished_at >= v_since
         GROUP BY j.customer_id) g) AS same_customer,
      (SELECT count(*) FROM public.blocks b WHERE b.pro_id = r.id AND b.created_at >= v_since) AS blocked,
      -- Jobs where his price for the work was well above what jobs of that
      -- kind usually go for. Only kinds with a range at all count.
      (SELECT count(*) FROM public.jobs j, LATERAL (SELECT public.price_range_of(j.job_type_id) AS pr) x
         WHERE j.pro_id = r.id AND j.status = 'done' AND j.finished_at >= v_since AND x.pr IS NOT NULL
           AND (j.agreed_paisa - coalesce(j.parts_paisa, 0)) * 10000
               > (x.pr ->> 'high_paisa')::bigint * (10000 + public.setting('flag_price_over_bps'))) AS price_over,
      -- Finished jobs that closed by the clock, nobody having checked them.
      (SELECT count(*) FROM public.jobs j WHERE j.pro_id = r.id AND j.status = 'done' AND j.finished_at >= v_since
         AND j.confirmed_by = 'clock') AS unchecked,
      (SELECT count(*) FROM public.jobs j WHERE j.pro_id = r.id AND j.status = 'done' AND j.finished_at >= v_since) AS done_jobs,
      -- Guarantee claims on his work, except those Pechkas Support found not covered.
      (SELECT count(*) FROM public.guarantee_claims c WHERE c.pro_id = r.id AND c.status <> 'not_covered'
         AND c.created_at >= now() - interval '60 days') AS claims60,
      (SELECT count(*) FROM public.guarantee_claims c WHERE c.pro_id = r.id AND c.status <> 'not_covered'
         AND c.created_at >= now() - interval '90 days') AS claims90,
      -- D37: a man he passed as a checker turned out bad.
      (SELECT count(*) FROM public.checker_strikes s WHERE s.checker_id = r.id AND s.lifted_at IS NULL) AS checker_strikes
    FROM public.pros r LEFT JOIN auth.users u ON u.id = r.id
    WHERE r.status IN ('approved', 'suspended')
  ),
  pro_flags AS (
    SELECT p.*, array_remove(ARRAY[
        CASE WHEN p.finished >= v_min AND p.stopped * 10000 >= p.finished * public.setting('flag_stopped_bps')
             THEN public.flag_if('stopped', p.stopped, 1, p.finished) END,
        CASE WHEN p.finished >= v_min AND p.raised * 10000 >= p.finished * public.setting('flag_raised_bps')
             THEN public.flag_if('raised', p.raised, 1, p.finished) END,
        public.flag_if('parts', p.parts, public.setting('flag_parts_jobs')),
        public.flag_if('codes', p.codes, public.setting('flag_code_wrong')),
        public.flag_if('late_arrivals', p.late_arrivals, public.setting('flag_late_arrivals')),
        public.flag_if('no_shows', p.no_shows, public.setting('flag_no_shows')),
        public.flag_if('not_home_reports', p.not_home_reports, public.setting('flag_not_home_reports')),
        public.flag_if('unverified_arrivals', p.unverified_arrivals, public.setting('flag_unverified_arrivals')),
        public.flag_if('late_withdrawals', p.late_withdrawals, public.setting('flag_late_withdrawals')),
        public.flag_if('overdue', p.overdue, 1),
        public.flag_if('unpaid_reports', p.unpaid_reports, public.setting('flag_unpaid_reports')),
        public.flag_if('false_unpaid', p.false_unpaid, 1),
        public.flag_if('short_payments', p.short_payments, 1),
        public.flag_if('referral_pattern', p.referral_pattern, 2),
        public.flag_if('checker_strike', p.checker_strikes, 1),
        public.flag_if('complaints', p.complaints, public.setting('flag_problems')),
        public.flag_if('low_stars', p.low_stars, public.setting('flag_low_stars')),
        public.flag_if('same_customer', p.same_customer, public.setting('flag_same_pair')),
        public.flag_if('blocked', p.blocked, public.setting('flag_blocked')),
        public.flag_if('price_over', p.price_over, public.setting('flag_price_over_jobs')),
        CASE WHEN p.unchecked >= public.setting('flag_unchecked_jobs')
                  AND p.unchecked * 10000 >= p.done_jobs * public.setting('flag_unchecked_bps')
             THEN public.flag_if('unchecked', p.unchecked, 1, p.done_jobs) END,
        CASE WHEN p.claims90 >= public.setting('flag_guarantee_review')
             THEN public.flag_if('guarantee_review', p.claims90, public.setting('flag_guarantee_review'))
             ELSE public.flag_if('guarantee', p.claims60, public.setting('flag_guarantee_jobs')) END
      ], NULL) AS flags
    FROM pro p
  ),
  cust AS (
    SELECT c.id, c.first_name AS name, public.phone_of(u.id) AS phone,
      -- Late cancellations only: at the door, within 2 hours, or once he was on his way.
      (SELECT count(*) FROM public.cancellations x WHERE x.customer_id = c.id AND x.category = 'late'
         AND x.cancelled_at >= v_since)
      -- "Find another technician" used just as late, with no fault of his and no warning from him (D11),
      -- counts the same: switching is never a way round the late-cancellation count.
      + (SELECT count(*) FROM public.job_assignments x JOIN public.jobs j ON j.id = x.job_id
         WHERE j.customer_id = c.id AND x.ended = 'replaced' AND x.kind = 'late' AND x.ended_at >= v_since) AS late_cancels,
      -- Nobody home, confirmed by Pechkas Support, and never when he was late (D34).
      (SELECT count(*) FROM public.not_home_reports x WHERE x.customer_id = c.id AND x.reason = 'nobody_home'
         AND x.status = 'confirmed' AND NOT x.pro_was_late AND x.submitted_at >= v_since) AS not_home,
      (SELECT count(*) FROM public.problems x JOIN public.jobs j ON j.id = x.job_id
         WHERE j.customer_id = c.id AND x.side = 'pro' AND x.kind = 'problem' AND x.created_at >= v_since) AS reports,
      (SELECT count(*) FROM public.ratings x WHERE x.to_id = c.id AND x.side = 'pro' AND x.stars <= 2 AND x.created_at >= v_since) AS low_stars,
      -- "Not finished yet" twice, and Pechkas Support found the work finished.
      (SELECT count(*) FROM public.jobs j WHERE j.customer_id = c.id AND j.dispute_outcome = 'done' AND j.disputed_at >= v_since) AS overruled,
      -- D35: jobs she agreed, or Pechkas Support found, she had not paid in full. A report alone never counts.
      (SELECT count(*) FROM public.payment_cases x WHERE x.customer_id = c.id AND x.owed_at >= v_since) AS unpaid_jobs,
      -- D37 (point C): a safety report, or "It works: no", Pechkas Support found false.
      (SELECT count(*) FROM public.safety_reports x WHERE x.from_id = c.id AND x.status = 'false' AND x.decided_at >= v_since)
      + (SELECT count(*) FROM public.jobs j WHERE j.customer_id = c.id AND j.dispute_outcome = 'done' AND j.disputed_at >= v_since
           AND EXISTS (SELECT 1 FROM public.trial_jobs t WHERE t.job_id = j.id)) AS false_reports,
      -- A149: jobs posted at night that ended with nobody ever chosen.
      (SELECT count(*) FROM public.jobs j WHERE j.customer_id = c.id AND j.night_post AND j.created_at >= v_since
         AND j.status = 'cancelled' AND j.assigned_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM public.job_assignments a WHERE a.job_id = j.id)) AS night_posts
    FROM public.profiles c LEFT JOIN auth.users u ON u.id = c.id
    -- Customer mode now, or ever posted a job: a technician who books a
    -- repair is still a customer for that job, whichever mode he is in today.
    WHERE c.role = 'customer' OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.customer_id = c.id)
  ),
  cust_flags AS (
    SELECT c.*, array_remove(ARRAY[
        public.flag_if('late_cancels', c.late_cancels, public.setting('flag_late_cancels')),
        public.flag_if('not_home', c.not_home, public.setting('flag_not_home')),
        public.flag_if('reports', c.reports, public.setting('flag_problems')),
        public.flag_if('low_stars', c.low_stars, public.setting('flag_low_stars')),
        public.flag_if('overruled', c.overruled, public.setting('flag_overruled')),
        public.flag_if('unpaid_jobs', c.unpaid_jobs, public.setting('flag_unpaid_jobs')),
        public.flag_if('false_reports', c.false_reports, 1),
        public.flag_if('night_posts', c.night_posts, public.setting('flag_night_posts'))
      ], NULL) AS flags
    FROM cust c
  ),
  everyone AS (
    SELECT 'pro' AS side, id, name, phone, status, flags FROM pro_flags WHERE cardinality(flags) > 0
    UNION ALL
    SELECT 'customer', id, name, phone, NULL, flags FROM cust_flags WHERE cardinality(flags) > 0
  )
  SELECT coalesce(jsonb_agg(x ORDER BY (x ->> 'checked_at') IS NOT NULL, jsonb_array_length(x -> 'flags') DESC, x ->> 'name'), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT jsonb_build_object(
        'side', e.side, 'id', e.id, 'name', e.name, 'phone', e.phone, 'status', e.status,
        'flags', to_jsonb(e.flags),
        'checked_at', (SELECT max(n.at) FROM public.flag_notes n WHERE n.subject_id = e.id AND n.checked),
        'notes', coalesce((SELECT jsonb_agg(jsonb_build_object('note', n.note, 'checked', n.checked, 'by', n.by_name, 'at', n.at) ORDER BY n.at DESC)
                           FROM public.flag_notes n WHERE n.subject_id = e.id), '[]'::jsonb)
      ) AS x
    FROM everyone e
  ) s;

  RETURN jsonb_build_object(
    'days', public.setting('flag_days'),
    'limits', (SELECT jsonb_object_agg(s.key, s.value) FROM public.settings s WHERE s.key LIKE 'flag\_%'
               AND s.key NOT IN ('flag_cancelled', 'flag_customer_cancels')),
    'people', v_rows
  );
END;
$$;

REVOKE ALL ON FUNCTION public.out_at(timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.night_began(timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.goes_out_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.job_out_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.night_cap_why(uuid, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.job_night_cap() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.offer_held() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.held_may_go_live(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.night_record_job() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.night_forget_job() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.night_record_offer() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.night_clock() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_night(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.goes_out_at() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_night(integer) TO authenticated;

DO $$
BEGIN
  IF to_regprocedure('cron.schedule(text,text,text)') IS NULL THEN
    CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
  END IF;
  PERFORM cron.schedule('pechkas-night-clock', '* * * * *', 'SELECT public.night_clock()');
END;
$$;

INSERT INTO public.applied_migrations (name)
VALUES ('20261224000000_night_jobs')
ON CONFLICT (name) DO NOTHING;

COMMIT;
