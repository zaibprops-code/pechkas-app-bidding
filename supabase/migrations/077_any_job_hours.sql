-- =============================================================================
--  While the app is being tested, the hours jobs run may be any hours (A169,
--  the owner, 4 December 2026: "since I am testing the app for now, I should
--  be able to check and set any time within 24 hours")
-- =============================================================================
--
--  076 let the office move the start between 5am and 10am and the end between
--  8pm and 11pm. That range was a guard for the public (no technician sent to
--  a door late at night); the owner is testing with made-up accounts at every
--  hour and needs to see both states, day and night, whenever he looks.
--
--   1. The start may be any hour from 12am to 11am (0 to 11) and the end any
--      hour from 1pm to 12am, midnight (13 to 24). The two ranges cannot
--      cross, so the day can never be turned inside out.
--
--   2. Start 12am and end 12am is "all day and all night" (`all_hours()`):
--      nothing waits for a morning (`out_at()`), and a technician chosen late
--      in the evening is due from the moment she chose him, not from midnight
--      (`fix_due()`). A job posted in the last hour before midnight is still
--      FOR the next day, so it is not closed at midnight a few minutes later.
--
--  BEFORE THE APP GOES TO THE PUBLIC the range goes back to 5am to 10am and
--  8pm to 11pm, by a new migration, unless the owner decides otherwise
--  (docs/OWNER.md, the launch steps).
--
--  Safe to run twice.

BEGIN;

INSERT INTO public.setting_limits (key, lo, hi) VALUES
  ('day_opens_hour', 0, 11),
  ('day_closes_hour', 13, 24)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;

UPDATE public.settings SET meaning = 'Jobs run from this hour, Pakistan time (0 to 11; 0 is midnight). A job posted in the night goes out then.'
WHERE key = 'day_opens_hour';
UPDATE public.settings SET meaning = 'Jobs run until this hour, Pakistan time (13 to 24, which is 1pm to midnight). A job nobody took closes then; from an hour before it, a new job is for the next morning. With the start at 0 and the end at 24, jobs run all day and all night.'
WHERE key = 'day_closes_hour';

/** Jobs run all day and all night: the day opens at midnight and never closes. */
CREATE OR REPLACE FUNCTION public.all_hours()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT public.setting('day_opens_hour') = 0 AND public.setting('day_closes_hour') = 24;
$$;

/**
 * When a job announced at `p_at` goes out: when the day opens, if `p_at` is
 * from an hour before the day closes until it opens; else `p_at`. At once,
 * always, while jobs run all day and all night.
 */
CREATE OR REPLACE FUNCTION public.out_at(p_at timestamptz)
RETURNS timestamptz
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_at IS NULL OR public.setting('night_hold') <> 1 OR public.all_hours() THEN p_at
    WHEN extract(hour FROM p_at AT TIME ZONE 'Asia/Karachi') >= public.last_post_hour()
      THEN public.day_open_at((p_at AT TIME ZONE 'Asia/Karachi')::date + 1)
    WHEN extract(hour FROM p_at AT TIME ZONE 'Asia/Karachi') < public.setting('day_opens_hour')
      THEN public.day_open_at((p_at AT TIME ZONE 'Asia/Karachi')::date)
    ELSE p_at
  END;
$$;

/**
 * Gives a newly chosen job its due time, and takes it away when the job goes
 * back to everyone (reopen_job), with the minutes that belonged to the man
 * who left. A job whose window came from an offer (older copies) has none:
 * its window is its time. He is due from her choice, or from the opening of
 * the job's day if that is later; while jobs run all day and all night no
 * opening is waited for.
 */
CREATE OR REPLACE FUNCTION public.fix_due()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'assigned' AND NEW.when_from IS NOT NULL THEN
    NEW.due_at := NULL;
  ELSIF NEW.status = 'assigned' THEN
    IF TG_OP = 'INSERT' OR NEW.due_at IS NULL OR OLD.status IS DISTINCT FROM 'assigned'
       OR OLD.pro_id IS DISTINCT FROM NEW.pro_id OR OLD.assigned_at IS DISTINCT FROM NEW.assigned_at
       OR OLD.chosen_eta_seconds IS DISTINCT FROM NEW.chosen_eta_seconds OR OLD.when_from IS DISTINCT FROM NEW.when_from THEN
      NEW.due_at := greatest(coalesce(NEW.assigned_at, now()),
                             CASE WHEN public.all_hours() THEN '-infinity'::timestamptz
                                  ELSE coalesce(public.day_open_at(NEW.when_date), '-infinity'::timestamptz) END)
                    + make_interval(secs => coalesce(NEW.chosen_eta_seconds, public.setting('due_fallback_minutes')::integer * 60));
    END IF;
  ELSIF NEW.status = 'open' THEN
    NEW.due_at := NULL;
    IF TG_OP = 'UPDATE' AND OLD.status = 'assigned' THEN
      NEW.chosen_eta_seconds := NULL;
      NEW.chosen_distance_m := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.all_hours(), public.out_at(timestamptz), public.fix_due()
  FROM PUBLIC, anon, authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('077_any_job_hours')
ON CONFLICT (name) DO NOTHING;

COMMIT;
