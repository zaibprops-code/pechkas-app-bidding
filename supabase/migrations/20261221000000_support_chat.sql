-- Support as a real conversation, with photos, voice notes and videos (the
-- owner's decision A141, 28 November 2026, after comparing Pechkas' message
-- box with another app's: a clip for attachments, a microphone, send).
--
-- Each report or message to Pechkas Support (a `problems` row) is now a
-- conversation:
--   * the first message keeps its words in `problems.body` and gains
--     `problems.media`;
--   * everything after it is a row in `support_messages`: the person's
--     replies and every answer from Support, in order;
--   * `problems.answer` still holds Support's latest answer, so older copies
--     of the app and every existing screen keep working.
--
-- A message may carry up to 3 photos, one voice note (up to a minute) and one
-- video (up to 20 seconds), in the person's own folder of the private
-- `job-media` bucket, really uploaded and never sent twice
-- (`support_media_why()`). Storage's rules already let only the person and
-- Pechkas Support read that folder; a technician never sees these files.
--   write_to_support(job, text, media)  a new conversation (write_to_office()
--                                       is the same with no media, for older
--                                       copies)
--   support_reply(id, text, media)      the person writes again in their own
--                                       conversation while it is open, or
--                                       answers a message Support wrote first
--                                       (which reopens it)
--   support_thread(id)                  the whole conversation, for the person
--   admin_answer_problem(id, answer)    now adds Support's answer to the
--                                       conversation instead of replacing it
--   admin_problems()                    carries the whole conversation
--   forget_support_messages()           deleting an account deletes its
--                                       conversations about no job
-- Notifications are unchanged: Support is told who wrote and the job number;
-- the person is told only that Support answered. Never the words.
--
-- Safe to run twice.

BEGIN;

ALTER TABLE public.problems ADD COLUMN IF NOT EXISTS media jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.problems DROP CONSTRAINT IF EXISTS problems_media_array;
ALTER TABLE public.problems ADD CONSTRAINT problems_media_array CHECK (jsonb_typeof(media) = 'array');

CREATE TABLE IF NOT EXISTS public.support_messages (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id   uuid NOT NULL REFERENCES public.problems(id) ON DELETE CASCADE,
  from_support boolean NOT NULL,
  staff_name   text,
  body         text CHECK (body IS NULL OR length(body) <= 500),
  media        jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(media) = 'array'),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (body IS NOT NULL OR jsonb_array_length(media) > 0)
);
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.support_messages FROM anon, authenticated;
CREATE INDEX IF NOT EXISTS support_messages_thread ON public.support_messages (problem_id, created_at);

-- Support's answers so far become the first answer in each conversation.
INSERT INTO public.support_messages (problem_id, from_support, staff_name, body, created_at)
SELECT pr.id, true, pr.answered_by_name, pr.answer, coalesce(pr.answered_at, pr.created_at)
FROM public.problems pr
WHERE pr.answer IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.support_messages s WHERE s.problem_id = pr.id AND s.from_support);

/**
 * Why a message's files cannot be sent, or NULL when they can: each one in
 * the sender's own folder, really uploaded, never sent before; at most 3
 * photos, one voice note (a minute) and one video (20 seconds).
 */
CREATE OR REPLACE FUNCTION public.support_media_why(p_media jsonb)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_item  jsonb;
  v_path  text;
  v_kind  text;
  v_secs  numeric;
  v_photo integer := 0;
  v_voice integer := 0;
  v_video integer := 0;
