-- =============================================================================
--  073  Migrations are numbered: 001, 002, 003 … (A160, the owner, 2 December 2026)
-- =============================================================================
--
--  The owner runs every migration by hand and asked for plain numbers, so that
--  "I have run up to 72, the next is 73" is all there is to remember. Every file
--  in supabase/migrations/ is now NNN_what_it_does.sql, in the order they were
--  written. The old names began with a made-up date (20261015000000_…).
--
--  Nothing in any earlier file changed except its name. This file does the two
--  things the database itself needs:
--
--   1. public.applied_migrations (the record of what has run) is keyed by the
--      file's name, so the 72 rows take their new names. Their dates stay. A
--      database that never ran a file gets no row for it, as before.
--
--   2. public.db_version() now also says the NUMBER of the newest migration
--      that has run, which the app compares with the number it was built for.
--      Copies of the app from before this change compare the old names as
--      words, so for them `newest` keeps saying the last old name
--      (20261227000000_offer_sound) once 72 has run: they need nothing later,
--      and must never be told the database is behind because names changed.
--
--  From now on: the next file is 074_…, then 075_…. A number is never reused
--  and a file is never renumbered again (`npm run version:check` holds both).
--
--  Safe to run twice: the second time no old name is left to change.
-- =============================================================================

BEGIN;

CREATE TEMP TABLE pechkas_renumber (old_name text PRIMARY KEY, new_name text NOT NULL) ON COMMIT DROP;
INSERT INTO pechkas_renumber (old_name, new_name) VALUES
  ('20261015000000_foundations', '001_foundations'),
  ('20261016000000_accounts_and_technicians', '002_accounts_and_technicians'),
  ('20261017000000_posting_a_job', '003_posting_a_job'),
  ('20261018000000_bidding', '004_bidding'),
  ('20261019000000_notifications', '005_notifications'),
  ('20261020000000_who_else_hears', '006_who_else_hears'),
  ('20261021000000_doing_the_job', '007_doing_the_job'),
  ('20261022000000_money_and_trust', '008_money_and_trust'),
  ('20261023000000_after_launch', '009_after_launch'),
  ('20261024000000_settings_and_blocks', '010_settings_and_blocks'),
  ('20261025000000_email_sign_in', '011_email_sign_in'),
  ('20261026000000_what_has_run', '012_what_has_run'),
  ('20261027000000_english_only', '013_english_only'),
  ('20261028000000_declining_an_offer', '014_declining_an_offer'),
  ('20261029000000_two_modes', '015_two_modes'),
  ('20261030000000_bigger_videos', '016_bigger_videos'),
  ('20261031000000_update_and_pause', '017_update_and_pause'),
  ('20261101000000_days_profiles_again', '018_days_profiles_again'),
  ('20261102000000_offer_says_when', '019_offer_says_when'),
  ('20261103000000_pay_pechkas', '020_pay_pechkas'),
  ('20261104000000_when_nobody_offers', '021_when_nobody_offers'),
  ('20261105000000_prices', '022_prices'),
  ('20261106000000_checks_and_guarantee', '023_checks_and_guarantee'),
  ('20261107000000_guarantee_followups', '024_guarantee_followups'),
  ('20261110000000_visit_fee', '025_visit_fee'),
  ('20261110100000_cancellations', '026_cancellations'),
  ('20261111000000_nobody_home', '027_nobody_home'),
  ('20261111100000_arrival_by_location', '028_arrival_by_location'),
  ('20261112000000_reliability', '029_reliability'),
  ('20261112100000_visit_fee_report', '030_visit_fee_report'),
  ('20261112200000_pay_by_date', '031_pay_by_date'),
  ('20261112300000_payment_disputes', '032_payment_disputes'),
  ('20261113000000_first_jobs', '033_first_jobs'),
  ('20261113100000_quiz_questions', '034_quiz_questions'),
  ('20261117000000_payments_count_at_once', '035_payments_count_at_once'),
  ('20261117100000_launch_offers', '036_launch_offers'),
  ('20261118000000_first_job_labour', '037_first_job_labour'),
  ('20261122000000_repeat_window', '038_repeat_window'),
  ('20261124000000_job_history', '039_job_history'),
  ('20261125000000_history_who_where', '040_history_who_where'),
  ('20261126000000_job_story', '041_job_story'),
  ('20261127000000_notifications_inbox', '042_notifications_inbox'),
  ('20261128000000_settings_page', '043_settings_page'),
  ('20261129000000_office_answers', '044_office_answers'),
  ('20261130000000_in_the_app', '045_in_the_app'),
  ('20261201000000_delete_account', '046_delete_account'),
  ('20261202000000_fast_posting', '047_fast_posting'),
  ('20261203000000_jobs_near_him', '048_jobs_near_him'),
  ('20261204000000_google_minutes', '049_google_minutes'),
  ('20261205000000_late_from_minutes', '050_late_from_minutes'),
  ('20261206000000_as_the_mocks', '051_as_the_mocks'),
  ('20261207000000_identity_before_first_job', '052_identity_before_first_job'),
  ('20261208000000_more_jobs', '053_more_jobs'),
  ('20261209000000_more_jobs_two', '054_more_jobs_two'),
  ('20261210000000_more_jobs_three', '055_more_jobs_three'),
  ('20261211000000_more_jobs_four', '056_more_jobs_four'),
  ('20261212000000_cleaning_rooms', '057_cleaning_rooms'),
  ('20261213000000_painting_more', '058_painting_more'),
  ('20261214000000_cctv_door', '059_cctv_door'),
  ('20261215000000_wifi_device', '060_wifi_device'),
  ('20261216000000_computer_more', '061_computer_more'),
  ('20261217000000_mason_garden_welding', '062_mason_garden_welding'),
  ('20261218000000_helper_jobs', '063_helper_jobs'),
  ('20261219000000_shorter_job_names', '064_shorter_job_names'),
  ('20261220000000_pechkas_support', '065_pechkas_support'),
  ('20261221000000_support_chat', '066_support_chat'),
  ('20261222000000_search_seconds', '067_search_seconds'),
  ('20261223000000_viewing_now', '068_viewing_now'),
  ('20261224000000_night_jobs', '069_night_jobs'),
  ('20261225000000_coming_screens', '070_coming_screens'),
  ('20261226000000_technician_start', '071_technician_start'),
  ('20261227000000_offer_sound', '072_offer_sound');

