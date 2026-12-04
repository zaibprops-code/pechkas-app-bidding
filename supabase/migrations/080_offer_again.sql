-- =============================================================================
--  After "No thanks" he may offer again (A175, the owner, 4 December 2026)
-- =============================================================================
--
--  On his two-phone test the owner said No thanks to an offer and saw the job
--  vanish from the technician's phone: "which is wrong i think indrive does
--  not handle it this way so fix these issues". Since 014 a declined
--  technician was shut out of that job for good.
--
--   1. pro_may_see_as(): a declined offer no longer closes the job to him. He
--      keeps seeing it and may send another offer, a lower price for example.
--      One guard, so "No thanks" still means something: once she has said no
--      to the same technician `max_declines` times on one job (3 as built,
--      Pechkas Support may set 1 to 10; 1 is the old rule), that job is
--      closed to him, as before. Her other jobs always reach him.
--   2. offers.declines counts them, by trigger, whoever declines.
--   3. He is told which it is: "you may send another offer", or, the last
--      time, "you cannot offer on this job again".
--   4. decline_offer() tells her phone whether he may offer again, so her
--      screen never says the wrong thing.
--   5. An offer that comes again is a new offer to her: when one that was
--      declined, taken back, run out or passed over becomes live again, its
--      time starts again (created_at). Until now it kept the time of his very
--      first offer, so the card took the wrong place in her list and its
--      Choose button showed most of its time already used.
--
--  Safe to run twice.
-- =============================================================================

BEGIN;

-- --- How many times she has said no to him on this job ------------------------------------------

ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS declines smallint NOT NULL DEFAULT 0;

-- Offers declined under the old rule count as one. (Run again, none is left at nought.)
UPDATE public.offers SET declines = 1 WHERE status = 'declined' AND declines = 0;

INSERT INTO public.settings (key, value, unit, meaning) VALUES
  ('max_declines', 3, 'count', 'How many times a customer may say No thanks to the same technician on one job before that job closes to him. 1 closes it at the first.')
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.setting_limits (key, lo, hi) VALUES ('max_declines', 1, 10)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;

/**
 * Two things about an offer that changes, before it is written:
 *   · becoming declined is counted, whoever did it;
 *   · becoming live again, from anything that was not live, starts its time again.
 * A price changed on an offer that is still live keeps its time: it is the same offer to her.
 * (An offer made at night is held by the next trigger, and night_clock() sets its time at 7am.)
 */
CREATE OR REPLACE FUNCTION public.offer_again()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'declined' AND OLD.status IS DISTINCT FROM 'declined' THEN
    NEW.declines := OLD.declines + 1;
  END IF;
  IF NEW.status = 'pending' AND (OLD.status <> 'pending' OR OLD.expires_at <= now()) THEN
    NEW.created_at := now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.offer_again() FROM PUBLIC, anon, authenticated;

-- Named to run before offers_held and offers_where.
DROP TRIGGER IF EXISTS offers_again ON public.offers;
CREATE TRIGGER offers_again BEFORE UPDATE OF price_paisa, expires_at, status ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.offer_again();


-- --- What a technician may see: a declined offer no longer closes the job ------------------------

CREATE OR REPLACE FUNCTION public.pro_may_see_as(p_job uuid, p_pro uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.jobs j
    JOIN public.pros r ON r.id = p_pro
    WHERE j.id = p_job
      AND r.status = 'approved'
      AND (
        (j.status = 'open' AND public.within_reach(j.id, r.id)
         -- D37: his trade, its level, the trial limits and a checked job: pro_gate() is the one rule.
         AND public.pro_gate(r.id, j.trade, j.job_type_id, j.sector, j.customer_id, j.id) IS NULL
         AND (j.preferred_pro_id IS NULL OR j.preferred_pro_id = r.id OR j.preferred_until <= now())
         AND NOT EXISTS (SELECT 1 FROM public.blocks b WHERE b.customer_id = j.customer_id AND b.pro_id = r.id)
         -- A175: she said no to his offer. He may offer again, until she has said no to him
         -- max_declines times on this job; then it is closed to him.
         AND NOT EXISTS (SELECT 1 FROM public.offers o WHERE o.job_id = j.id AND o.pro_id = r.id AND o.status = 'declined'
                           AND o.declines >= public.setting('max_declines'))
         -- Paused by Pechkas Support (D11): no new jobs reach him; jobs he has go on.
         AND NOT public.pro_paused(r.id)
         -- He withdrew from this job, or she replaced him on it: it is closed to him for good.
         AND NOT EXISTS (SELECT 1 FROM public.job_assignments a WHERE a.job_id = j.id AND a.pro_id = r.id)
         -- A guarantee repair never goes to the man whose work it is redoing.
         AND NOT EXISTS (SELECT 1 FROM public.guarantee_claims c WHERE c.id = j.guarantee_of AND c.pro_id = r.id))
        OR (j.status = 'assigned' AND j.pro_id = r.id)
        -- D37: a checker who said yes, while the job is on.
        OR (j.status = 'assigned' AND EXISTS (SELECT 1 FROM public.risk_checks k
                                              WHERE k.job_id = j.id AND k.checker_id = r.id AND k.status = 'accepted'))
      )
  );
$$;


-- --- Saying no: her phone is told whether he may offer again --------------------------------------

/**
 * The customer turns down one live offer on her own open job. Refusals are
 * returned, never raised, and say nothing about anybody else's job: an
 * offer that is not hers reads exactly like one that has closed.
 * `again` is whether he may still send another offer on this job.
 */
