-- =============================================================================
--  A new technician's start, the inDrive way (A153, the owner, 30 November 2026)
-- =============================================================================
--
--  The owner chose the inDrive pattern for a technician's application and
--  asked that nothing be asked twice. Two database changes follow from it:
--
--   1. No sectors question. Jobs reach a technician by distance from where
--      he is (Part 2a), so "which sectors can you reach?" asked something
--      the app works out by itself. apply_as_pro() now accepts an empty
--      list (a list is still checked when an older copy sends one), and
--      every rule that read his sectors asks pro_covers() instead: a
--      technician with no sectors covers all of Islamabad, which is where
--      the search reaches after search_full_seconds anyway. Those rules are
--      within_reach() (only when a job has no pin, or he has no position
--      and no home area), job_preferred() (Ask again), pick_checker() and
--      type_open() (risky work), and admin_set_sector().
--   2. identity_service_on(): the form shows its third part (the identity
--      check) only when the service is on, and must know before he sends.
--   3. has_home_area(): the app asks "Is this where you usually work?" once,
--      the first time he goes online, in place of choosing sectors. It
--      needs to know whether he has one; set_home_area() is unchanged.
--
--  Nothing else changes: his name is still given once (in the form), his
--  photo is still set_my_face(), the identity check still starts after the
--  application is on record, and approval by rule still tells him with
--  'pro_ready' ("You can start taking jobs").
--
--  Safe to run twice.
-- =============================================================================

BEGIN;

-- His sectors may now be empty (no more than twenty, as before).
ALTER TABLE public.pros DROP CONSTRAINT IF EXISTS pros_sectors_check;
ALTER TABLE public.pros ADD CONSTRAINT pros_sectors_check CHECK (cardinality(sectors) <= 20);

