-- =============================================================================
-- Pechkas checks a technician's CNIC itself, until there is a budget for the
-- identity company (the owner, 4 December 2026, A171).
--
--   The owner opened the identity company's account, saw that every real
--   check costs money and that its free credit is only for a work email, and
--   decided: "switch it off and I check the cards by myself until we have
--   budget for this". The company's connection (A170) stays built and off.
--
--   THIS CHANGES A RULE. Until today no picture of a CNIC ever entered
--   Pechkas. Now three pictures do (the front of the card, the back, and the
--   technician holding it beside his face), in a private bucket only the
--   owner's login can open. A CNIC NUMBER is still never typed, stored or
--   said anywhere: the tables below hold paths, a result and a reason.
--
--   1. identity_service.by_hand: the check is on, and done by the owner.
--      identity_mode() tells the app which way is on: off, hand or company.
--      admin_identity_by_hand() is the owner's switch; switching the company
--      on (admin_identity_service) switches the hand check off.
--   2. Bucket `identity-cards`. A technician may put pictures in his own
--      folder and nothing else: he cannot delete them, so a card cannot
--      vanish after he is approved. Only the owner reads and deletes.
--   3. identity_send_cards(front, back, face): his three pictures, three
--      times a day at most, one waiting at a time. Earlier pictures of his
--      are put on the list to delete.
--   4. admin_identity_cards() is the owner's list (admin_cards_of() one
--      technician's pictures, for an issue later); admin_decide_cards()
--      approves or says why not, with a reason from a fixed list (and words
--      only for "other"). The latest decision stands and every one is kept
--      in identity_decisions. The result is an identity_checks row, as the
--      company's would be, so every door that asks identity_ok() needs no
--      change; identity_line() says kind `hand` for it, which the screens
--      word "CNIC checked by Pechkas", never "identity verified".
--   5. The database cannot delete a stored file. identity_files_gone is the
--      list of pictures that must go (replaced, or their account deleted);
--      the owner's panel deletes them whenever it is open and says so
--      (admin_card_files_gone, admin_card_files_cleared).
--   6. identity_start() refuses while the hand check is on, so an older copy
--      of the app is told to update instead of opening a company's page.
--
-- Safe to run twice.
-- =============================================================================

BEGIN;

ALTER TABLE public.identity_service ADD COLUMN IF NOT EXISTS by_hand boolean NOT NULL DEFAULT false;

ALTER TABLE public.identity_checks ADD COLUMN IF NOT EXISTS by_hand boolean NOT NULL DEFAULT false;
ALTER TABLE public.identity_checks ADD COLUMN IF NOT EXISTS reason text;
ALTER TABLE public.identity_checks ADD COLUMN IF NOT EXISTS note text;
ALTER TABLE public.identity_checks ADD COLUMN IF NOT EXISTS decided_by text;
DO $$ BEGIN
  ALTER TABLE public.identity_checks ADD CONSTRAINT identity_checks_note_len CHECK (note IS NULL OR length(note) <= 200);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

