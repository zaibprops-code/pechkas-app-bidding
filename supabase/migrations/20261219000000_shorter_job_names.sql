-- Shorter names for seven jobs (the owner, 28 November 2026): on the smallest
-- phones these names took three lines and made their cards taller than the
-- rest. Every job card is now the same height, with room for a two-line name
-- and a two-line description; the descriptions themselves live in the app
-- (JOB_LINES in packages/shared/src/work.ts).
--
-- Each job keeps its row, id, price, guarantee and risk: only the name
-- changes, so jobs already posted and the price record are untouched. Running
-- an older migration again puts the old name back beside the new one; then
-- the old row goes, unless a job used it (the same as the microwave rename in
-- 20261113000000_first_jobs). Safe to run twice.

BEGIN;

CREATE TEMP TABLE job_renames (trade text, old_name text, new_name text) ON COMMIT DROP;
INSERT INTO job_renames VALUES
  ('ac', 'General service (indoor and outdoor unit)', 'General service (both units)'),
  ('solar', 'Solar inverter installation or replacement', 'Solar inverter fitted or replaced'),
  ('carpentry', 'Door adjustment (sticking or not closing)', 'Door sticking or not closing'),
  ('carpentry', 'Window repair (handle, hinge or sliding)', 'Window repair'),
  ('welding', 'Broken metal furniture welded (chair, bed frame)', 'Metal chair or bed frame welded'),
  ('welding', 'Water tank stand repaired (on the ground)', 'Water tank stand repaired'),
  ('helper', 'Storeroom or roof cleared (carried down to the street)', 'Storeroom or roof cleared');

UPDATE public.job_types t SET name = r.new_name
FROM job_renames r
WHERE t.trade = r.trade AND t.name = r.old_name
  AND NOT EXISTS (SELECT 1 FROM public.job_types x WHERE x.trade = r.trade AND x.name = r.new_name);

DELETE FROM public.job_types t
USING job_renames r
WHERE t.trade = r.trade AND t.name = r.old_name
  AND EXISTS (SELECT 1 FROM public.job_types x WHERE x.trade = r.trade AND x.name = r.new_name)
  AND NOT EXISTS (SELECT 1 FROM public.jobs j WHERE j.job_type_id = t.id);

INSERT INTO public.applied_migrations (name)
VALUES ('20261219000000_shorter_job_names')
ON CONFLICT (name) DO NOTHING;

COMMIT;