/** The one rule for "is this sector his": no sectors means all of Islamabad. */
CREATE OR REPLACE FUNCTION public.pro_covers(p_sectors text[], p_sector text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT cardinality(coalesce(p_sectors, '{}'::text[])) = 0 OR p_sector = ANY (p_sectors);
$$;

/** Whether he has a home area yet: the app asks once, the first time he goes online. */
CREATE OR REPLACE FUNCTION public.has_home_area()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce((SELECT r.home_lat IS NOT NULL AND r.home_lng IS NOT NULL FROM public.pros r WHERE r.id = auth.uid()), false);
$$;

/** Whether the identity check is switched on: the form shows its third part only then. Says nothing else. */
CREATE OR REPLACE FUNCTION public.identity_service_on()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce((SELECT s.is_on FROM public.identity_service s WHERE s.id = 1), false);
$$;

CREATE OR REPLACE FUNCTION public.apply_as_pro(
  p_full_name text,
  p_trades    text[],
  p_years     integer,
  p_sectors   text[],
  p_about     text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me     uuid := auth.uid();
  v_name   text := btrim(coalesce(p_full_name, ''));
  v_about  text := nullif(btrim(coalesce(p_about, '')), '');
  v_trades text[] := ARRAY(SELECT DISTINCT unnest(coalesce(p_trades, '{}')));
  v_secs   text[] := ARRAY(SELECT DISTINCT unnest(coalesce(p_sectors, '{}')));
  v_status text;
BEGIN
  IF v_me IS NULL THEN
    RETURN public.refuse('Please sign in again.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_me) THEN
    RETURN public.refuse('Start by telling us your first name.', 'first_name');
  END IF;

  IF length(v_name) < 3 OR length(v_name) > 80 THEN
    RETURN public.refuse('Please write your full name, as on your ID card.', 'full_name');
  END IF;
  IF cardinality(v_trades) = 0 THEN
    RETURN public.refuse('Choose at least one kind of work.', 'trades');
  END IF;
  IF cardinality(v_trades) > 6 THEN
    RETURN public.refuse('Choose the six you are best at.', 'trades');
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(v_trades) t WHERE t NOT IN (SELECT slug FROM public.trades)) THEN
    RETURN public.refuse('One of those kinds of work is not on our list.', 'trades');
  END IF;
  IF p_years IS NULL OR p_years < 0 OR p_years > 60 THEN
    RETURN public.refuse('How many years have you done this work?', 'years');
  END IF;
  -- No sectors is allowed (A153): jobs reach him by distance. A list from an older copy is still checked.
  IF cardinality(v_secs) > 20 THEN
    RETURN public.refuse('Choose up to twenty areas.', 'sectors');
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(v_secs) s WHERE s NOT IN (SELECT name FROM public.sectors)) THEN
    RETURN public.refuse('One of those areas is not on our list.', 'sectors');
  END IF;
  IF length(coalesce(v_about, '')) > 300 THEN
    RETURN public.refuse('Please keep this under 300 letters.', 'about');
  END IF;
  IF public.looks_like_cnic(v_name) OR public.looks_like_cnic(v_about) THEN
    RETURN public.refuse('Please do not write your CNIC number here.', 'about');
  END IF;

  SELECT status INTO v_status FROM public.pros WHERE id = v_me;

  IF v_status IN ('approved', 'suspended') THEN
    RETURN public.refuse('Your details are with Pechkas. Write to Pechkas Support in the app to change them.');
  END IF;

  UPDATE public.profiles SET role = 'pro', updated_at = now() WHERE id = v_me;

  INSERT INTO public.pros AS r (id, full_name, trades, years, sectors, about)
  VALUES (v_me, v_name, v_trades, p_years, v_secs, v_about)
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    trades = EXCLUDED.trades,
    years = EXCLUDED.years,
    sectors = EXCLUDED.sectors,
    about = EXCLUDED.about,
    -- Applying again after being turned down puts him back in the queue.
    status = 'applied',
    status_reason = NULL,
    decided_at = NULL,
    decided_by = NULL,
    applied_at = CASE WHEN r.status = 'rejected' THEN now() ELSE r.applied_at END,
    updated_at = now();

  RETURN jsonb_build_object('ok', true, 'status', 'applied');
END;
$$;

CREATE OR REPLACE FUNCTION public.within_reach(p_job uuid, p_pro uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN j.lat IS NULL OR j.lng IS NULL THEN public.pro_covers(r.sectors, j.sector)
    WHEN public.reach_at(j.id, now()) >= public.setting('search_full_m') THEN true
    WHEN pt.lat IS NULL THEN public.pro_covers(r.sectors, j.sector)
    ELSE public.distance_m(pt.lat, pt.lng, j.lat, j.lng) <= public.reach_at(j.id, now())
  END
  FROM public.jobs j
  JOIN public.pros r ON r.id = p_pro
  LEFT JOIN LATERAL public.pro_point(p_pro) pt ON true
  WHERE j.id = p_job;
$$;

CREATE OR REPLACE FUNCTION public.job_preferred()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ask public.asked_for%ROWTYPE;
BEGIN
  DELETE FROM public.asked_for
  WHERE customer_id = NEW.customer_id AND trade = NEW.trade
  RETURNING * INTO v_ask;
  NEW.preferred_pro_id := NULL;
  NEW.preferred_until := NULL;
  NEW.preferred_released_at := NULL;
  IF v_ask.pro_id IS NULL OR v_ask.asked_at < now() - interval '1 hour' THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM public.pros r
             WHERE r.id = v_ask.pro_id AND r.status = 'approved' AND r.online AND r.id <> NEW.customer_id
               AND public.pro_covers(r.sectors, NEW.sector)
               AND public.pro_gate(r.id, NEW.trade, NEW.job_type_id, NEW.sector, NEW.customer_id, NULL) IS NULL
               AND NOT public.needs_check(r.id, NEW.trade, NEW.job_type_id)
               AND public.pro_owed(r.id) <= public.setting('credit_limit_paisa')
               AND NOT public.pro_paused(r.id)
               AND NOT public.pay_blocked(r.id)
               AND NOT EXISTS (SELECT 1 FROM public.blocks b WHERE b.customer_id = NEW.customer_id AND b.pro_id = r.id)) THEN
    NEW.preferred_pro_id := v_ask.pro_id;
    NEW.preferred_until := now() + make_interval(mins => public.setting('prefer_minutes')::integer);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.pick_checker(p_pro uuid, p_trade text, p_sector text, p_customer uuid, p_skip uuid[])
RETURNS uuid
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT c.id
  FROM public.pros c
  JOIN public.pro_trades t ON t.pro_id = c.id AND t.trade = p_trade AND t.status = 'approved' AND t.risky = 'unlocked'
  WHERE c.status = 'approved' AND c.id <> p_pro AND c.id IS DISTINCT FROM p_customer
    AND NOT (c.id = ANY (coalesce(p_skip, '{}'::uuid[])))
    AND public.pro_covers(c.sectors, p_sector)
    AND public.trade_level(c.id, p_trade) = 'full'
    AND NOT public.pro_paused(c.id) AND NOT public.pay_blocked(c.id)
    AND NOT EXISTS (SELECT 1 FROM public.checker_strikes s WHERE s.checker_id = c.id AND s.lifted_at IS NULL)
    AND NOT EXISTS (SELECT 1 FROM public.risk_checks k WHERE k.pro_id = p_pro AND k.checker_id = c.id)
    AND NOT EXISTS (SELECT 1 FROM public.jobs a JOIN public.jobs b ON b.customer_id = a.customer_id
                    WHERE a.pro_id = c.id AND b.pro_id = p_pro
                      AND a.status IN ('assigned', 'done', 'stopped') AND b.status IN ('assigned', 'done', 'stopped'))
    AND (p_customer IS NULL OR NOT EXISTS (SELECT 1 FROM public.blocks bl WHERE bl.customer_id = p_customer AND bl.pro_id = c.id))
  ORDER BY (SELECT count(*) FROM public.risk_checks k WHERE k.checker_id = c.id), random()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.type_open(p_trade text, p_type integer, p_sector text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT NOT public.job_type_risky(p_trade, p_type)
      OR EXISTS (SELECT 1 FROM public.pros r
                 WHERE r.status = 'approved' AND public.pro_covers(r.sectors, p_sector)
                   AND (public.trade_level(r.id, p_trade) = 'full'
                        OR EXISTS (SELECT 1 FROM public.risk_checks k WHERE k.pro_id = r.id AND k.trade = p_trade
                                   AND k.kind = 'outside' AND k.status = 'ready')));
$$;

CREATE OR REPLACE FUNCTION public.admin_set_sector(p_name text, p_live boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_live boolean;
BEGIN
  IF NOT public.is_staff() THEN
    RETURN public.refuse('Only Pechkas staff can do this.');
  END IF;
  SELECT live INTO v_live FROM public.sectors WHERE name = p_name FOR UPDATE;
  IF v_live IS NULL OR p_live IS NULL THEN
    RETURN public.refuse('There is no such sector.');
  END IF;
  IF v_live = p_live THEN
    RETURN jsonb_build_object('ok', true, 'same', true);
  END IF;
  IF p_live AND NOT EXISTS (SELECT 1 FROM public.pros r WHERE r.status = 'approved' AND public.pro_covers(r.sectors, p_name)) THEN
    RETURN public.refuse('No approved technician works in ' || p_name || ' yet. Approve somebody there first.', 'sector');
  END IF;
  UPDATE public.sectors SET live = p_live WHERE name = p_name;
  INSERT INTO public.setting_changes (key, old_value, new_value, by_id, by_name)
  VALUES ('sector:' || p_name, CASE WHEN v_live THEN 1 ELSE 0 END, CASE WHEN p_live THEN 1 ELSE 0 END,
          auth.uid(), (SELECT name FROM public.staff WHERE id = auth.uid()));
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.pro_covers(text[], text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_home_area() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_home_area() TO authenticated;
REVOKE ALL ON FUNCTION public.identity_service_on() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.identity_service_on() TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('20261226000000_technician_start')
ON CONFLICT (name) DO NOTHING;

COMMIT;