/** The pictures of one check done by hand: where they are, never what they show. */
CREATE TABLE IF NOT EXISTS public.identity_cards (
  check_id uuid PRIMARY KEY REFERENCES public.identity_checks(id) ON DELETE CASCADE,
  pro_id   uuid NOT NULL REFERENCES public.pros(id) ON DELETE CASCADE,
  front    text NOT NULL,
  back     text NOT NULL,
  face     text NOT NULL,
  sent_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS identity_cards_pro ON public.identity_cards (pro_id);
ALTER TABLE public.identity_cards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.identity_cards FROM anon, authenticated;

/** Every decision the owner made, in order. The latest stands. */
CREATE TABLE IF NOT EXISTS public.identity_decisions (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  check_id uuid NOT NULL REFERENCES public.identity_checks(id) ON DELETE CASCADE,
  status   text NOT NULL CHECK (status IN ('verified', 'failed')),
  reason   text,
  note     text,
  by_name  text,
  at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS identity_decisions_check ON public.identity_decisions (check_id, at);
ALTER TABLE public.identity_decisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.identity_decisions FROM anon, authenticated;

/** Pictures that must be deleted from storage. No person: only where the file is. */
CREATE TABLE IF NOT EXISTS public.identity_files_gone (
  path  text PRIMARY KEY,
  since timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.identity_files_gone ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.identity_files_gone FROM anon, authenticated;


-- --- Where the pictures live ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('identity-cards', 'identity-cards', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

/** Storage asks these two: the rules themselves are not open to a signed-in person. */
CREATE OR REPLACE FUNCTION public.may_open_cards()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_owner();
$$;

CREATE OR REPLACE FUNCTION public.may_send_cards()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.pros r WHERE r.id = auth.uid());
$$;

REVOKE ALL ON FUNCTION public.may_open_cards(), public.may_send_cards() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.may_open_cards(), public.may_send_cards() TO authenticated;

-- A technician (somebody with an application) puts pictures in his own folder. No policy for anon, ever.
DROP POLICY IF EXISTS "identity cards: a technician uploads to his own folder" ON storage.objects;
CREATE POLICY "identity cards: a technician uploads to his own folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'identity-cards' AND (storage.foldername(name))[1] = auth.uid()::text AND public.may_send_cards());

-- He may see his own; nobody else but the owner sees any. Other staff do not.
DROP POLICY IF EXISTS "identity cards: his own, or the owner" ON storage.objects;
CREATE POLICY "identity cards: his own, or the owner" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'identity-cards' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.may_open_cards()));

-- Only the owner deletes: a technician cannot take his card away once he is approved.
DROP POLICY IF EXISTS "identity cards: only the owner deletes" ON storage.objects;
CREATE POLICY "identity cards: only the owner deletes" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'identity-cards' AND public.may_open_cards());


-- --- Which way the check is done -------------------------------------------------------------------------

/** off: no identity check. hand: Pechkas looks at his CNIC photos. company: the identity company's page. */
CREATE OR REPLACE FUNCTION public.identity_mode()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce((SELECT CASE WHEN NOT s.is_on THEN 'off' WHEN s.by_hand THEN 'hand' ELSE 'company' END
                   FROM public.identity_service s WHERE s.id = 1), 'off');
$$;

/** The reasons the owner may give for "not approved". The app has a sentence for each (words.ts). */
CREATE OR REPLACE FUNCTION public.card_reasons()
RETURNS text[]
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT ARRAY['blurry', 'cut_off', 'copy', 'not_cnic', 'back_missing', 'face_unclear', 'face_differs', 'name_differs', 'expired', 'other'];
$$;