BEGIN
  IF p_media IS NULL THEN
    RETURN NULL;
  END IF;
  IF jsonb_typeof(p_media) <> 'array' THEN
    RETURN 'A file did not finish uploading. Try again.';
  END IF;
  FOR v_item IN SELECT jsonb_array_elements(p_media) LOOP
    v_path := v_item ->> 'path';
    v_kind := v_item ->> 'kind';
    v_secs := CASE WHEN jsonb_typeof(v_item -> 'seconds') = 'number' THEN (v_item ->> 'seconds')::numeric END;
    IF v_path IS NULL OR v_kind IS NULL OR v_kind NOT IN ('photo', 'voice', 'video') THEN
      RETURN 'A file did not finish uploading. Try again.';
    END IF;
    IF split_part(v_path, '/', 1) <> auth.uid()::text OR v_path ~ '\.\.'
       OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'job-media' AND o.name = v_path) THEN
      RETURN 'A file did not finish uploading. Try again.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.job_photos p WHERE p.path = v_path)
       OR EXISTS (SELECT 1 FROM public.job_media m WHERE m.path = v_path)
       OR EXISTS (SELECT 1 FROM public.problems pr WHERE pr.media @> jsonb_build_array(jsonb_build_object('path', v_path)))
       OR EXISTS (SELECT 1 FROM public.support_messages s WHERE s.media @> jsonb_build_array(jsonb_build_object('path', v_path))) THEN
      RETURN 'That file has been sent already.';
    END IF;
    IF v_kind = 'photo' THEN v_photo := v_photo + 1; END IF;
    IF v_kind = 'voice' THEN
      v_voice := v_voice + 1;
      IF v_secs IS NOT NULL AND v_secs > 62 THEN
        RETURN 'A voice note can be a minute at most.';
      END IF;
    END IF;
    IF v_kind = 'video' THEN
      v_video := v_video + 1;
      IF v_secs IS NOT NULL AND v_secs > 22 THEN
        RETURN 'A video can be 20 seconds at most.';
      END IF;
    END IF;
  END LOOP;
  IF v_photo > 3 THEN
    RETURN 'At most 3 photos in one message.';
  END IF;
  IF v_voice > 1 THEN
    RETURN 'One voice note in one message.';
  END IF;
  IF v_video > 1 THEN
    RETURN 'One video in one message.';
  END IF;
  RETURN NULL;
END;
$$;

/** The files of a message as they are kept: path, kind and seconds only. */
CREATE OR REPLACE FUNCTION public.support_media_clean(p_media jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'path', m ->> 'path', 'kind', m ->> 'kind',
      'seconds', CASE WHEN jsonb_typeof(m -> 'seconds') = 'number' THEN round((m ->> 'seconds')::numeric) END)), '[]'::jsonb)
  FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_media) = 'array' THEN p_media ELSE '[]'::jsonb END) m;
$$;

