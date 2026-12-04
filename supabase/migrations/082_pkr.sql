-- =============================================================================
--  Money is written "PKR2,800", not "Rs 2,800" (A178, the owner, 4 December 2026)
-- =============================================================================
--
--  The owner, beside a screenshot of inDrive's offers ("PKR750"): "you have
--  used the Rs which is wrong and we have to use PKR like indrive is using",
--  and then: "this issue of rs should be fixed the in the entire app?"
--
--  The app's screens take the word from one place (CURRENCY and rupees() in
--  packages/shared). This file does the same for everything the DATABASE
--  writes: notifications, refusals, the office's settings list and one quiz
--  answer.
--
--   1. rs(): the one place a notification or a sentence gets its money from.
--      It now writes "PKR5,500": "PKR", then the figure, no space, as inDrive.
--   2. refuse(): a few refusals type their figure themselves ("The lowest
--      offer is Rs 1,000", "At most Rs 2,200 for this job", "Raise it by Rs
--      200, Rs 500 or Rs 1,000"). They live inside post_job(), make_offer()
--      and raise_price(), which are long and are redefined by many files.
--      Rather than copy those three again, the one function every refusal
--      passes through now writes "Rs" and a figure as "PKR" and the figure.
--      So an older file run again by itself cannot bring "Rs" back either.
--   3. The settings' own explanations and the rules quiz's "Rs 1,000" answer.
--
--  Nothing about money itself changes: every amount is still whole paisa.
--  What a person typed (a message, a note, a reason) is left as they wrote it.
--
--  Safe to run twice.
-- =============================================================================

BEGIN;

/** PKR5,500 from 550000 paisa. The same words as rupees() in packages/shared. */
CREATE OR REPLACE FUNCTION public.rs(p_paisa bigint)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT 'PKR' || to_char(p_paisa / 100, 'FM999,999,999');
$$;
REVOKE ALL ON FUNCTION public.rs(bigint) FROM PUBLIC, anon, authenticated;

/**
 * A refusal the app can put beside the right box. Money in it is always
 * written "PKR" then the figure (A178), whichever function typed it.
 */
CREATE OR REPLACE FUNCTION public.refuse(p_why text, p_field text DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT jsonb_build_object('ok', false, 'why', regexp_replace(p_why, '\mRs (\d)', 'PKR\1', 'g'), 'field', p_field);
$$;
REVOKE ALL ON FUNCTION public.refuse(text, text) FROM PUBLIC, anon, authenticated;

-- What the office's Settings page says under each number.
UPDATE public.settings
SET meaning = regexp_replace(meaning, '\mRs (\d)', 'PKR\1', 'g')
WHERE meaning ~ '\mRs \d';

-- The rules quiz: one wrong answer names an amount. (The key stays the same.)
UPDATE public.quiz_questions
SET options = replace(options::text, '"Rs 1,000"', '"PKR1,000"')::jsonb
WHERE qkey = 'rules:fee' AND options::text LIKE '%"Rs 1,000"%';


INSERT INTO public.applied_migrations (name)
VALUES ('082_pkr')
ON CONFLICT (name) DO NOTHING;

COMMIT;