/** The owner's switch: Pechkas checks CNIC photos itself, or not. */
CREATE OR REPLACE FUNCTION public.admin_identity_by_hand(p_on boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_s  public.identity_service;
  v_on boolean := coalesce(p_on, false);
BEGIN
  IF NOT public.is_owner() THEN
    RETURN public.refuse('Only the owner can switch the CNIC check on or off.');
  END IF;
  SELECT * INTO v_s FROM public.identity_service WHERE id = 1 FOR UPDATE;
  IF v_s.is_on AND NOT v_s.by_hand AND v_on THEN
    RETURN public.refuse('The identity company is switched on. Switch it off first.');
  END IF;
  IF v_s.is_on AND NOT v_s.by_hand AND NOT v_on THEN
    RETURN jsonb_build_object('ok', true);
  END IF;
  UPDATE public.identity_service
  SET is_on = v_on, by_hand = v_on, service = CASE WHEN v_on THEN 'Pechkas' ELSE service END,
      live_since = CASE WHEN v_on THEN coalesce(live_since, now()) ELSE live_since END,
      changed_at = now(), changed_by = (SELECT name FROM public.staff WHERE id = auth.uid())
  WHERE id = 1;
  INSERT INTO public.setting_changes (key, old_value, new_value, by_id, by_name)
  VALUES ('identity_by_hand', CASE WHEN v_s.is_on AND v_s.by_hand THEN 1 ELSE 0 END, CASE WHEN v_on THEN 1 ELSE 0 END,
          auth.uid(), (SELECT name FROM public.staff WHERE id = auth.uid()));
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Switching the identity company on or off ends the hand check: one way at a time.
CREATE OR REPLACE FUNCTION public.admin_identity_service(p_on boolean, p_service text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_s   public.identity_service;
  v_svc text := nullif(btrim(coalesce(p_service, '')), '');
BEGIN
  IF NOT public.is_owner() THEN
    RETURN public.refuse('Only the owner can switch the identity service on or off.');
  END IF;
  SELECT * INTO v_s FROM public.identity_service WHERE id = 1 FOR UPDATE;
  IF coalesce(p_on, false) AND coalesce(v_svc, CASE WHEN v_s.by_hand THEN NULL ELSE v_s.service END) IS NULL THEN
    RETURN public.refuse('Write the name of the identity service.', 'service');
  END IF;
  UPDATE public.identity_service
  SET is_on = coalesce(p_on, false), by_hand = false, service = coalesce(v_svc, service),
      live_since = CASE WHEN coalesce(p_on, false) THEN coalesce(live_since, now()) ELSE live_since END,
      changed_at = now(), changed_by = (SELECT name FROM public.staff WHERE id = auth.uid())
  WHERE id = 1;
  INSERT INTO public.setting_changes (key, old_value, new_value, by_id, by_name)
  VALUES ('identity_service', CASE WHEN v_s.is_on AND NOT v_s.by_hand THEN 1 ELSE 0 END, CASE WHEN coalesce(p_on, false) THEN 1 ELSE 0 END,
          auth.uid(), (SELECT name FROM public.staff WHERE id = auth.uid()));
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- The company's page is not the way while Pechkas checks the photos itself: an older copy is told to update.
CREATE OR REPLACE FUNCTION public.identity_start()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_s  public.identity_service;
  v_id uuid;
BEGIN
  SELECT * INTO v_s FROM public.identity_service WHERE id = 1;
  IF NOT v_s.is_on THEN
    RETURN public.refuse('Identity checks are not available yet.');
  END IF;
  IF v_s.by_hand THEN
    RETURN public.refuse('Pechkas now checks your CNIC from photos you take in the app. Update the app, then send them from your application.', 'update');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.pros WHERE id = auth.uid() AND status IN ('applied', 'approved')) THEN
    RETURN public.refuse('Apply as a technician first.');
  END IF;
  IF EXISTS (SELECT 1 FROM public.identity_checks c WHERE c.pro_id = auth.uid() AND c.status = 'verified') THEN
    RETURN public.refuse('Your identity is verified already.');
  END IF;
  -- Every opening of the service's page can cost Pechkas a paid check, so three a day at most.
  -- The opening is recorded before the answer, so the count survives (a refusal, not a raise).
  IF (SELECT count(*) FROM public.identity_opens o WHERE o.pro_id = auth.uid() AND o.at > now() - interval '1 day') >= 3 THEN
    RETURN public.refuse('You have opened the identity check three times today. Try again tomorrow.', 'tries');
  END IF;
  INSERT INTO public.identity_opens (pro_id) VALUES (auth.uid());
  SELECT c.id INTO v_id FROM public.identity_checks c
  WHERE c.pro_id = auth.uid() AND c.status = 'pending' AND NOT c.by_hand AND c.started_at > now() - interval '1 day'
  ORDER BY c.started_at DESC LIMIT 1;
  IF v_id IS NULL THEN
    INSERT INTO public.identity_checks (pro_id, service) VALUES (auth.uid(), v_s.service) RETURNING id INTO v_id;
  END IF;
  RETURN jsonb_build_object('ok', true, 'check_id', v_id, 'service', v_s.service);
END;
$$;

/** What may truthfully be said about who he is. "verified" only for the company's check; `hand` is Pechkas' own look at his card. */
CREATE OR REPLACE FUNCTION public.identity_line(p_pro uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.identity_checks c WHERE c.pro_id = p_pro AND c.status = 'verified' AND NOT c.by_hand)
      THEN jsonb_build_object('kind', 'verified', 'on',
             (SELECT public.pk_day(max(c.decided_at)) FROM public.identity_checks c WHERE c.pro_id = p_pro AND c.status = 'verified' AND NOT c.by_hand))
    WHEN EXISTS (SELECT 1 FROM public.identity_checks c WHERE c.pro_id = p_pro AND c.status = 'verified' AND c.by_hand)
      THEN jsonb_build_object('kind', 'hand', 'on',
             (SELECT public.pk_day(max(c.decided_at)) FROM public.identity_checks c WHERE c.pro_id = p_pro AND c.status = 'verified' AND c.by_hand))
    WHEN public.identity_ok(p_pro)
      THEN jsonb_build_object('kind', 'staff', 'on', (SELECT r.identity_seen_on FROM public.pros r WHERE r.id = p_pro))
    WHEN EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p_pro AND coalesce(u.phone, '') <> '')
      THEN jsonb_build_object('kind', 'phone')
    ELSE jsonb_build_object('kind', 'none') END;
