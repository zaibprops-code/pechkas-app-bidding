-- Once she has chosen him: the inDrive way (A151, the owner, 30 November 2026, from two
-- screen recordings of inDrive and the mock video he approved).
--
-- Three things the screens need from the database:
--   1. His payment account. A technician types his JazzCash or Easypaisa number once
--      (set_pay_account(), My account); the customer sees it, with his name, only for a
--      job of hers he is doing — assigned, or done in the last day — so she can pay him
--      directly after the work. Pechkas still holds no money: this is his own account.
--   2. "I'm coming to the door": at the door (stage arrived) she taps it once; he is told
--      in a notification (coming_door, first name and job number only), and the screen
--      remembers it (jobs.coming_at).
--   3. coming_info(job): what her screen shows about him beyond my_jobs() — the offer she
--      chose (to open his profile), his jobs done and rating ("New" below
--      rating_min_count), coming_at, and his payment account when it may be shown.
--
-- Safe to run twice.

BEGIN;

ALTER TABLE public.pros ADD COLUMN IF NOT EXISTS pay_method text;
ALTER TABLE public.pros ADD COLUMN IF NOT EXISTS pay_number text;
ALTER TABLE public.pros ADD COLUMN IF NOT EXISTS pay_set_at timestamptz;
ALTER TABLE public.pros DROP CONSTRAINT IF EXISTS pros_pay_method_check;
ALTER TABLE public.pros ADD CONSTRAINT pros_pay_method_check CHECK (pay_method IS NULL OR pay_method IN ('jazzcash', 'easypaisa'));
ALTER TABLE public.pros DROP CONSTRAINT IF EXISTS pros_pay_number_check;
ALTER TABLE public.pros ADD CONSTRAINT pros_pay_number_check CHECK (pay_number IS NULL OR pay_number ~ '^923[0-9]{9}$');

ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS coming_at timestamptz;

/** His JazzCash or Easypaisa number, for customers to pay him directly. Empty takes it away. */
CREATE OR REPLACE FUNCTION public.set_pay_account(p_method text, p_number text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_number text := public.tidy_mobile(p_number);
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.pros WHERE id = auth.uid()) THEN
    RETURN public.refuse('Only a technician can set where customers pay him.');
  END IF;
  IF nullif(btrim(coalesce(p_number, '')), '') IS NULL THEN
    UPDATE public.pros SET pay_method = NULL, pay_number = NULL, pay_set_at = now() WHERE id = auth.uid();
    RETURN jsonb_build_object('ok', true, 'method', NULL, 'number', NULL);
  END IF;
  IF p_method IS NULL OR p_method NOT IN ('jazzcash', 'easypaisa') THEN
    RETURN public.refuse('Choose JazzCash or Easypaisa.', 'pay_method');
  END IF;
  IF v_number IS NULL THEN
    RETURN public.refuse('Write a Pakistani mobile number, like 0300 1234567.', 'pay_number');
  END IF;
  UPDATE public.pros SET pay_method = p_method, pay_number = v_number, pay_set_at = now() WHERE id = auth.uid();
  RETURN jsonb_build_object('ok', true, 'method', p_method, 'number', v_number);
END;
$$;

/** His own payment account, for My account. */
CREATE OR REPLACE FUNCTION public.my_pay_account()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object('method', r.pay_method, 'number', r.pay_number)
  FROM public.pros r WHERE r.id = auth.uid();
$$;

