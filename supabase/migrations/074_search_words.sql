-- =============================================================================
--  Search learns the words people use (A165, the owner, 3 December 2026:
--  "build both")
-- =============================================================================
--
--  Search (A163) reads everyday words, spelling mistakes and Urdu words in
--  English letters, from lists inside the app. A word nobody thought of still
--  finds nothing, and until now nobody ever knew. This file lets Pechkas
--  Support see such words and teach Search what they mean, with no new copy
--  of the app:
--
--   1. `search_misses`: when Search finds no job at all, the phone tells the
--      database what was typed (`search_missed()`). The record has NO person:
--      the words, how many times, the first and the last day. The words are
--      tidied first (`search_tidy()`): small letters a to z and spaces only,
--      so a phone number, a CNIC or a house number can never be kept; 2 to 40
--      letters, six words at most, or nothing is kept. Readable by nobody.
--      A phrase nobody typed again for `search_words_days` (180) is deleted,
--      unless it was added to Search.
--
--   2. `search_miss_counts`: one line per account per day, a COUNT only, never
--      the words, so one account cannot fill the record (`search_miss_per_day`,
--      20). Yesterday's lines are deleted the next time anybody searches, and
--      an account's lines go with the account.
--
--   3. `search_added`: the words Pechkas Support added, each for one job
--      (`admin_search_add()`), from the record or typed by hand. Every phone
--      reads them with `search_words()` ("words") and Search finds the job by them:
--      no update of the app. `admin_search_remove()` takes one away.
--      "Not a job" (`admin_search_set_aside()`) hides a phrase from the list
--      and can put it back.
--
--  **Nothing is kept until it is switched on.** `search_keep_words` is 0
--  here: `search_missed()` does nothing at all while it is, and a phone does
--  not even send (`search_words()` tells it "keep": false). The privacy page
--  has to say that search words are kept without a name before Pechkas
--  Support switches it on (Admin, Demand, "Words people searched that found
--  nothing"). Adding words by hand works either way: that keeps nothing about
--  anybody.
--
--  Nothing here touches a job, a price or an account, and no existing
--  function is changed. Safe to run twice.
-- =============================================================================

BEGIN;

INSERT INTO public.settings (key, value, unit, meaning) VALUES
  ('search_keep_words', 0, 'count', '1: words typed in Search that found no job are kept, with no name and no number. 0: nothing is kept. Switched on only once the privacy page says so.'),
  ('search_words_days', 180, 'days', 'How long a phrase that found no job is kept after it was last typed, unless it was added to Search. Locked.'),
  ('search_miss_per_day', 20, 'count', 'Most phrases one account may add to the record of searches that found nothing, in a day. Locked.')
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.setting_limits (key, lo, hi) VALUES
  ('search_keep_words', 0, 1)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;
DELETE FROM public.setting_limits WHERE key IN ('search_words_days', 'search_miss_per_day');

/**
 * Words as they are kept: small letters a to z and single spaces, nothing
 * else. Digits go, so no phone number, CNIC or house number survives. The
 * app's searchTidy() is the same rule.
 */
CREATE OR REPLACE FUNCTION public.search_tidy(p_words text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT nullif(btrim(regexp_replace(lower(coalesce(p_words, '')), '[^a-z]+', ' ', 'g')), '');
$$;

/** A tidied phrase short enough to be a thing somebody searched for: 2 to 40 letters, six words at most. */
CREATE OR REPLACE FUNCTION public.search_keepable(p_tidy text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT p_tidy IS NOT NULL
     AND length(p_tidy) BETWEEN 2 AND 40
     AND coalesce(array_length(string_to_array(p_tidy, ' '), 1), 0) <= 6;
$$;

-- The record: what was typed and how often. No person, no time of day.
CREATE TABLE IF NOT EXISTS public.search_misses (
  words      text PRIMARY KEY CHECK (words ~ '^[a-z]+( [a-z]+)*$' AND length(words) BETWEEN 2 AND 40),
  times      integer NOT NULL DEFAULT 1 CHECK (times > 0),
  first_day  date NOT NULL,
  last_day   date NOT NULL,
  status     text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'added', 'not_a_job')),
  decided_at timestamptz
);
ALTER TABLE public.search_misses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.search_misses FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS search_misses_open ON public.search_misses (status, last_day);

-- How many an account sent today: a count, never the words. Gone the next day, and with the account.
CREATE TABLE IF NOT EXISTS public.search_miss_counts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day     date NOT NULL,
  n       integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
ALTER TABLE public.search_miss_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.search_miss_counts FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS search_miss_counts_day ON public.search_miss_counts (day);

-- The words Pechkas Support added: one phrase means one job.
CREATE TABLE IF NOT EXISTS public.search_added (
  words       text PRIMARY KEY CHECK (words ~ '^[a-z]+( [a-z]+)*$' AND length(words) BETWEEN 2 AND 40),
  job_type_id integer NOT NULL REFERENCES public.job_types(id) ON DELETE CASCADE,
  added_at    timestamptz NOT NULL DEFAULT now(),
  added_by    uuid
);
ALTER TABLE public.search_added ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.search_added FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS search_added_job ON public.search_added (job_type_id);

/**
 * The phone says: these words found no job. Kept only while the switch is
 * on, only for somebody signed in, only tidied, and never with who typed
 * them. It answers nothing and never fails: Search must work whatever
 * happens here.
 */
CREATE OR REPLACE FUNCTION public.search_missed(p_words text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me    uuid := auth.uid();
  v_words text := public.search_tidy(p_words);
  v_day   date := public.pk_day(now());
  v_n     integer;
BEGIN
  IF v_me IS NULL OR public.setting('search_keep_words') <> 1 OR NOT public.search_keepable(v_words) THEN
    RETURN;
  END IF;

  -- Yesterday's counts are nobody's business any more.
  DELETE FROM public.search_miss_counts WHERE day < v_day;
  INSERT INTO public.search_miss_counts (user_id, day, n) VALUES (v_me, v_day, 1)
  ON CONFLICT (user_id, day) DO UPDATE SET n = public.search_miss_counts.n + 1
  RETURNING n INTO v_n;
  IF v_n > public.setting('search_miss_per_day') THEN
    RETURN;
  END IF;

  -- A phrase nobody typed again in half a year is forgotten.
  DELETE FROM public.search_misses
  WHERE status = 'open' AND last_day < v_day - public.setting('search_words_days')::integer;

  -- Already in Search: this phone has only not fetched the newest words yet.
  IF EXISTS (SELECT 1 FROM public.search_added a WHERE a.words = v_words) THEN
    RETURN;
  END IF;
  -- The list is for a person to read: it never grows past what one can.
  IF NOT EXISTS (SELECT 1 FROM public.search_misses m WHERE m.words = v_words)
     AND (SELECT count(*) FROM public.search_misses m WHERE m.status = 'open') >= 2000 THEN
    RETURN;
  END IF;

  INSERT INTO public.search_misses (words, first_day, last_day) VALUES (v_words, v_day, v_day)
  ON CONFLICT (words) DO UPDATE SET times = public.search_misses.times + 1, last_day = excluded.last_day;
EXCEPTION WHEN OTHERS THEN
  RETURN;
END;
$$;

/**
 * For every phone's Search: { "keep": is the record switched on, "words": { "<job id>": ["words", …] } }.
 * The words are the ones Pechkas Support added; they name nobody. A phone
 * sends what found nothing only while "keep" is true, so with the switch
 * off nothing typed in Search leaves the phone at all.
 */
CREATE OR REPLACE FUNCTION public.search_words()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE jsonb_build_object(
    'keep', public.setting('search_keep_words') = 1,
    'words', coalesce((
      SELECT jsonb_object_agg(x.job_type_id::text, x.words)
      FROM (
        SELECT a.job_type_id, jsonb_agg(a.words ORDER BY a.words) AS words
        FROM public.search_added a
        GROUP BY a.job_type_id
      ) x
    ), '{}'::jsonb)
  ) END;
$$;

/** The office's page: the switch, what found nothing, what was set aside, what was added, and the jobs to choose from. */
CREATE OR REPLACE FUNCTION public.admin_search_misses()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_staff() THEN
    RETURN NULL;
  END IF;
  RETURN jsonb_build_object(
    'on', public.setting('search_keep_words') = 1,
    'keep_days', public.setting('search_words_days'),
    'open', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('words', m.words, 'times', m.times, 'first_day', m.first_day, 'last_day', m.last_day)
                                ORDER BY m.times DESC, m.last_day DESC, m.words), '[]'::jsonb)
      FROM (SELECT * FROM public.search_misses WHERE status = 'open' ORDER BY times DESC, last_day DESC, words LIMIT 200) m
    ),
    'open_count', (SELECT count(*) FROM public.search_misses WHERE status = 'open'),
    'set_aside', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('words', m.words, 'times', m.times, 'last_day', m.last_day)
                                ORDER BY m.decided_at DESC NULLS LAST, m.words), '[]'::jsonb)
      FROM (SELECT * FROM public.search_misses WHERE status = 'not_a_job' ORDER BY decided_at DESC NULLS LAST, words LIMIT 200) m
    ),
    'added', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('words', a.words, 'job_type_id', a.job_type_id, 'job', t.name, 'trade', tr.name, 'added_at', a.added_at)
                                ORDER BY a.added_at DESC, a.words), '[]'::jsonb)
      FROM public.search_added a
      JOIN public.job_types t ON t.id = a.job_type_id
      JOIN public.trades tr ON tr.slug = t.trade
    ),
    'jobs', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'trade', tr.name) ORDER BY tr.sort, t.sort, t.id), '[]'::jsonb)
      FROM public.job_types t
      JOIN public.trades tr ON tr.slug = t.trade
    )
  );
