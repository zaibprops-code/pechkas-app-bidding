-- Which database changes have run, and which have not.
-- Safe: it only reads. Paste it into Supabase → SQL Editor → Run.
--
-- One line per file in supabase/migrations, by its number. Every line that
-- says NOT RUN is a file to run, lowest number first. When a new migration is
-- added, its line is added here too.
--
-- The third column is the name a file had before the files were numbered
-- (migration 073): a file run under its old name counts as run.

WITH expected(number, name, old_name) AS (VALUES
  (1, '001_foundations', '20261015000000_foundations'),
  (2, '002_accounts_and_technicians', '20261016000000_accounts_and_technicians'),
  (3, '003_posting_a_job', '20261017000000_posting_a_job'),
  (4, '004_bidding', '20261018000000_bidding'),
  (5, '005_notifications', '20261019000000_notifications'),
  (6, '006_who_else_hears', '20261020000000_who_else_hears'),
  (7, '007_doing_the_job', '20261021000000_doing_the_job'),
  (8, '008_money_and_trust', '20261022000000_money_and_trust'),
  (9, '009_after_launch', '20261023000000_after_launch'),
  (10, '010_settings_and_blocks', '20261024000000_settings_and_blocks'),
  (11, '011_email_sign_in', '20261025000000_email_sign_in'),
  (12, '012_what_has_run', '20261026000000_what_has_run'),
  (13, '013_english_only', '20261027000000_english_only'),
  (14, '014_declining_an_offer', '20261028000000_declining_an_offer'),
  (15, '015_two_modes', '20261029000000_two_modes'),
  (16, '016_bigger_videos', '20261030000000_bigger_videos'),
  (17, '017_update_and_pause', '20261031000000_update_and_pause'),
  (18, '018_days_profiles_again', '20261101000000_days_profiles_again'),
  (19, '019_offer_says_when', '20261102000000_offer_says_when'),
  (20, '020_pay_pechkas', '20261103000000_pay_pechkas'),
  (21, '021_when_nobody_offers', '20261104000000_when_nobody_offers'),
  (22, '022_prices', '20261105000000_prices'),
  (23, '023_checks_and_guarantee', '20261106000000_checks_and_guarantee'),
  (24, '024_guarantee_followups', '20261107000000_guarantee_followups'),
  (25, '025_visit_fee', '20261110000000_visit_fee'),
  (26, '026_cancellations', '20261110100000_cancellations'),
  (27, '027_nobody_home', '20261111000000_nobody_home'),
  (28, '028_arrival_by_location', '20261111100000_arrival_by_location'),
  (29, '029_reliability', '20261112000000_reliability'),
  (30, '030_visit_fee_report', '20261112100000_visit_fee_report'),
  (31, '031_pay_by_date', '20261112200000_pay_by_date'),
  (32, '032_payment_disputes', '20261112300000_payment_disputes'),
  (33, '033_first_jobs', '20261113000000_first_jobs'),
  (34, '034_quiz_questions', '20261113100000_quiz_questions'),
  (35, '035_payments_count_at_once', '20261117000000_payments_count_at_once'),
  (36, '036_launch_offers', '20261117100000_launch_offers'),
  (37, '037_first_job_labour', '20261118000000_first_job_labour'),
  (38, '038_repeat_window', '20261122000000_repeat_window'),
  (39, '039_job_history', '20261124000000_job_history'),
  (40, '040_history_who_where', '20261125000000_history_who_where'),
  (41, '041_job_story', '20261126000000_job_story'),
  (42, '042_notifications_inbox', '20261127000000_notifications_inbox'),
  (43, '043_settings_page', '20261128000000_settings_page'),
  (44, '044_office_answers', '20261129000000_office_answers'),
  (45, '045_in_the_app', '20261130000000_in_the_app'),
  (46, '046_delete_account', '20261201000000_delete_account'),
  (47, '047_fast_posting', '20261202000000_fast_posting'),
  (48, '048_jobs_near_him', '20261203000000_jobs_near_him'),
  (49, '049_google_minutes', '20261204000000_google_minutes'),
  (50, '050_late_from_minutes', '20261205000000_late_from_minutes'),
  (51, '051_as_the_mocks', '20261206000000_as_the_mocks'),
  (52, '052_identity_before_first_job', '20261207000000_identity_before_first_job'),
  (53, '053_more_jobs', '20261208000000_more_jobs'),
  (54, '054_more_jobs_two', '20261209000000_more_jobs_two'),
  (55, '055_more_jobs_three', '20261210000000_more_jobs_three'),
  (56, '056_more_jobs_four', '20261211000000_more_jobs_four'),
  (57, '057_cleaning_rooms', '20261212000000_cleaning_rooms'),
  (58, '058_painting_more', '20261213000000_painting_more'),
  (59, '059_cctv_door', '20261214000000_cctv_door'),
  (60, '060_wifi_device', '20261215000000_wifi_device'),
  (61, '061_computer_more', '20261216000000_computer_more'),
  (62, '062_mason_garden_welding', '20261217000000_mason_garden_welding'),
  (63, '063_helper_jobs', '20261218000000_helper_jobs'),
  (64, '064_shorter_job_names', '20261219000000_shorter_job_names'),
  (65, '065_pechkas_support', '20261220000000_pechkas_support'),
  (66, '066_support_chat', '20261221000000_support_chat'),
  (67, '067_search_seconds', '20261222000000_search_seconds'),
  (68, '068_viewing_now', '20261223000000_viewing_now'),
  (69, '069_night_jobs', '20261224000000_night_jobs'),
  (70, '070_coming_screens', '20261225000000_coming_screens'),
  (71, '071_technician_start', '20261226000000_technician_start'),
  (72, '072_offer_sound', '20261227000000_offer_sound'),
  (73, '073_numbered_migrations', NULL)
)
SELECT lpad(e.number::text, 3, '0') AS number,
       e.name || '.sql' AS file,
       CASE WHEN a.name IS NULL THEN 'NOT RUN — run this file'
            ELSE 'ran on ' || to_char(a.applied_at, 'DD Mon YYYY HH24:MI') END AS status
FROM expected e
LEFT JOIN LATERAL (
  SELECT r.name, r.applied_at
  FROM public.applied_migrations r
  WHERE r.name = e.name OR r.name = e.old_name
  ORDER BY r.applied_at
  LIMIT 1
) a ON true
ORDER BY e.number;
