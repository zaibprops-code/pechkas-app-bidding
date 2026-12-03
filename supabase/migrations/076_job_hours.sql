-- =============================================================================
--  The hours jobs run are the office's to set (A168, the owner, 3 December
--  2026: "I want a setting in the admin so I can change the time I want")
-- =============================================================================
--
--  Jobs run from `day_opens_hour` (7) to `day_closes_hour` (22), Pakistan time.
--  Every rule already reads those two settings: a job posted from an hour
--  before the day closes (`last_post_hour()`) until it opens goes out at the
--  opening (`out_at()`); a chosen technician is due from the opening
--  (`day_open_at()`); a job nobody took closes at the closing
--  (`close_unclaimed()`). Until now both were locked.
--
--   1. Both get a range, so Settings may change them: the day starts between
--      5am and 10am and ends between 8pm and 11pm. The range is the guard: a
--      technician is never sent to a door after 11pm, and the day can never be
--      turned inside out. The third time, "posted after this, it is for the
--      next morning", stays one hour before the end, by itself.
--
--   2. `day_hours()` tells every signed-in phone the hours, so no screen has
--      "7am" or "10pm" typed in.
--
--   3. `hour_text()` says an hour the way the screens do ("7am", "10pm"), and
--      the one refusal that named 7am (`night_cap_why()`) now asks it.
--
--   4. The meanings of the night settings no longer name an hour.
--
--  Nothing already held moves: a job waiting for the morning keeps the time
--  it was given (`jobs.held_until`).
--
--  Safe to run twice.

BEGIN;

INSERT INTO public.setting_limits (key, lo, hi) VALUES
  ('day_opens_hour', 5, 10),
  ('day_closes_hour', 20, 23)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi
  -- Run again after 077 has given a wider range, this file leaves that range alone.
  WHERE NOT EXISTS (SELECT 1 FROM public.applied_migrations m WHERE m.name = '077_any_job_hours');

UPDATE public.settings SET meaning = 'Jobs run from this hour, Pakistan time (5 to 10). A job posted in the night goes out then.'
WHERE key = 'day_opens_hour'
  AND NOT EXISTS (SELECT 1 FROM public.applied_migrations m WHERE m.name = '077_any_job_hours');
UPDATE public.settings SET meaning = 'Jobs run until this hour, Pakistan time (20 to 23, which is 8pm to 11pm). A job nobody took closes then; from an hour before it, a new job is for the next morning.'
WHERE key = 'day_closes_hour'
  AND NOT EXISTS (SELECT 1 FROM public.applied_migrations m WHERE m.name = '077_any_job_hours');
UPDATE public.settings SET meaning = '1: a job posted in the night goes out when jobs start in the morning. Locked; the tests switch it off.'
WHERE key = 'night_hold';
UPDATE public.settings SET meaning = 'How long after jobs start in the morning an offer made at night waits for its technician to go online before it is dropped.'
WHERE key = 'night_hold_minutes';
UPDATE public.settings SET meaning = 'How long after jobs start in the morning a job posted at night waits with no offer before the customer is told she can raise her price.'
WHERE key = 'nudge_night_minutes';
UPDATE public.settings SET meaning = 'Most jobs one account may post in one night.'
WHERE key = 'max_night_posts';

/** An hour of the day as the screens say it: 7 is "7am", 22 is "10pm". */
CREATE OR REPLACE FUNCTION public.hour_text(p_hour integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE WHEN p_hour IS NULL THEN NULL
    ELSE (CASE WHEN p_hour % 12 = 0 THEN 12 ELSE p_hour % 12 END)::text
         || CASE WHEN ((p_hour % 24) + 24) % 24 < 12 THEN 'am' ELSE 'pm' END END;
$$;

/**
 * The hours jobs run, for the screens: when the day opens, when it closes, and
 * the hour from which a new job is for the next morning. Hours of Pakistan's
 * clock, 0 to 23.
 */
CREATE OR REPLACE FUNCTION public.day_hours()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'opens', public.setting('day_opens_hour')::integer,
    'closes', public.day_closes_hour(),
    'last_post', public.last_post_hour());
$$;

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
         || '. They go out at ' || public.hour_text(public.setting('day_opens_hour')::integer)
         || ', and you can post more from then.'
  END;
$$;

REVOKE ALL ON FUNCTION public.hour_text(integer), public.day_hours(), public.night_cap_why(uuid, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.day_hours() TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('076_job_hours')
ON CONFLICT (name) DO NOTHING;

COMMIT;
