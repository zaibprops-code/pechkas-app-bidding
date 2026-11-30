-- =============================================================================
--  Pechkas' own sound on the "new offer" notification (A158, the owner,
--  1 December 2026)
-- =============================================================================
--
--  The owner chose the offer sound "Ringing" (A157) and asked for the same
--  sound when the app is closed: "yes same sound, offers only, keep the buzz".
--
--  A phone plays a notification's sound from its notification category
--  ("channel" on Android), and a category's sound is fixed when the app
--  creates it. So the new build of the app carries the sound file and creates
--  a second category, "Offers" (id `offers`), whose sound is Ringing; this
--  migration makes the "new offer" notification, and only that one, ask for
--  it. Every other notification is exactly as before.
--
--  Safe to run before the new build is on a phone: a copy of the app that has
--  no "Offers" category shows the notification in its general category with
--  the phone's normal sound (that is expo-notifications' own rule for a
--  category it does not know), and an iPhone without the file plays its
--  default sound. Nobody misses a notification.
--
--  send_push() is the function from 20261019000000_notifications.sql, word
--  for word, with two lines changed: 'sound' and 'channelId' depend on the
--  kind. It was never redefined in between. Nothing else is touched: who is
--  told, what the words are, the log, and the rule that a notification that
--  cannot go never undoes anything.
--
--  Safe to run twice.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.send_push(
  p_user  uuid,
  p_kind  text,
  p_job   uuid,
  p_url   text,
  p_title_en text, p_body_en text,
  p_title_ur text DEFAULT NULL, p_body_ur text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_messages jsonb;
  v_phones   integer;
  v_request  bigint;
  v_problem  text;
BEGIN
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'to', t.token,
           'title', CASE WHEN t.lang = 'ur' AND p_title_ur IS NOT NULL THEN p_title_ur ELSE p_title_en END,
           'body', CASE WHEN t.lang = 'ur' AND p_body_ur IS NOT NULL THEN p_body_ur ELSE p_body_en END,
           'data', jsonb_build_object('url', p_url),
           -- A158: a new offer rings with Pechkas' own sound; everything else as the phone does.
           -- 'sound' is what an iPhone plays; 'channelId' is the category an Android phone files it under.
           'sound', CASE WHEN p_kind = 'offer' THEN 'pechkas_offer.wav' ELSE 'default' END,
           'priority', 'high',
           'channelId', CASE WHEN p_kind = 'offer' THEN 'offers' ELSE 'jobs' END,
           -- A new job is stale in half an hour; anything else keeps a day.
           'ttl', CASE WHEN p_kind = 'new_job' THEN 1800 ELSE 86400 END
         )), '[]'::jsonb),
         count(*)
  INTO v_messages, v_phones
  FROM public.push_tokens t
  WHERE t.user_id = p_user;

  IF v_phones > 0 THEN
    BEGIN
      v_request := net.http_post(
        url => 'https://exp.host/--/api/v2/push/send',
        body => v_messages,
        headers => '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb,
        timeout_milliseconds => 10000
      );
    EXCEPTION WHEN OTHERS THEN
      v_problem := left(SQLERRM, 300);
    END;
  ELSE
    v_problem := 'no phone has said yes to notifications';
  END IF;

  INSERT INTO public.push_log (kind, job_id, user_id, phones, title, body, request_id, problem)
  VALUES (p_kind, p_job, p_user, v_phones, p_title_en, p_body_en, v_request, v_problem);
EXCEPTION WHEN OTHERS THEN
  -- Even the log failing must not undo the job.
  NULL;
END;
$$;

-- Still nobody's to call: only the database's own triggers and clocks send one.
REVOKE ALL ON FUNCTION public.send_push(uuid, text, uuid, text, text, text, text, text) FROM PUBLIC, anon, authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('20261227000000_offer_sound')
ON CONFLICT (name) DO NOTHING;

COMMIT;