CREATE OR REPLACE FUNCTION public.decline_offer(p_offer uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_job_id uuid;
  v_job    public.jobs%ROWTYPE;
  v_offer  public.offers%ROWTYPE;
  v_times  integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN public.refuse('Please sign in again.');
  END IF;

  SELECT job_id INTO v_job_id FROM public.offers WHERE id = p_offer;
  IF v_job_id IS NULL THEN
    RETURN public.refuse('This offer is no longer open.');
  END IF;

  -- The same lock as choose_offer(): one of the two goes first.
  SELECT * INTO v_job FROM public.jobs WHERE id = v_job_id FOR UPDATE;
  IF v_job.customer_id IS DISTINCT FROM auth.uid() THEN
    RETURN public.refuse('This offer is no longer open.');
  END IF;
  IF v_job.status <> 'open' THEN
    RETURN public.refuse('This job is no longer waiting for offers.');
  END IF;

  SELECT * INTO v_offer FROM public.offers WHERE id = p_offer FOR UPDATE;
  IF v_offer.status <> 'pending' OR v_offer.expires_at <= now() THEN
    RETURN public.refuse('This offer has already closed.');
  END IF;

  UPDATE public.offers SET status = 'declined', updated_at = now() WHERE id = p_offer
  RETURNING declines INTO v_times;

  PERFORM public.log_job(v_job.id, 'offer_declined', jsonb_build_object(
    'pro', coalesce((SELECT split_part(full_name, ' ', 1) FROM public.pros WHERE id = v_offer.pro_id), 'A technician'),
    'price_paisa', v_offer.price_paisa));

  RETURN jsonb_build_object('ok', true, 'again', v_times < public.setting('max_declines'));
END;
$$;
REVOKE ALL ON FUNCTION public.decline_offer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decline_offer(uuid) TO authenticated;


-- --- Telling him ---------------------------------------------------------------------------------

/**
 * An offer changes. Becoming live tells the customer. Being turned down
 * while it was live tells the technician why: she said no to it (and whether
 * he may send another), somebody else was chosen, or the job was called off.
 * An offer that had already run out, or that he took back himself, tells
 * nobody: he has already moved on.
 */
CREATE OR REPLACE FUNCTION public.on_offer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_job  public.jobs%ROWTYPE;
  v_vars jsonb;
BEGIN
  SELECT * INTO v_job FROM public.jobs WHERE id = NEW.job_id;
  v_vars := public.job_vars(v_job);

  IF NEW.status = 'declined' AND TG_OP = 'UPDATE' AND OLD.status = 'pending' THEN
    PERFORM public.tell(NEW.pro_id, 'declined', v_job.id, '/pro', v_vars,
                        CASE WHEN NEW.declines >= public.setting('max_declines') THEN 'declined.last' ELSE 'declined.body' END);
    RETURN NULL;
  END IF;

  IF NEW.status = 'rejected' AND TG_OP = 'UPDATE' AND OLD.status = 'pending' AND OLD.expires_at > now() THEN
    IF v_job.status = 'assigned' AND v_job.pro_id IS DISTINCT FROM NEW.pro_id THEN
      PERFORM public.tell(NEW.pro_id, 'not_chosen', v_job.id, '/pro', v_vars);
    ELSIF v_job.status = 'cancelled' THEN
      PERFORM public.tell(NEW.pro_id, 'offer_closed', v_job.id, '/pro', v_vars);
    END IF;
    RETURN NULL;
  END IF;

  IF NEW.status <> 'pending' OR v_job.status <> 'open' THEN
    RETURN NULL;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND OLD.expires_at > now() THEN
    RETURN NULL;
  END IF;

  v_vars := v_vars || jsonb_build_object(
    'price', public.rs(NEW.price_paisa),
    'pro', coalesce((SELECT split_part(full_name, ' ', 1) FROM public.pros WHERE id = NEW.pro_id), 'A technician'),
    'eta', CASE WHEN NEW.eta_minutes IS NULL THEN ''
                ELSE public.say('offer.eta', 'en', jsonb_build_object('minutes', NEW.eta_minutes)) END
  );
  PERFORM public.tell(v_job.customer_id, 'offer', v_job.id, '/jobs', v_vars,
                      CASE WHEN NEW.price_paisa = v_job.offered_paisa THEN 'offer.same' ELSE 'offer.counter' END);
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.on_offer() FROM PUBLIC, anon, authenticated;

-- (`ur` is never read; an older migration, run again, insists a technician's line has one.)
INSERT INTO public.push_words (key, sort, ur, en, who) VALUES
  ('declined.body', 46, 'The customer did not take your offer for the {trade} job in {sector}. The job is still open: you may send another offer.',
                        'The customer did not take your offer for the {trade} job in {sector}. The job is still open: you may send another offer.', 'technician'),
  ('declined.last', 47, 'The customer did not take your offer for the {trade} job in {sector}. You cannot offer on this job again. More jobs will come.',
                        'The customer did not take your offer for the {trade} job in {sector}. You cannot offer on this job again. More jobs will come.', 'technician')
ON CONFLICT (key) DO UPDATE SET ur = EXCLUDED.ur, en = EXCLUDED.en, sort = EXCLUDED.sort, who = EXCLUDED.who;


INSERT INTO public.applied_migrations (name)
VALUES ('080_offer_again')
ON CONFLICT (name) DO NOTHING;

COMMIT;
