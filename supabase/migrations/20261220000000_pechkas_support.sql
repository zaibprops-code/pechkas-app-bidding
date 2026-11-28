-- Pechkas Support (the owner's decision A137, 28 November 2026): Pechkas
-- has no physical office, so nothing a customer or technician reads may call
-- the people who answer them "the office". They are Pechkas Support.
--
-- The tables, functions and keys keep their names (office_jobs,
-- write_to_office, push word keys like office_answer, cancelled_by =
-- 'office'): they are names inside the database, never read by anybody. Only
-- the words change:
--   * every function whose sentences said "the office", "the Pechkas office"
--     or "the office's" is created again with those words replaced, read
--     back from the database itself (pg_get_functiondef), so no function's
--     logic is retyped here and none can drift;
--   * the notification words (push_words.en), and the copies already sent
--     (push_log, which the inbox shows for 90 days);
--   * the rules quiz's answers.
-- Every replacement says "Pechkas Support", which contains none of the
-- phrases replaced, so running this twice changes nothing the second time.
-- A migration written later that copies an old function body brings "the
-- office" back: support.test.mjs fails if it does.

BEGIN;

CREATE OR REPLACE FUNCTION pg_temp.as_support(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT replace(replace(replace(replace(replace(replace(replace(replace(replace(t,
    'the Pechkas office''s', 'Pechkas Support''s'),
    'The Pechkas office''s', 'Pechkas Support''s'),
    'the Pechkas office', 'Pechkas Support'),
    'The Pechkas office', 'Pechkas Support'),
    'Pechkas office', 'Pechkas Support'),
    'the office''s', 'Pechkas Support''s'),
    'The office''s', 'Pechkas Support''s'),
    'the office', 'Pechkas Support'),
    'The office', 'Pechkas Support');
$$;

DO $$
DECLARE
  f record;
  v_old text;
  v_new text;
BEGIN
  FOR f IN
    SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prokind = 'f'
      AND (p.prosrc LIKE '%the office%' OR p.prosrc LIKE '%The office%' OR p.prosrc LIKE '%Pechkas office%')
  LOOP
    v_old := pg_get_functiondef(f.oid);
    v_new := pg_temp.as_support(v_old);
    IF v_new <> v_old THEN
      EXECUTE v_new;
    END IF;
  END LOOP;
END $$;

UPDATE public.push_words SET en = pg_temp.as_support(en)
WHERE en IS DISTINCT FROM pg_temp.as_support(en);

UPDATE public.push_log SET title = pg_temp.as_support(title), body = pg_temp.as_support(body)
WHERE title <> pg_temp.as_support(title) OR body <> pg_temp.as_support(body);

UPDATE public.quiz_questions
SET en = pg_temp.as_support(en), options = pg_temp.as_support(options::text)::jsonb
WHERE options::text <> pg_temp.as_support(options::text) OR en <> pg_temp.as_support(en);

INSERT INTO public.applied_migrations (name)
VALUES ('20261220000000_pechkas_support')
ON CONFLICT (name) DO NOTHING;

COMMIT;