/** A new conversation with Pechkas Support, with words, files or both. */
CREATE OR REPLACE FUNCTION public.write_to_support(p_job uuid, p_text text, p_media jsonb DEFAULT '[]'::jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_text  text := nullif(btrim(coalesce(p_text, '')), '');
  v_media jsonb := public.support_media_clean(coalesce(p_media, '[]'::jsonb));
  v_files boolean;
  v_why   text;
  v_side  text;
  v_job   public.jobs%ROWTYPE;
  v_id    uuid;
  v_name  text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN public.refuse('Sign in first.');
  END IF;
  v_side := public.office_side(auth.uid(), p_job);
  IF v_side IS NULL THEN
    RETURN public.refuse(CASE WHEN p_job IS NULL THEN 'Finish setting up your account first.' ELSE 'That is not one of your jobs.' END, 'job');
  END IF;
  v_files := jsonb_array_length(v_media) > 0;
  IF NOT v_files AND (v_text IS NULL OR length(v_text) < 5) THEN
    RETURN public.refuse('Write what you need in a few words, or add a photo or a voice note.', 'text');
  END IF;
  IF v_text IS NOT NULL AND length(v_text) > 500 THEN
    RETURN public.refuse('Keep it to 500 letters.', 'text');
  END IF;
  IF v_text IS NOT NULL AND public.looks_like_cnic(v_text) THEN
    RETURN public.refuse('Never write a CNIC number here.', 'text');
  END IF;
  v_why := public.support_media_why(v_media);
  IF v_why IS NOT NULL THEN
    RETURN public.refuse(v_why, 'media');
  END IF;
  -- A person writes; a flood is not a conversation. Pechkas Support answers each one.
  IF (SELECT count(*) FROM public.problems WHERE from_id = auth.uid() AND kind = 'message' AND created_at > now() - interval '1 day') >= 10 THEN
    RETURN public.refuse('You have written 10 times today. Pechkas Support answers each message here; please wait for it.', 'text');
  END IF;

  INSERT INTO public.problems (job_id, from_id, side, kind, body, media)
  VALUES (p_job, auth.uid(), v_side, 'message', v_text, v_media)
  RETURNING id INTO v_id;
  v_name := CASE WHEN v_side = 'pro' THEN 'the technician ' || coalesce((SELECT split_part(r.full_name, ' ', 1) FROM public.pros r WHERE r.id = auth.uid()), '')
                 ELSE 'the customer ' || coalesce((SELECT p.first_name FROM public.profiles p WHERE p.id = auth.uid()), '') END;
  IF p_job IS NOT NULL THEN
    SELECT * INTO v_job FROM public.jobs WHERE id = p_job;
    PERFORM public.log_job(p_job, 'office_message', jsonb_build_object('side', v_side));
  END IF;
  -- Who wrote and the job number, never the words.
  PERFORM public.tell_office('office_message', p_job, jsonb_build_object(
    'who', btrim(v_name), 'about', CASE WHEN p_job IS NOT NULL THEN ' about ' || v_job.ref ELSE '' END));
  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

/** Older copies of the app: words only. */
CREATE OR REPLACE FUNCTION public.write_to_office(p_job uuid, p_text text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.write_to_support(p_job, p_text, '[]'::jsonb);
$$;

/**
 * The person writes again in their own conversation: while it is open, or
 * in answer to a message Support wrote first, which opens it again.
 */
CREATE OR REPLACE FUNCTION public.support_reply(p_id uuid, p_text text, p_media jsonb DEFAULT '[]'::jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_text  text := nullif(btrim(coalesce(p_text, '')), '');
  v_media jsonb := public.support_media_clean(coalesce(p_media, '[]'::jsonb));
  v_why   text;
  v_row   public.problems%ROWTYPE;
  v_job   public.jobs%ROWTYPE;
  v_name  text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN public.refuse('Sign in first.');
  END IF;
  SELECT * INTO v_row FROM public.problems WHERE id = p_id FOR UPDATE;
  IF v_row.id IS NULL OR v_row.from_id IS DISTINCT FROM auth.uid() THEN
    RETURN public.refuse('That conversation is not yours.');
  END IF;
  IF v_row.status = 'closed' AND v_row.kind <> 'office' THEN
    RETURN public.refuse('Pechkas Support has closed this conversation. To ask something new, open Help and tap Message Support.', 'text');
  END IF;
  IF v_text IS NULL AND jsonb_array_length(v_media) = 0 THEN
    RETURN public.refuse('Write something, or add a photo or a voice note.', 'text');
  END IF;
  IF v_text IS NOT NULL AND length(v_text) > 500 THEN
    RETURN public.refuse('Keep it to 500 letters.', 'text');
  END IF;
  IF v_text IS NOT NULL AND public.looks_like_cnic(v_text) THEN
    RETURN public.refuse('Never write a CNIC number here.', 'text');
  END IF;
  v_why := public.support_media_why(v_media);
  IF v_why IS NOT NULL THEN
    RETURN public.refuse(v_why, 'media');
  END IF;
  IF (SELECT count(*) FROM public.support_messages s JOIN public.problems pr ON pr.id = s.problem_id
      WHERE pr.from_id = auth.uid() AND NOT s.from_support AND s.created_at > now() - interval '1 day') >= 40 THEN
    RETURN public.refuse('You have written 40 times today. Pechkas Support answers here; please wait for it.', 'text');
  END IF;

  INSERT INTO public.support_messages (problem_id, from_support, body, media)
  VALUES (v_row.id, false, v_text, v_media);
  IF v_row.status = 'closed' THEN
    UPDATE public.problems SET status = 'open', closed_at = NULL, closed_by_name = NULL WHERE id = v_row.id;
  END IF;
  v_name := CASE WHEN v_row.side = 'pro' THEN 'the technician ' || coalesce((SELECT split_part(r.full_name, ' ', 1) FROM public.pros r WHERE r.id = auth.uid()), '')
                 ELSE 'the customer ' || coalesce((SELECT p.first_name FROM public.profiles p WHERE p.id = auth.uid()), '') END;
  IF v_row.job_id IS NOT NULL THEN
    SELECT * INTO v_job FROM public.jobs WHERE id = v_row.job_id;
    PERFORM public.log_job(v_row.job_id, 'office_message', jsonb_build_object('side', v_row.side));
  END IF;
  -- Who wrote and the job number, never the words.
  PERFORM public.tell_office('office_message', v_row.job_id, jsonb_build_object(
    'who', btrim(v_name), 'about', CASE WHEN v_row.job_id IS NOT NULL THEN ' about ' || v_job.ref ELSE '' END));
  RETURN jsonb_build_object('ok', true);
END;
$$;

/** One conversation, for the person it belongs to: their messages and Support's, in order. */
CREATE OR REPLACE FUNCTION public.support_thread(p_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
      'id', pr.id, 'job_id', pr.job_id, 'ref', j.ref, 'title', j.title,
      'trade', coalesce((SELECT t.name FROM public.trades t WHERE t.slug = j.trade), j.trade),
      'kind', pr.kind, 'open', pr.status = 'open',
      'can_reply', pr.status = 'open' OR pr.kind = 'office',
      'messages',
        CASE WHEN pr.kind = 'office' THEN '[]'::jsonb
             ELSE jsonb_build_array(jsonb_build_object(
               'mine', true, 'kind', pr.kind,
               'body', CASE WHEN pr.kind = 'emergency' THEN NULL ELSE pr.body END,
               'media', pr.media, 'at', pr.created_at)) END
        || coalesce((SELECT jsonb_agg(jsonb_build_object(
               'mine', NOT s.from_support, 'kind', 'message', 'body', s.body, 'media', s.media, 'at', s.created_at)
             ORDER BY s.created_at, s.id)
           FROM public.support_messages s WHERE s.problem_id = pr.id), '[]'::jsonb))
  FROM public.problems pr
  LEFT JOIN public.jobs j ON j.id = pr.job_id
  WHERE auth.uid() IS NOT NULL AND pr.id = p_id AND pr.from_id = auth.uid();
$$;

/** The asker's conversations, newest activity first, with who spoke last. */
CREATE OR REPLACE FUNCTION public.my_reports(p_job uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', pr.id, 'job_id', pr.job_id, 'ref', j.ref, 'title', j.title,
      'trade', coalesce((SELECT t.name FROM public.trades t WHERE t.slug = j.trade), j.trade),
      'kind', pr.kind, 'body', CASE WHEN pr.kind IN ('emergency', 'office') THEN NULL ELSE pr.body END,
      'media', pr.media,
      'at', pr.created_at, 'open', pr.status = 'open',
      'answer', pr.answer, 'answered_at', pr.answered_at,
      'last_at', coalesce(l.at, pr.created_at),
      'last_from', CASE WHEN l.at IS NULL THEN CASE WHEN pr.kind = 'office' THEN 'support' ELSE 'me' END
                        WHEN l.from_support THEN 'support' ELSE 'me' END,
      'last_body', CASE WHEN l.at IS NULL THEN CASE WHEN pr.kind IN ('emergency', 'office') THEN pr.answer ELSE pr.body END ELSE l.body END,
      'last_media', CASE WHEN l.at IS NULL THEN pr.media ELSE l.media END,
      'can_reply', pr.status = 'open' OR pr.kind = 'office',
      'replies', coalesce(l.n, 0)
    ) ORDER BY coalesce(l.at, pr.created_at) DESC), '[]'::jsonb)
  FROM public.problems pr
  LEFT JOIN public.jobs j ON j.id = pr.job_id
  LEFT JOIN LATERAL (
    SELECT s.created_at AS at, s.from_support, s.body, s.media, (SELECT count(*) FROM public.support_messages c WHERE c.problem_id = pr.id) AS n
    FROM public.support_messages s WHERE s.problem_id = pr.id
    ORDER BY s.created_at DESC, s.id DESC LIMIT 1) l ON true
  WHERE auth.uid() IS NOT NULL
    AND pr.from_id = auth.uid()
    AND (CASE WHEN p_job IS NOT NULL THEN pr.job_id = p_job
              ELSE pr.created_at > now() - interval '90 days' OR pr.status = 'open' END);
$$;

/** Support answers in the app: a new message in the conversation; the latest is also `answer`. */
CREATE OR REPLACE FUNCTION public.admin_answer_problem(p_id uuid, p_answer text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_answer text := nullif(btrim(regexp_replace(coalesce(p_answer, ''), '[ \t]+', ' ', 'g')), '');
  v_row    public.problems%ROWTYPE;
  v_staff  text := (SELECT name FROM public.staff WHERE id = auth.uid());
BEGIN
  IF NOT public.is_staff() THEN
    RETURN public.refuse('Only Pechkas Support can do this.');
  END IF;
  IF v_answer IS NULL OR length(v_answer) < 3 THEN
    RETURN public.refuse('Write the answer they will read in the app.', 'answer');
  END IF;
  IF length(v_answer) > 500 THEN
    RETURN public.refuse('Keep the answer to 500 letters.', 'answer');
  END IF;
  IF public.looks_like_cnic(v_answer) THEN
    RETURN public.refuse('Never write a CNIC number here.', 'answer');
  END IF;
  SELECT * INTO v_row FROM public.problems WHERE id = p_id FOR UPDATE;
  IF v_row.id IS NULL THEN
    RETURN public.refuse('That report no longer exists.');
  END IF;
  IF v_row.from_id IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_row.from_id) THEN
    RETURN public.refuse('The person who sent this has deleted their account, so nobody can read an answer.');
  END IF;
  UPDATE public.problems
  SET answer = v_answer, answered_at = now(), answered_by_name = v_staff
  WHERE id = p_id;
  INSERT INTO public.support_messages (problem_id, from_support, staff_name, body)
  VALUES (p_id, true, v_staff, v_answer);
  IF v_row.job_id IS NOT NULL THEN
    PERFORM public.log_job(v_row.job_id, 'problem_answered', jsonb_build_object('by', 'office'));
  END IF;
  -- Only that Pechkas Support answered: the answer stays in the app.
  PERFORM public.tell(v_row.from_id, 'office_answer', v_row.job_id, '/office', '{}'::jsonb);
  RETURN jsonb_build_object('ok', true);
END;
$$;

/** Support writes first: a closed conversation with its words as the first answer; a reply opens it. */
CREATE OR REPLACE FUNCTION public.admin_write_to(p_job uuid, p_side text, p_user uuid, p_text text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_text  text := nullif(btrim(regexp_replace(coalesce(p_text, ''), '[ \t]+', ' ', 'g')), '');
  v_user  uuid := p_user;
  v_side  text;
  v_job   public.jobs%ROWTYPE;
  v_id    uuid;
  v_staff text := (SELECT name FROM public.staff WHERE id = auth.uid());
BEGIN
  IF NOT public.is_staff() THEN
    RETURN public.refuse('Only Pechkas Support can do this.');
  END IF;
  IF p_job IS NOT NULL THEN
    SELECT * INTO v_job FROM public.jobs WHERE id = p_job;
    IF v_job.id IS NULL THEN
      RETURN public.refuse('That job no longer exists.');
    END IF;
    IF v_user IS NULL THEN
      v_user := CASE p_side WHEN 'customer' THEN v_job.customer_id WHEN 'pro' THEN v_job.pro_id END;
    END IF;
  END IF;
  IF v_user IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_user) THEN
    RETURN public.refuse('There is nobody to write to: the account may have been deleted.');
  END IF;
  IF v_text IS NULL OR length(v_text) < 3 THEN
    RETURN public.refuse('Write what they will read in the app.', 'text');
  END IF;
  IF length(v_text) > 500 THEN
    RETURN public.refuse('Keep it to 500 letters.', 'text');
  END IF;
  IF public.looks_like_cnic(v_text) THEN
    RETURN public.refuse('Never write a CNIC number here.', 'text');
  END IF;
  v_side := coalesce(public.office_side(v_user, p_job), public.office_side(v_user, NULL), 'customer');
  INSERT INTO public.problems (job_id, from_id, side, kind, body, answer, answered_at, answered_by_name, status, closed_at, closed_by_name, office_note)
  VALUES (p_job, v_user, v_side, 'office', NULL, v_text, now(), v_staff, 'closed', now(), v_staff, 'Pechkas Support wrote first.')
  RETURNING id INTO v_id;
  INSERT INTO public.support_messages (problem_id, from_support, staff_name, body)
  VALUES (v_id, true, v_staff, v_text);
  IF p_job IS NOT NULL THEN
    PERFORM public.log_job(p_job, 'office_wrote', jsonb_build_object('side', v_side));
  END IF;
  -- That Pechkas Support wrote, never the words: they stay in the app.
  PERFORM public.tell(v_user, 'office_wrote', p_job, '/office', '{}'::jsonb);
  RETURN jsonb_build_object('ok', true);
END;
$$;

/** Everything somebody told Pechkas Support, with the whole conversation and its files. */
CREATE OR REPLACE FUNCTION public.admin_problems(p_status text DEFAULT 'open')
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN NOT public.is_staff() THEN NULL ELSE coalesce((
    SELECT jsonb_agg(x ORDER BY (x ->> 'urgent')::boolean DESC, (x ->> 'waiting')::boolean DESC, x ->> 'last_at' DESC) FROM (
      SELECT jsonb_build_object(
          'id', pr.id, 'kind', pr.kind, 'side', pr.side, 'body', pr.body, 'media', pr.media, 'lat', pr.lat, 'lng', pr.lng,
          'mistake', pr.mistake, 'status', pr.status, 'office_note', pr.office_note,
          'created_at', pr.created_at, 'closed_at', pr.closed_at, 'closed_by', pr.closed_by_name,
          'answer', pr.answer, 'answered_at', pr.answered_at, 'answered_by', pr.answered_by_name,
          'thread', coalesce((SELECT jsonb_agg(jsonb_build_object(
                'from_support', s.from_support, 'staff', s.staff_name, 'body', s.body, 'media', s.media, 'at', s.created_at)
              ORDER BY s.created_at, s.id) FROM public.support_messages s WHERE s.problem_id = pr.id), '[]'::jsonb),
          'last_at', coalesce((SELECT max(s.created_at) FROM public.support_messages s WHERE s.problem_id = pr.id), pr.created_at),
          'waiting', pr.status = 'open' AND pr.kind <> 'office' AND coalesce((
              SELECT NOT s.from_support FROM public.support_messages s WHERE s.problem_id = pr.id
              ORDER BY s.created_at DESC, s.id DESC LIMIT 1), true),
          'can_answer', pr.from_id IS NOT NULL AND EXISTS (SELECT 1 FROM auth.users fu WHERE fu.id = pr.from_id),
          'urgent', pr.kind = 'emergency' AND NOT pr.mistake AND pr.status = 'open',
          'person', jsonb_build_object(
            'name', CASE WHEN pr.side = 'pro' THEN (SELECT r2.full_name FROM public.pros r2 WHERE r2.id = pr.from_id)
                         ELSE (SELECT p2.first_name FROM public.profiles p2 WHERE p2.id = pr.from_id) END),
          'job', CASE WHEN j.id IS NOT NULL THEN jsonb_build_object('id', j.id, 'ref', j.ref, 'title', j.title, 'status', j.status, 'stage', j.stage,
                                    'address', j.house || ', ' || j.street || ', ' || j.sector,
                                    'job_lat', j.lat, 'job_lng', j.lng, 'finished_at', j.finished_at,
                                    'collect_paisa', j.collect_paisa) END,
          'customer', CASE WHEN j.id IS NOT NULL THEN jsonb_build_object('name', p.first_name) END,
          'pro', CASE WHEN j.pro_id IS NOT NULL THEN jsonb_build_object('name', r.full_name) END
        ) AS x
      FROM public.problems pr
      LEFT JOIN public.jobs j ON j.id = pr.job_id
      LEFT JOIN public.profiles p ON p.id = j.customer_id
      LEFT JOIN public.pros r ON r.id = j.pro_id
      WHERE pr.status = coalesce(p_status, 'open')
      ORDER BY pr.created_at DESC LIMIT 200) s), '[]'::jsonb) END;
$$;

/**
 * Deleting an account deletes the person's conversations with Pechkas
 * Support that were about no job, with every message in them (the privacy
 * page promises "your messages" go). Those about a job go with the job, as
 * before. Their files were in the person's own folder, which the phone
 * empties first.
 */
CREATE OR REPLACE FUNCTION public.forget_support_messages()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.problems WHERE from_id = OLD.id AND job_id IS NULL;
  RETURN OLD;
END;
$$;
DROP TRIGGER IF EXISTS profiles_forget_support ON public.profiles;
CREATE TRIGGER profiles_forget_support AFTER DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.forget_support_messages();

REVOKE ALL ON FUNCTION public.support_media_why(jsonb), public.support_media_clean(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.forget_support_messages() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.write_to_support(uuid, text, jsonb), public.support_reply(uuid, text, jsonb),
  public.support_thread(uuid), public.write_to_office(uuid, text), public.my_reports(uuid) TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('20261221000000_support_chat')
ON CONFLICT (name) DO NOTHING;

COMMIT;