-- A file run under both names (the old one earlier, the renamed one since) keeps one row, with the earlier date.
UPDATE public.applied_migrations n
SET applied_at = least(n.applied_at, o.applied_at)
FROM pechkas_renumber m
JOIN public.applied_migrations o ON o.name = m.old_name
WHERE n.name = m.new_name;

DELETE FROM public.applied_migrations o
USING pechkas_renumber m
WHERE o.name = m.old_name
  AND EXISTS (SELECT 1 FROM public.applied_migrations n WHERE n.name = m.new_name);

UPDATE public.applied_migrations a
SET name = m.new_name
FROM pechkas_renumber m
WHERE a.name = m.old_name;

/**
 * The newest migration that has run: its number and name, and how many have.
 * `newest` is for copies of the app from before the numbering (see the head of this file).
 */
CREATE OR REPLACE FUNCTION public.db_version()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH top AS (
    SELECT a.name, substring(a.name from '^([0-9]{3})_')::integer AS number
    FROM public.applied_migrations a
    WHERE a.name ~ '^[0-9]{3}_'
    ORDER BY 2 DESC
    LIMIT 1
  )
  SELECT jsonb_build_object(
    'number', coalesce((SELECT number FROM top), 0),
    'name',   (SELECT name FROM top),
    'newest', CASE WHEN coalesce((SELECT number FROM top), 0) >= 72
                   THEN '20261227000000_offer_sound'
                   ELSE (SELECT name FROM top) END,
    'count',  (SELECT count(*) FROM public.applied_migrations)
  );
$$;

GRANT EXECUTE ON FUNCTION public.db_version() TO anon, authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('073_numbered_migrations')
ON CONFLICT (name) DO NOTHING;

COMMIT;
