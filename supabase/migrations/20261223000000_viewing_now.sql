-- Who is looking at her job right now (A147, the owner, 29 November 2026:
-- the waiting screen done the inDrive way, from the mock video he approved).
--
-- Her waiting screen now says two different things in turn, as inDrive does:
--   * "3 technicians are viewing your job": technicians who have the job's
--     page open on their phone at this moment. This number goes up and down.
--   * "9 technicians have seen your job": everyone who has ever opened it
--     (job_views, unchanged).
--
-- How "right now" is known, with no new table and no new permission:
--   * `job_views.last_at`: the last time he had the job open. The request
--     page already asks the database every 15 seconds while it is in front;
--     it now calls `pro_saw_job()` each time, which keeps `first_at` as it
--     was and moves `last_at` to now.
--   * `viewing_seconds` (40): a view counts as "now" for this long after his
--     phone last said so (two missed asks and he is gone). The office may set
--     20 to 120.
--   * `job_search()` gives `viewing` and `viewing_letters` (first letters,
--     at most four, the most recent first): only technicians who may still
--     see the job (`pro_may_see_as()`), so a man who was declined, blocked
--     or paused drops out at once. Never a name, a face or a place.
--
-- Safe to run twice.

BEGIN;

ALTER TABLE public.job_views ADD COLUMN IF NOT EXISTS last_at timestamptz;
UPDATE public.job_views SET last_at = first_at WHERE last_at IS NULL;
ALTER TABLE public.job_views ALTER COLUMN last_at SET DEFAULT now();
ALTER TABLE public.job_views ALTER COLUMN last_at SET NOT NULL;

INSERT INTO public.settings (key, value, unit, meaning) VALUES
  ('viewing_seconds', 40, 'count', 'Seconds a technician counts as viewing her job after his phone last said it was open.')
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.setting_limits (key, lo, hi) VALUES ('viewing_seconds', 20, 120)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;

/** He has the job open: counted once in `seen`, and as viewing for `viewing_seconds`. Only a job he may see. */
CREATE OR REPLACE FUNCTION public.pro_saw_job(p_job uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.pro_may_see_as(p_job, auth.uid()) THEN
    RETURN public.refuse('This job is not open to you.');
  END IF;
  INSERT INTO public.job_views (job_id, pro_id, first_at, last_at) VALUES (p_job, auth.uid(), now(), now())
  ON CONFLICT (job_id, pro_id) DO UPDATE SET last_at = now();
  RETURN jsonb_build_object('ok', true);
END;
$$;

/** Her waiting screen: the search, the technicians near her, and who is viewing her job now (as 20261222000000_search_seconds, with `viewing`). */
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
    'nudge_at', coalesce(j.announced_at, j.created_at) + make_interval(mins => public.setting('nudge_today_minutes')::integer),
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

REVOKE ALL ON FUNCTION public.pro_saw_job(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pro_saw_job(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.job_search(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.job_search(uuid) TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('20261223000000_viewing_now')
ON CONFLICT (name) DO NOTHING;

COMMIT;