/** She is coming to the door: he is told once. Only at the door, only her own job. */
CREATE OR REPLACE FUNCTION public.customer_coming(p_job uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_job public.jobs%ROWTYPE;
BEGIN
  SELECT * INTO v_job FROM public.jobs WHERE id = p_job AND customer_id = auth.uid() FOR UPDATE;
  IF v_job.id IS NULL OR v_job.status <> 'assigned' OR v_job.pro_id IS NULL THEN
    RETURN public.refuse('This job is not waiting for you at the door.', 'job');
  END IF;
  IF v_job.stage IS DISTINCT FROM 'arrived' THEN
    RETURN public.refuse('Your technician has not arrived yet.', 'job');
  END IF;
  IF v_job.coming_at IS NULL THEN
    UPDATE public.jobs SET coming_at = now() WHERE id = p_job;
    PERFORM public.log_job(p_job, 'customer_coming', '{}'::jsonb);
    PERFORM public.tell(v_job.pro_id, 'coming_door', p_job, '/pro', public.job_vars(v_job));
  END IF;
  RETURN jsonb_build_object('ok', true, 'coming_at', coalesce(v_job.coming_at, now()));
END;
$$;

/** What her screen shows about the technician of her own job, beyond my_jobs(). */
CREATE OR REPLACE FUNCTION public.coming_info(p_job uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'offer_id', (SELECT o.id FROM public.offers o WHERE o.job_id = j.id AND o.pro_id = j.pro_id AND o.status = 'accepted' LIMIT 1),
    'jobs_done', (public.pro_rating(j.pro_id) ->> 'jobs_done')::integer,
    'rating', (public.pro_rating(j.pro_id) ->> 'avg')::numeric,
    'coming_at', j.coming_at,
    -- When he tapped Arrived, for "waiting at your door 2:14".
    'arrived_at', CASE WHEN j.status = 'assigned' AND j.stage = 'arrived' THEN j.arrived_at END,
    -- Only for the job he is doing for her, or did in the last day: she pays him after the work.
    'pay', CASE WHEN r.pay_number IS NOT NULL
                 AND (j.status = 'assigned' OR (j.status = 'done' AND j.updated_at > now() - interval '1 day'))
                THEN jsonb_build_object('method', r.pay_method, 'number', r.pay_number, 'name', r.full_name) END
  )
  FROM public.jobs j
  JOIN public.pros r ON r.id = j.pro_id
  WHERE j.id = p_job AND j.customer_id = auth.uid() AND j.status IN ('assigned', 'done', 'stopped');
$$;

-- job_chat: copied from 20261112000000_reliability.sql; the other side's number, the trade and the two times added.
CREATE OR REPLACE FUNCTION public.job_chat(p_job uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_side text := public.chat_side(p_job);
  v_job  public.jobs%ROWTYPE;
BEGIN
  IF v_side IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'why', 'This chat is closed.');
  END IF;
  SELECT * INTO v_job FROM public.jobs WHERE id = p_job;
  RETURN jsonb_build_object(
    'ok', true,
    'ref', v_job.ref,
    'side', v_side,
    'can_send', v_job.status = 'assigned',
    'other_name', CASE WHEN v_side = 'customer'
                       THEN (SELECT split_part(full_name, ' ', 1) FROM public.pros WHERE id = v_job.pro_id)
                       ELSE (SELECT first_name FROM public.profiles WHERE id = v_job.customer_id) END,
    -- A151: the other side's number while the job is on (the Call button in the chat's header),
    -- his trade, and when he set off and arrived (said in the chat as it happened).
    'other_phone', CASE WHEN v_job.status = 'assigned' THEN public.phone_of(CASE WHEN v_side = 'customer' THEN v_job.pro_id ELSE v_job.customer_id END) END,
    'trade', coalesce((SELECT t.name FROM public.trades t WHERE t.slug = v_job.trade), v_job.trade),
    'on_way_at', v_job.on_way_at,
    'arrived_at', v_job.arrived_at,
    'messages', coalesce((
      SELECT jsonb_agg(jsonb_build_object('id', m.id, 'mine', m.sender_id = auth.uid(), 'body', m.body, 'at', m.created_at) ORDER BY m.id)
      -- Only this assignment's messages: a job that came back never shows the next man what was said before.
      FROM public.job_messages m WHERE m.job_id = p_job AND m.created_at >= coalesce(v_job.assigned_at, '-infinity'::timestamptz)), '[]'::jsonb)
  );
END;
$$;

INSERT INTO public.push_words (key, sort, ur, en, who) VALUES
  ('coming_door.title', 924, '{customer} is coming to the door', '{customer} is coming to the door', 'technician'),
  ('coming_door.body',  925, '{trade}, {ref}.', '{trade}, {ref}.', 'technician')
ON CONFLICT (key) DO UPDATE SET en = excluded.en, ur = excluded.ur, who = excluded.who, sort = excluded.sort;

REVOKE ALL ON FUNCTION public.set_pay_account(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.my_pay_account() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.customer_coming(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.coming_info(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_pay_account(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_pay_account() TO authenticated;
GRANT EXECUTE ON FUNCTION public.customer_coming(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.coming_info(uuid) TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('20261225000000_coming_screens')
ON CONFLICT (name) DO NOTHING;

COMMIT;