$$;


-- --- The technician sends his pictures -------------------------------------------------------------------

/** Is this a picture of his own, really in the cards bucket, and never sent before? */
CREATE OR REPLACE FUNCTION public.fresh_card(p_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_path IS NOT NULL AND split_part(p_path, '/', 1) = auth.uid()::text AND p_path !~ '\.\.'
     AND EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'identity-cards' AND o.name = p_path)
     AND NOT EXISTS (SELECT 1 FROM public.identity_cards k WHERE p_path IN (k.front, k.back, k.face))
     AND NOT EXISTS (SELECT 1 FROM public.identity_files_gone g WHERE g.path = p_path);
$$;

/** Every picture in one account's folder goes on the list to delete, except the ones named. */
CREATE OR REPLACE FUNCTION public.cards_to_delete(p_pro uuid, p_keep text[] DEFAULT '{}')
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.identity_files_gone (path)
  SELECT o.name FROM storage.objects o
  WHERE o.bucket_id = 'identity-cards' AND split_part(o.name, '/', 1) = p_pro::text AND o.name <> ALL (coalesce(p_keep, '{}'))
  ON CONFLICT (path) DO NOTHING;
$$;

CREATE OR REPLACE FUNCTION public.identity_send_cards(p_front text, p_back text, p_face text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_id uuid;
BEGIN
  IF public.identity_mode() <> 'hand' THEN
    RETURN public.refuse('Pechkas is not checking CNIC photos at the moment.');
  END IF;
  -- One at a time for one man: his row is the lock.
  PERFORM 1 FROM public.pros WHERE id = v_me AND status IN ('applied', 'approved') FOR UPDATE;
  IF NOT FOUND THEN
    RETURN public.refuse('Apply as a technician first.');
  END IF;
  IF EXISTS (SELECT 1 FROM public.identity_checks c WHERE c.pro_id = v_me AND c.status = 'verified') THEN
    RETURN public.refuse('Your CNIC is checked already.');
  END IF;
  IF EXISTS (SELECT 1 FROM public.identity_checks c WHERE c.pro_id = v_me AND c.by_hand AND c.status = 'pending') THEN
    RETURN public.refuse('Pechkas is checking the photos you sent. You are told the result in the app.', 'waiting');
  END IF;
  IF (SELECT count(*) FROM public.identity_checks c WHERE c.pro_id = v_me AND c.by_hand AND c.started_at > now() - interval '1 day') >= 3 THEN
    RETURN public.refuse('You have sent your photos three times today. Try again tomorrow.', 'tries');
  END IF;
  IF p_front IS NULL OR p_back IS NULL OR p_face IS NULL OR p_front = p_back OR p_front = p_face OR p_back = p_face THEN
    RETURN public.refuse('Take all three photos: the front of your card, the back, and you holding it.', 'photos');
  END IF;
  IF NOT (public.fresh_card(p_front) AND public.fresh_card(p_back) AND public.fresh_card(p_face)) THEN
    RETURN public.refuse('One of the photos did not arrive. Take it again.', 'photos');
  END IF;
  -- His earlier pictures are no longer needed: the reason they were not approved stays on their check.
  DELETE FROM public.identity_cards WHERE pro_id = v_me;
  PERFORM public.cards_to_delete(v_me, ARRAY[p_front, p_back, p_face]);
  INSERT INTO public.identity_checks (pro_id, service, by_hand) VALUES (v_me, 'Pechkas', true) RETURNING id INTO v_id;
  INSERT INTO public.identity_cards (check_id, pro_id, front, back, face) VALUES (v_id, v_me, p_front, p_back, p_face);
  PERFORM public.tell_office('cards_waiting', NULL, '{}'::jsonb);
  RETURN jsonb_build_object('ok', true);
END;
$$;

/** His own view: which way the check is done, and where his own stands. */
CREATE OR REPLACE FUNCTION public.my_identity()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH last AS (
    SELECT c.* FROM public.identity_checks c WHERE c.pro_id = auth.uid() AND c.by_hand ORDER BY c.started_at DESC LIMIT 1
  )
  SELECT jsonb_build_object(
    'mode', public.identity_mode(),
    'state', CASE
      WHEN EXISTS (SELECT 1 FROM public.identity_checks c WHERE c.pro_id = auth.uid() AND c.status = 'verified') THEN 'checked'
      WHEN (SELECT status FROM last) = 'pending' THEN 'waiting'
      WHEN (SELECT status FROM last) = 'failed' THEN 'again'
      ELSE 'none' END,
    'reason', (SELECT reason FROM last WHERE status = 'failed'),
    'note', (SELECT note FROM last WHERE status = 'failed'),
    'sent_at', (SELECT started_at FROM last),
    'decided_at', (SELECT decided_at FROM last),
    'sends_left', greatest(0, 3 - (SELECT count(*) FROM public.identity_checks c
                                   WHERE c.pro_id = auth.uid() AND c.by_hand AND c.started_at > now() - interval '1 day'))::integer);
$$;


-- --- The owner looks and decides -------------------------------------------------------------------------

/** One check as the owner sees it. */
CREATE OR REPLACE FUNCTION public.card_view(p_check uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'id', c.id, 'pro_id', r.id, 'full_name', r.full_name, 'phone', public.phone_of(r.id),
    'phone_checked', EXISTS (SELECT 1 FROM auth.users u WHERE u.id = r.id AND coalesce(u.phone, '') <> ''),
    'trades', r.trades, 'years', r.years, 'applied_at', r.applied_at, 'pro_status', r.status,
    'profile_face', (SELECT f.path FROM public.pro_faces f WHERE f.pro_id = r.id),
    'front', k.front, 'back', k.back, 'face', k.face, 'sent_at', k.sent_at,
    'status', c.status, 'reason', c.reason, 'note', c.note, 'decided_at', c.decided_at, 'decided_by', c.decided_by,
    'sends', (SELECT count(*) FROM public.identity_checks x WHERE x.pro_id = r.id AND x.by_hand),
    'earlier', coalesce((SELECT jsonb_agg(jsonb_build_object('reason', x.reason, 'at', x.decided_at) ORDER BY x.decided_at)
                         FROM public.identity_checks x
                         WHERE x.pro_id = r.id AND x.by_hand AND x.status = 'failed' AND x.id <> c.id), '[]'::jsonb))
  FROM public.identity_checks c
  JOIN public.identity_cards k ON k.check_id = c.id
  JOIN public.pros r ON r.id = c.pro_id
  WHERE c.id = p_check;
$$;

/** The owner's page: who is waiting (oldest first), what was decided lately, and pictures still to delete. */
CREATE OR REPLACE FUNCTION public.admin_identity_cards()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_owner() THEN
    RAISE EXCEPTION 'Only the owner can open CNIC photos.' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'mode', public.identity_mode(),
    'reasons', to_jsonb(public.card_reasons()),
    'waiting', coalesce((SELECT jsonb_agg(public.card_view(c.id) ORDER BY k.sent_at)
                         FROM public.identity_checks c JOIN public.identity_cards k ON k.check_id = c.id
                         WHERE c.by_hand AND c.status = 'pending'), '[]'::jsonb),
    'decided', coalesce((SELECT jsonb_agg(public.card_view(d.id) ORDER BY d.decided_at DESC)
                         FROM (SELECT c.id, c.decided_at FROM public.identity_checks c JOIN public.identity_cards k ON k.check_id = c.id
                               WHERE c.by_hand AND c.status <> 'pending' ORDER BY c.decided_at DESC LIMIT 40) d), '[]'::jsonb),
    'files_gone', (SELECT count(*) FROM public.identity_files_gone));
