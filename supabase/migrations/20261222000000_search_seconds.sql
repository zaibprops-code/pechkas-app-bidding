-- The search reaches all of Islamabad in 2 minutes 30 seconds (A146, the
-- owner, 29 November 2026: "no one can wait for this much long", after the
-- waiting screen counted down 8 minutes; the clock stays, from 2:30).
--
-- A job's reach still grows evenly from `search_start_m` to `search_full_m`;
-- only the time it takes changes, and it is now counted in SECONDS, because
-- a setting is a whole number and 2.5 minutes is not one:
--   * `search_full_seconds` (150; the office may set 60 to 1,800 in Settings)
--     replaces `search_full_minutes`, which nothing reads any more and the
--     office can no longer change (its row stays, so older migrations still
--     run);
--   * `reach_at()` and `job_search()` read it, so the technicians the job
--     reaches, `widen_reach()`'s notifications and the countdown on her
--     waiting screen (`full_at`) all follow the same number.
-- Safe to run twice.

BEGIN;

INSERT INTO public.settings (key, value, unit, meaning) VALUES
  ('search_full_seconds', 150, 'count', 'Seconds for the search to grow evenly from search_start_m to search_full_m (all of Islamabad).')
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.setting_limits (key, lo, hi) VALUES ('search_full_seconds', 60, 1800)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;
DELETE FROM public.setting_limits WHERE key = 'search_full_minutes';

/** The metres a job reaches at a moment: search_start_m at its announcement, growing evenly to search_full_m over search_full_seconds. */
CREATE OR REPLACE FUNCTION public.reach_at(p_job uuid, p_at timestamptz)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN public.setting('search_full_seconds') <= 0 THEN public.setting('search_full_m')::integer
         ELSE least(public.setting('search_full_m'),
                    public.setting('search_start_m')
                    + (public.setting('search_full_m') - public.setting('search_start_m'))
                      * greatest(0, extract(epoch FROM p_at - coalesce(j.announced_at, j.created_at)))
                      / public.setting('search_full_seconds'))::integer END
  FROM public.jobs j WHERE j.id = p_job;
$$;

/** Her waiting screen: the search, and the technicians near her (as 20261206000000_as_the_mocks, timed in seconds). */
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
  )
  SELECT jsonb_build_object(
    'reach_m', public.reach_at(j.id, now()),
    'start_m', public.setting('search_start_m'),
    'full_m', public.setting('search_full_m'),
    'full', public.reach_at(j.id, now()) >= public.setting('search_full_m'),
    'announced_at', coalesce(j.announced_at, j.created_at),
    'full_at', coalesce(j.announced_at, j.created_at) + make_interval(secs => public.setting('search_full_seconds')),
    'nudge_at', coalesce(j.announced_at, j.created_at) + make_interval(mins => public.setting('nudge_today_minutes')::integer),
    'seen', (SELECT count(*) FROM public.job_views v WHERE v.job_id = j.id),
    'letters', coalesce((SELECT jsonb_agg(x.l ORDER BY x.first_at DESC) FROM (
                  SELECT upper(left(coalesce(nullif(btrim(p.first_name), ''), split_part(r.full_name, ' ', 1)), 1)) AS l, v.first_at
                  FROM public.job_views v JOIN public.pros r ON r.id = v.pro_id LEFT JOIN public.profiles p ON p.id = v.pro_id
                  WHERE v.job_id = j.id ORDER BY v.first_at DESC LIMIT 4) x), '[]'::jsonb),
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

REVOKE ALL ON FUNCTION public.reach_at(uuid, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.job_search(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.job_search(uuid) TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('20261222000000_search_seconds')
ON CONFLICT (name) DO NOTHING;

COMMIT;
