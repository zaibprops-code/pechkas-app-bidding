-- =============================================================================
--  An offer counts a short time once she is looking at it (A176, the owner,
--  4 December 2026)
-- =============================================================================
--
--  An offer waited 10 minutes, so the Choose button emptied too slowly to
--  see. Asked whether offers should wait a shorter time, the owner said: "yes
--  make it but i think its even less than 2 mintues like look at the indrive
--  timing".
--
--  A ride app can give an offer a few seconds because the passenger is always
--  looking at the screen. A repair customer often is not: she is told by a
--  notification, and a job posted at night gets its offers at 7am. An offer
--  that simply lived one minute would be dead before she opened the app. So
--  the short time starts when the offer is ON HER SCREEN:
--
--   1. offers.seen_at: when her phone first showed her this offer.
--   2. offers_seen(job): her phone calls it while her job's screen is open.
--      Every live offer she has not seen yet is marked seen, and from that
--      moment it has `offer_seconds` left (60 as built; Pechkas Support may
--      set 15 to 600), never more than it already had. It answers with the
--      seconds, the database's own time and her offers, so the phone counts
--      by the database's clock, not its own.
--   3. Until she looks, an offer waits `offer_minutes` (10) as before: an
--      older copy of the app never calls offers_seen(), and for it nothing
--      changes.
--   4. An offer that comes again, or whose price he changes, is unseen again:
--      she gets the full short time for what is new to her.
--   5. Her looking changes nothing about him: where he was and Google's
--      minutes are not asked again because she looked.
--
--  Safe to run twice.
-- =============================================================================

BEGIN;

ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS seen_at timestamptz;

INSERT INTO public.settings (key, value, unit, meaning) VALUES
  ('offer_seconds', 60, 'count', 'Seconds an offer has left once it is on the customer''s screen. Until she looks, it waits offer_minutes.')
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.setting_limits (key, lo, hi) VALUES ('offer_seconds', 15, 600)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;


-- --- Unseen again when it is new to her -----------------------------------------------------------

/**
 * An offer that becomes live again, or is given more time (he sent it again,
 * or changed its price), is one she has not seen yet. offers_seen() only ever
 * shortens an offer's time, so it never undoes its own mark.
 */
CREATE OR REPLACE FUNCTION public.offer_unseen()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'pending' AND (OLD.status <> 'pending' OR NEW.expires_at > OLD.expires_at) THEN
    NEW.seen_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.offer_unseen() FROM PUBLIC, anon, authenticated;

-- Named to run after offers_held (which may turn a night offer into a held one).
DROP TRIGGER IF EXISTS offers_unseen ON public.offers;
CREATE TRIGGER offers_unseen BEFORE UPDATE OF price_paisa, expires_at, status ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.offer_unseen();


-- --- Her looking changes nothing about him --------------------------------------------------------

/**
 * Where he was when he offered, and Google asked for his minutes (049). The
 * same as before, with one line more: being marked seen is her act, not his,
 * so nothing is read or asked again for it.
 */
CREATE OR REPLACE FUNCTION public.offer_where()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_pos public.pro_positions%ROWTYPE;
  v_job public.jobs%ROWTYPE;
BEGIN
  IF NEW.status <> 'pending' THEN
    RETURN NEW;
  END IF;
  -- A176: she has just been shown this offer. Nothing about him changed.
  IF TG_OP = 'UPDATE' AND NEW.seen_at IS NOT NULL AND NEW.seen_at IS DISTINCT FROM OLD.seen_at THEN
    RETURN NEW;
  END IF;
  -- make_offer() renews in place (INSERT … ON CONFLICT DO UPDATE): the insert
  -- that becomes an update leaves the asking to the update's own turn here.
  IF TG_OP = 'INSERT' AND EXISTS (SELECT 1 FROM public.offers WHERE job_id = NEW.job_id AND pro_id = NEW.pro_id) THEN
    RETURN NEW;
  END IF;
  SELECT * INTO v_pos FROM public.pro_positions WHERE pro_id = NEW.pro_id AND at > now() - interval '10 minutes';
  SELECT * INTO v_job FROM public.jobs WHERE id = NEW.job_id;
  IF v_pos.pro_id IS NULL OR v_job.lat IS NULL THEN
    RETURN NEW;
  END IF;
  -- Asked again only when he has moved, or the minutes are half an hour old.
  IF TG_OP = 'UPDATE' AND NEW.from_lat IS NOT NULL AND NEW.eta_at > now() - interval '30 minutes'
     AND public.distance_m(NEW.from_lat, NEW.from_lng, v_pos.lat, v_pos.lng) < 300 THEN
    RETURN NEW;
  END IF;
  NEW.from_lat := v_pos.lat;
  NEW.from_lng := v_pos.lng;
  NEW.distance_m := public.distance_m(v_pos.lat, v_pos.lng, v_job.lat, v_job.lng);
  NEW.eta_seconds := NULL;
  NEW.route_m := NULL;
  NEW.eta_at := NULL;
  PERFORM public.ask_route('offer', NEW.id, v_pos.lat, v_pos.lng, v_job.lat, v_job.lng);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.offer_where() FROM PUBLIC, anon, authenticated;


-- --- Her phone says the offers are on her screen ---------------------------------------------------

/**
 * Called by the customer's phone while her job's screen is open. Marks every
 * live offer on her own open job that she has not seen yet, and gives each
 * `offer_seconds` from now, never more than it had. Answers with the seconds,
 * the database's time and her offers (the same list as job_offers()).
 * Somebody else's job reads exactly like a job with no offers.
 */
CREATE OR REPLACE FUNCTION public.offers_seen(p_job uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_secs integer := public.setting('offer_seconds')::integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN public.refuse('Please sign in again.');
  END IF;

  UPDATE public.offers o
  SET seen_at = now(),
      expires_at = least(o.expires_at, now() + make_interval(secs => v_secs))
  FROM public.jobs j
  WHERE j.id = p_job
    AND j.customer_id = auth.uid()
    AND j.status = 'open'
    AND o.job_id = j.id
    AND o.status = 'pending'
    AND o.expires_at > now()
    AND o.seen_at IS NULL;

  RETURN jsonb_build_object(
    'ok', true,
    'seconds', v_secs,
    'now', clock_timestamp(),
    'offers', public.job_offers(p_job));
END;
$$;
REVOKE ALL ON FUNCTION public.offers_seen(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.offers_seen(uuid) TO authenticated;


INSERT INTO public.applied_migrations (name)
VALUES ('081_offer_seconds')
ON CONFLICT (name) DO NOTHING;

COMMIT;