END;
$$;

/** "Add": these words mean this job. From the record or typed by hand; adding the same words again moves them to the new job. */
CREATE OR REPLACE FUNCTION public.admin_search_add(p_words text, p_job_type integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_words text := public.search_tidy(p_words);
BEGIN
  IF NOT public.is_staff() THEN
    RETURN public.refuse('Only Pechkas Support can do this.');
  END IF;
  IF NOT public.search_keepable(v_words) THEN
    RETURN public.refuse('Use plain words: letters only, 2 to 40 of them, six words at most.', 'words');
  END IF;
  IF p_job_type IS NULL OR NOT EXISTS (SELECT 1 FROM public.job_types t WHERE t.id = p_job_type) THEN
    RETURN public.refuse('Choose the job these words mean.', 'job');
  END IF;
  INSERT INTO public.search_added (words, job_type_id, added_by) VALUES (v_words, p_job_type, auth.uid())
  ON CONFLICT (words) DO UPDATE SET job_type_id = excluded.job_type_id, added_at = now(), added_by = excluded.added_by;
  UPDATE public.search_misses SET status = 'added', decided_at = now() WHERE words = v_words;
  RETURN jsonb_build_object('ok', true, 'words', v_words);
END;
$$;

/** "Not a job": hide a phrase from the list. With p_back, put it back. */
CREATE OR REPLACE FUNCTION public.admin_search_set_aside(p_words text, p_back boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_words text := public.search_tidy(p_words);
  v_found integer;
BEGIN
  IF NOT public.is_staff() THEN
    RETURN public.refuse('Only Pechkas Support can do this.');
  END IF;
  UPDATE public.search_misses
  SET status = CASE WHEN coalesce(p_back, false) THEN 'open' ELSE 'not_a_job' END,
      decided_at = CASE WHEN coalesce(p_back, false) THEN NULL ELSE now() END
  WHERE words = v_words
    AND status = CASE WHEN coalesce(p_back, false) THEN 'not_a_job' ELSE 'open' END;
  GET DIAGNOSTICS v_found = ROW_COUNT;
  IF v_found = 0 THEN
    RETURN public.refuse('Those words are no longer on this list.', 'words');
  END IF;
  RETURN jsonb_build_object('ok', true, 'words', v_words);
END;
$$;

/** Take added words out of Search again. If people typed them, they are back on the list. */
CREATE OR REPLACE FUNCTION public.admin_search_remove(p_words text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_words text := public.search_tidy(p_words);
  v_found integer;
BEGIN
  IF NOT public.is_staff() THEN
    RETURN public.refuse('Only Pechkas Support can do this.');
  END IF;
  DELETE FROM public.search_added WHERE words = v_words;
  GET DIAGNOSTICS v_found = ROW_COUNT;
  IF v_found = 0 THEN
    RETURN public.refuse('Those words are not in Search.', 'words');
  END IF;
  UPDATE public.search_misses SET status = 'open', decided_at = NULL WHERE words = v_words AND status = 'added';
  RETURN jsonb_build_object('ok', true, 'words', v_words);
END;
$$;

REVOKE ALL ON FUNCTION public.search_tidy(text), public.search_keepable(text), public.search_missed(text), public.search_words(),
  public.admin_search_misses(), public.admin_search_add(text, integer), public.admin_search_set_aside(text, boolean),
  public.admin_search_remove(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_missed(text), public.search_words(),
  public.admin_search_misses(), public.admin_search_add(text, integer), public.admin_search_set_aside(text, boolean),
  public.admin_search_remove(text) TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('074_search_words')
ON CONFLICT (name) DO NOTHING;

COMMIT;
