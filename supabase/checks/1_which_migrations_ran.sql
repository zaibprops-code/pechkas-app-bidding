-- Which database changes have run, and which have not.
-- Safe: it only reads. Paste it into Supabase → SQL Editor → Run.
--
-- One line per file in supabase/migrations, by its number, with what it does.
--   ran on …       it has run.
--   NOT RUN — run this file
--                  run it, lowest number first.
--   NOT RUN, but later numbers have run — do not run it alone: tell Claude this number
--                  an older file run by itself would put old versions back over newer ones.
-- When a new migration is added, its line is added here too.
--
-- The third column is the name a file had before the files were numbered
-- (migration 073): a file run under its old name counts as run.

WITH expected(number, name, old_name, what) AS (VALUES
  (1, '001_foundations', '20261015000000_foundations', 'Locks the database; stores the settings'),
  (2, '002_accounts_and_technicians', '20261016000000_accounts_and_technicians', 'Accounts, technician applications, the office list'),
  (3, '003_posting_a_job', '20261017000000_posting_a_job', 'Posting a job; the private store for voice notes, photos and videos'),
  (4, '004_bidding', '20261018000000_bidding', 'Offers; the customer chooses a technician'),
  (5, '005_notifications', '20261019000000_notifications', 'Notifications to phones'),
  (6, '006_who_else_hears', '20261020000000_who_else_hears', 'The words of every notification; who else is told; the clocks'),
  (7, '007_doing_the_job', '20261021000000_doing_the_job', 'Doing the job: on my way, the start code, photos, a new price, chat'),
  (8, '008_money_and_trust', '20261022000000_money_and_trust', 'Commission, the ledger, ratings, problems, emergency'),
  (9, '009_after_launch', '20261023000000_after_launch', 'Ask again, the repeat rate, the demand report, flags'),
  (10, '010_settings_and_blocks', '20261024000000_settings_and_blocks', 'Office settings; never send me this technician'),
  (11, '011_email_sign_in', '20261025000000_email_sign_in', 'Signing in with an email code'),
  (12, '012_what_has_run', '20261026000000_what_has_run', 'Lets the app say whether the database is up to date'),
  (13, '013_english_only', '20261027000000_english_only', 'Every notification in English'),
  (14, '014_declining_an_offer', '20261028000000_declining_an_offer', 'Declining one offer (No thanks)'),
  (15, '015_two_modes', '20261029000000_two_modes', 'One account, customer mode and technician mode'),
  (16, '016_bigger_videos', '20261030000000_bigger_videos', 'Videos up to 50 MB'),
  (17, '017_update_and_pause', '20261031000000_update_and_pause', 'The two office switches: please update, paused'),
  (18, '018_days_profiles_again', '20261101000000_days_profiles_again', 'The day of a job, the technician''s profile, Book again'),
  (19, '019_offer_says_when', '20261102000000_offer_says_when', 'The customer picks the day; the technician says when he comes'),
  (20, '020_pay_pechkas', '20261103000000_pay_pechkas', 'A technician says he has paid Pechkas'),
  (21, '021_when_nobody_offers', '20261104000000_when_nobody_offers', 'When nobody offers: raise the price, or the job closes by itself'),
  (22, '022_prices', '20261105000000_prices', 'What finished jobs really cost: the price ranges'),
  (23, '023_checks_and_guarantee', '20261106000000_checks_and_guarantee', 'Is it working? before a job counts, and the guarantee'),
  (24, '024_guarantee_followups', '20261107000000_guarantee_followups', 'The guarantee: an appeal before a charge; raising what Pechkas pays'),
  (25, '025_visit_fee', '20261110000000_visit_fee', 'The visit fee'),
  (26, '026_cancellations', '20261110100000_cancellations', 'Cancellations, late arrivals and no-shows'),
  (27, '027_nobody_home', '20261111000000_nobody_home', 'Nobody home'),
  (28, '028_arrival_by_location', '20261111100000_arrival_by_location', 'Arrival checked by location'),
  (29, '029_reliability', '20261112000000_reliability', 'A technician who cannot come; running late; find another'),
  (30, '030_visit_fee_report', '20261112100000_visit_fee_report', 'Visit-fee totals for the office'),
  (31, '031_pay_by_date', '20261112200000_pay_by_date', 'Paying Pechkas by a date'),
  (32, '032_payment_disputes', '20261112300000_payment_disputes', 'A customer who does not pay the technician'),
  (33, '033_first_jobs', '20261113000000_first_jobs', 'A new technician''s first jobs: approval by rule'),
  (34, '034_quiz_questions', '20261113100000_quiz_questions', 'The quiz questions'),
  (35, '035_payments_count_at_once', '20261117000000_payments_count_at_once', 'A technician''s payment counts at once'),
  (36, '036_launch_offers', '20261117100000_launch_offers', 'Launch offers, and bringing a technician'),
  (37, '037_first_job_labour', '20261118000000_first_job_labour', 'First jobs: the price limit is on the work, not the parts'),
  (38, '038_repeat_window', '20261122000000_repeat_window', 'The repeat rate looks back 12 months'),
  (39, '039_job_history', '20261124000000_job_history', 'My jobs, Past: the list of finished jobs'),
  (40, '040_history_who_where', '20261125000000_history_who_where', 'Past: finding a job by who came and where'),
  (41, '041_job_story', '20261126000000_job_story', 'A finished job''s own page: every step'),
  (42, '042_notifications_inbox', '20261127000000_notifications_inbox', 'The notifications inbox'),
  (43, '043_settings_page', '20261128000000_settings_page', 'The numbers on the Settings page'),
  (44, '044_office_answers', '20261129000000_office_answers', 'Pechkas Support answers in the app'),
  (45, '045_in_the_app', '20261130000000_in_the_app', 'Message Support: everything with Support is inside the app'),
  (46, '046_delete_account', '20261201000000_delete_account', 'Deleting an account'),
  (47, '047_fast_posting', '20261202000000_fast_posting', 'Faster Post a job: anywhere in Islamabad, the lowest price'),
  (48, '048_jobs_near_him', '20261203000000_jobs_near_him', 'Jobs near the technician, the widening search, Choose automatically'),
  (49, '049_google_minutes', '20261204000000_google_minutes', 'Minutes from Google Maps, and his route'),
  (50, '050_late_from_minutes', '20261205000000_late_from_minutes', 'Due by, from Google''s minutes; jobs run 7am to 10pm'),
  (51, '051_as_the_mocks', '20261206000000_as_the_mocks', 'Waiting, choosing and arriving, as the approved designs'),
  (52, '052_identity_before_first_job', '20261207000000_identity_before_first_job', 'The identity check before a technician''s first job'),
  (53, '053_more_jobs', '20261208000000_more_jobs', 'More jobs; Water tank'),
  (54, '054_more_jobs_two', '20261209000000_more_jobs_two', 'More jobs; Sofa and carpet cleaning'),
  (55, '055_more_jobs_three', '20261210000000_more_jobs_three', 'More plumbing, AC and solar jobs'),
  (56, '056_more_jobs_four', '20261211000000_more_jobs_four', 'More home-appliance jobs'),
  (57, '057_cleaning_rooms', '20261212000000_cleaning_rooms', 'Cleaning: bathroom and kitchen'),
  (58, '058_painting_more', '20261213000000_painting_more', 'More painting jobs'),
  (59, '059_cctv_door', '20261214000000_cctv_door', 'CCTV and door security jobs'),
  (60, '060_wifi_device', '20261215000000_wifi_device', 'One more Wi-Fi job'),
  (61, '061_computer_more', '20261216000000_computer_more', 'More computer jobs'),
  (62, '062_mason_garden_welding', '20261217000000_mason_garden_welding', 'Masonry and tiles, Garden, Welding'),
  (63, '063_helper_jobs', '20261218000000_helper_jobs', 'Helper, booked by the hour'),
  (64, '064_shorter_job_names', '20261219000000_shorter_job_names', 'Shorter names for seven jobs'),
  (65, '065_pechkas_support', '20261220000000_pechkas_support', 'Says Pechkas Support in every message'),
  (66, '066_support_chat', '20261221000000_support_chat', 'Support as a conversation, with photos and voice notes'),
  (67, '067_search_seconds', '20261222000000_search_seconds', 'The search reaches all of Islamabad in 2 minutes 30 seconds'),
  (68, '068_viewing_now', '20261223000000_viewing_now', 'How many technicians are viewing her job now'),
  (69, '069_night_jobs', '20261224000000_night_jobs', 'Jobs posted at night go out at 7am'),
  (70, '070_coming_screens', '20261225000000_coming_screens', 'Him coming: his payment number, and I''m coming to the door'),
  (71, '071_technician_start', '20261226000000_technician_start', 'A new technician''s application, without sectors'),
  (72, '072_offer_sound', '20261227000000_offer_sound', 'Ringing on the new-offer notification'),
  (73, '073_numbered_migrations', NULL, 'Gives the record of these files their numbers'),
  (74, '074_search_words', NULL, 'Search learns words: what found no job, and the words added for a job'),
  (75, '075_place_search', NULL, 'The address search finds places by name, through Google'),
  (76, '076_job_hours', NULL, 'The hours jobs run (7am to 10pm) can be changed in Settings'),
  (77, '077_any_job_hours', NULL, 'While testing: any job hours can be chosen, also all day and all night'),
  (78, '078_cnic_checked_by_pechkas', NULL, 'Pechkas checks a technician''s CNIC itself, from three photos he sends'),
  (79, '079_technician_photos', NULL, 'A technician is shown by his photo; nobody goes online without one'),
  (80, '080_offer_again', NULL, 'After No thanks a technician may offer again; a renewed offer is a new offer to her'),
  (81, '081_offer_seconds', NULL, 'An offer counts a short time (60 seconds) once it is on her screen; until then it waits as before'),
  (82, '082_pkr', NULL, 'Money is written PKR2,800, not Rs 2,800, in every notification and refusal')
),
seen AS (
  SELECT e.number, e.name, e.what, a.applied_at
  FROM expected e
  LEFT JOIN LATERAL (
    SELECT r.applied_at
    FROM public.applied_migrations r
    WHERE r.name = e.name OR r.name = e.old_name
    ORDER BY r.applied_at
    LIMIT 1
  ) a ON true
),
top AS (SELECT coalesce(max(number) FILTER (WHERE applied_at IS NOT NULL), 0) AS number FROM seen)
SELECT lpad(s.number::text, 3, '0') AS number,
       s.name || '.sql' AS file,
       s.what AS what_it_does,
       CASE WHEN s.applied_at IS NOT NULL THEN 'ran on ' || to_char(s.applied_at, 'DD Mon YYYY HH24:MI')
            WHEN s.number > (SELECT number FROM top) THEN 'NOT RUN — run this file'
            ELSE 'NOT RUN, but later numbers have run — do not run it alone: tell Claude this number' END AS status
FROM seen s
ORDER BY s.number;
