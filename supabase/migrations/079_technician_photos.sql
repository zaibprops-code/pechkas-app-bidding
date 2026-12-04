-- =============================================================================
--  A technician is shown by his photo (A173 and A174, the owner, 4 December
--  2026)
-- =============================================================================
--
--  On his first real test the owner saw a letter in a circle beside "1
--  technician has seen your job" and asked for the man's picture instead, the
--  way a ride app shows its drivers; then: "we should never let any technician
--  be without a picture ... there should be no option of having a letter".
--
--  Until now a customer could open a technician's photo only once he had made
--  an offer on her job, or had been given it. A173 widens that, knowingly: she
--  now sees the photo of every technician who opens her job while it is still
--  looking for somebody, whether or not he offers.
--
--   1. customer_may_see_file(): also the photo of a technician who has opened
--      her job, and only while that job is open. The moment it is taken,
--      cancelled or closed, those photos close again (the man she chose stays
--      open to her, as before).
--   2. job_search(): beside the first letters it already gave, the photos of
--      the same technicians in the same order (`faces`, `viewing_faces`): a
--      path in storage, or NULL for one with no photo. Never a name. (A path
--      begins with the folder of his account, as an offer's photo always has.)
--   3. my_face(): a technician's own photo, for his own menu and Settings.
--   4. job_pro_photo(job): the photo of the technician on her own job, for the
--      chat's header. The storage rule already let her open it.
--   5. pro_set_online(): nobody goes online without a photo (A174), refused
--      with field `photo`. Going offline never needs one.
--
--  Nobody JOINS without a photo already: person_ready_why() approves nobody
--  without one (033), the form does not send without one, and a photo can be
--  replaced but never taken away. The only accounts that could lack one are
--  those approved by hand before those rules (the owner's old test accounts):
--  rule 5 is for them. A job such a man already has goes on.
--
--  Safe to run twice.
-- =============================================================================

BEGIN;

-- --- 1. Who may open a photo --------------------------------------------------------------------------

-- Copied from 033_first_jobs.sql; the last part is new.
CREATE OR REPLACE FUNCTION public.customer_may_see_file(p_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.job_photos p JOIN public.jobs j ON j.id = p.job_id
    WHERE p.path = p_name AND j.customer_id = auth.uid()
  )
  -- D37: the photo of a man offering on her open job, or given her job.
  OR EXISTS (
    SELECT 1 FROM public.pro_faces f
    WHERE f.path = p_name
      AND (EXISTS (SELECT 1 FROM public.offers o JOIN public.jobs j ON j.id = o.job_id
                   WHERE o.pro_id = f.pro_id AND j.customer_id = auth.uid() AND j.status = 'open' AND o.status = 'pending')
           OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.pro_id = f.pro_id AND j.customer_id = auth.uid())
           -- A173: or of a man who has opened her job, while it is still open.
           OR EXISTS (SELECT 1 FROM public.job_views v JOIN public.jobs j ON j.id = v.job_id
                      WHERE v.pro_id = f.pro_id AND j.customer_id = auth.uid() AND j.status = 'open'))
  );
$$;


-- --- 2. Her waiting screen: the photos of who is looking ---------------------------------------------

-- job_search: copied from 069_night_jobs.sql; `faces` and `viewing_faces` are new, each in the
-- same order as its letters.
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
    SELECT upper(left(coalesce(nullif(btrim(p.first_name), ''), split_part(r.full_name, ' ', 1)), 1)) AS l, v.last_at,
           (SELECT f.path FROM public.pro_faces f WHERE f.pro_id = v.pro_id) AS face
    FROM j
    JOIN public.job_views v ON v.job_id = j.id
    JOIN public.pros r ON r.id = v.pro_id
    LEFT JOIN public.profiles p ON p.id = v.pro_id
    WHERE j.status = 'open'
      AND v.last_at > now() - make_interval(secs => public.setting('viewing_seconds'))
      AND public.pro_may_see_as(j.id, v.pro_id)
  ),
  seen AS (
    SELECT upper(left(coalesce(nullif(btrim(p.first_name), ''), split_part(r.full_name, ' ', 1)), 1)) AS l, v.first_at,
           -- A photo only while the job is open: the storage rule opens it no longer than that.
           CASE WHEN j.status = 'open' THEN (SELECT f.path FROM public.pro_faces f WHERE f.pro_id = v.pro_id) END AS face
    FROM j
    JOIN public.job_views v ON v.job_id = j.id
    JOIN public.pros r ON r.id = v.pro_id
    LEFT JOIN public.profiles p ON p.id = v.pro_id
    ORDER BY v.first_at DESC
    LIMIT 4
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
    'letters', coalesce((SELECT jsonb_agg(x.l ORDER BY x.first_at DESC) FROM seen x), '[]'::jsonb),
    'faces', coalesce((SELECT jsonb_agg(x.face ORDER BY x.first_at DESC) FROM seen x), '[]'::jsonb),
    'viewing', (SELECT count(*) FROM viewing),
    'viewing_letters', coalesce((SELECT jsonb_agg(x.l ORDER BY x.last_at DESC) FROM (SELECT * FROM viewing ORDER BY last_at DESC LIMIT 4) x), '[]'::jsonb),
    'viewing_faces', coalesce((SELECT jsonb_agg(x.face ORDER BY x.last_at DESC) FROM (SELECT * FROM viewing ORDER BY last_at DESC LIMIT 4) x), '[]'::jsonb),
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


-- --- 3. His own photo, and the photo of the man on her job --------------------------------------------

/** A technician's own photo (its path in storage), or NULL. For his own menu and Settings. */
CREATE OR REPLACE FUNCTION public.my_face()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT f.path FROM public.pro_faces f WHERE f.pro_id = auth.uid();
$$;

/** The photo of the technician on her own job, or NULL: nobody chosen, no photo, or not her job. */
CREATE OR REPLACE FUNCTION public.job_pro_photo(p_job uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT f.path
  FROM public.jobs j JOIN public.pro_faces f ON f.pro_id = j.pro_id
  WHERE j.id = p_job AND j.customer_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.my_face(), public.job_pro_photo(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.my_face(), public.job_pro_photo(uuid) TO authenticated;


-- --- 4. Nobody goes online without a photo (A174) ----------------------------------------------------

-- Copied from 048_jobs_near_him.sql; the photo rule is new. It comes before the location rule,
-- so a man with neither is told about the photo first: the location is asked for every time.
CREATE OR REPLACE FUNCTION public.pro_set_online(p_online boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.pros WHERE id = auth.uid() AND status = 'approved') THEN
    RETURN public.refuse('Only an approved technician can go online.');
  END IF;
  IF coalesce(p_online, false)
     AND NOT EXISTS (SELECT 1 FROM public.pro_faces WHERE pro_id = auth.uid()) THEN
    RETURN public.refuse('Add your photo before you go online. Customers see who is coming to their home.', 'photo');
  END IF;
  IF coalesce(p_online, false)
     AND NOT EXISTS (SELECT 1 FROM public.pro_positions WHERE pro_id = auth.uid() AND at > now() - interval '10 minutes') THEN
    RETURN public.refuse('Pechkas needs your location to show you jobs near you. Allow location, then go online.', 'location');
  END IF;
  UPDATE public.pros SET online = coalesce(p_online, false), last_seen_at = now() WHERE id = auth.uid();
  RETURN jsonb_build_object('ok', true, 'online', coalesce(p_online, false));
END;
$$;

INSERT INTO public.applied_migrations (name)
VALUES ('079_technician_photos')
ON CONFLICT (name) DO NOTHING;

COMMIT;