END;
$$;

/** How many are waiting, for the panel's menu. Nought for anybody but the owner. */
CREATE OR REPLACE FUNCTION public.admin_cards_waiting()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN public.is_owner()
    THEN (SELECT count(*) FROM public.identity_checks c JOIN public.identity_cards k ON k.check_id = c.id
          WHERE c.by_hand AND c.status = 'pending')::integer
    ELSE 0 END;
$$;

/** One technician's pictures, for the owner, when there is an issue later: his latest check that still has them. */
CREATE OR REPLACE FUNCTION public.admin_cards_of(p_pro uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN public.is_owner()
    THEN (SELECT public.card_view(k.check_id) FROM public.identity_cards k WHERE k.pro_id = p_pro ORDER BY k.sent_at DESC LIMIT 1)
    ELSE NULL END;
$$;

/**
 * Approved, or not approved with a reason from the list. The latest decision
 * stands, while his pictures are still the ones on this check; a decision
 * the same as the last changes nothing and tells nobody twice.
 */
CREATE OR REPLACE FUNCTION public.admin_decide_cards(p_check uuid, p_ok boolean, p_reason text DEFAULT NULL, p_note text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_c      public.identity_checks;
  v_status text := CASE WHEN coalesce(p_ok, false) THEN 'verified' ELSE 'failed' END;
  v_reason text := CASE WHEN coalesce(p_ok, false) THEN NULL ELSE nullif(btrim(coalesce(p_reason, '')), '') END;
  v_note   text := CASE WHEN coalesce(p_ok, false) THEN NULL ELSE nullif(btrim(coalesce(p_note, '')), '') END;
  v_by     text;
  v_trade  text;
BEGIN
  IF NOT public.is_owner() THEN
    RETURN public.refuse('Only the owner can decide a CNIC check.');
  END IF;
  SELECT c.* INTO v_c FROM public.identity_checks c WHERE c.id = p_check AND c.by_hand FOR UPDATE;
  IF v_c.id IS NULL OR NOT EXISTS (SELECT 1 FROM public.identity_cards k WHERE k.check_id = p_check) THEN
    RETURN public.refuse('These photos are no longer waiting: he has sent new ones, or left Pechkas.');
  END IF;
  IF v_status = 'failed' THEN
    IF v_reason IS NULL OR NOT (v_reason = ANY (public.card_reasons())) THEN
      RETURN public.refuse('Choose a reason.', 'reason');
    END IF;
    IF v_reason = 'other' AND (v_note IS NULL OR length(v_note) < 5) THEN
      RETURN public.refuse('Write what he should do, in a few words.', 'note');
    END IF;
    IF v_note IS NOT NULL AND (length(v_note) > 200 OR public.looks_like_cnic(v_note)
                               OR length(regexp_replace(v_note, '[^0-9]', '', 'g')) >= 7) THEN
      RETURN public.refuse('Keep the note under 200 letters, with no card number and no phone number.', 'note');
    END IF;
  END IF;
  IF v_c.status = v_status AND v_c.reason IS NOT DISTINCT FROM v_reason AND v_c.note IS NOT DISTINCT FROM v_note THEN
    RETURN jsonb_build_object('ok', true);
  END IF;
  SELECT name INTO v_by FROM public.staff WHERE id = auth.uid();
  UPDATE public.identity_checks
  SET status = v_status, reason = v_reason, note = v_note, decided_at = now(), decided_by = v_by
  WHERE id = p_check;
  INSERT INTO public.identity_decisions (check_id, status, reason, note, by_name) VALUES (p_check, v_status, v_reason, v_note, v_by);
  IF v_status = 'verified' THEN
    FOR v_trade IN SELECT t.trade FROM public.pro_trades t WHERE t.pro_id = v_c.pro_id AND t.status = 'trial' LOOP
      PERFORM public.promote_trade(v_c.pro_id, v_trade);
    END LOOP;
  END IF;
  PERFORM public.tell(v_c.pro_id, CASE WHEN v_status = 'verified' THEN 'cards_ok' ELSE 'cards_again' END, NULL, '/pro', '{}'::jsonb);
  RETURN jsonb_build_object('ok', true);
END;
$$;


-- --- Pictures that must go -------------------------------------------------------------------------------

-- An account that is deleted takes its pictures with it: they go on the list the owner's panel empties.
CREATE OR REPLACE FUNCTION public.pro_cards_gone()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.cards_to_delete(OLD.id);
  RETURN OLD;
END;
$$;
DROP TRIGGER IF EXISTS pro_cards_gone ON public.pros;
CREATE TRIGGER pro_cards_gone BEFORE DELETE ON public.pros
  FOR EACH ROW EXECUTE FUNCTION public.pro_cards_gone();

/** The pictures the owner's panel must delete from storage now. */
CREATE OR REPLACE FUNCTION public.admin_card_files_gone()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN public.is_owner()
    THEN coalesce((SELECT array_agg(g.path) FROM (SELECT path FROM public.identity_files_gone ORDER BY since LIMIT 100) g), '{}')
    ELSE '{}'::text[] END;
$$;

/** The panel says which it deleted. A picture still in storage stays on the list. */
CREATE OR REPLACE FUNCTION public.admin_card_files_cleared(p_paths text[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_n integer;
BEGIN
  IF NOT public.is_owner() THEN
    RETURN 0;
  END IF;
  DELETE FROM public.identity_files_gone g
  WHERE g.path = ANY (coalesce(p_paths, '{}'))
    AND NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'identity-cards' AND o.name = g.path);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;


-- --- What people are told: that a result came, never why and never anything on the card -------------------
-- (A technician's line needs its old Urdu column filled: an older migration's rule, run again, checks it.)

INSERT INTO public.push_words (key, sort, ur, en, who) VALUES
  ('cards_waiting.title', 926, NULL, 'CNIC photos to check', 'office'),
  ('cards_waiting.body',  927, NULL, 'A technician has sent his CNIC photos. Open CNIC checks in the admin panel.', 'office'),
  ('cards_ok.title',      928, 'Your CNIC is checked', 'Your CNIC is checked', 'technician'),
  ('cards_ok.body',       929, 'Open the app to see what this opens.', 'Open the app to see what this opens.', 'technician'),
  ('cards_again.title',   930, 'Your CNIC photos need another try', 'Your CNIC photos need another try', 'technician'),
  ('cards_again.body',    931, 'Open the app to see why.', 'Open the app to see why.', 'technician')
ON CONFLICT (key) DO UPDATE SET sort = EXCLUDED.sort, ur = EXCLUDED.ur, en = EXCLUDED.en, who = EXCLUDED.who;


REVOKE ALL ON FUNCTION
  public.identity_mode(), public.card_reasons(), public.admin_identity_by_hand(boolean),
  public.admin_identity_service(boolean, text), public.identity_start(), public.identity_line(uuid),
  public.fresh_card(text), public.cards_to_delete(uuid, text[]), public.identity_send_cards(text, text, text),
  public.my_identity(), public.card_view(uuid), public.admin_identity_cards(), public.admin_cards_waiting(),
  public.admin_cards_of(uuid), public.admin_decide_cards(uuid, boolean, text, text), public.pro_cards_gone(),
  public.admin_card_files_gone(), public.admin_card_files_cleared(text[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.identity_mode(), public.admin_identity_by_hand(boolean), public.admin_identity_service(boolean, text),
  public.identity_start(), public.identity_send_cards(text, text, text), public.my_identity(),
  public.admin_identity_cards(), public.admin_cards_waiting(), public.admin_cards_of(uuid),
  public.admin_decide_cards(uuid, boolean, text, text),
  public.admin_card_files_gone(), public.admin_card_files_cleared(text[])
  TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('078_cnic_checked_by_pechkas')
ON CONFLICT (name) DO NOTHING;

COMMIT;
