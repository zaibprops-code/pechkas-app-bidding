-- =============================================================================
--  The address search finds places by name (A166, the owner, 3 December 2026:
--  "yes build it")
-- =============================================================================
--
--  On the map step of Post a job the search box asked the phone's own map
--  service, which knows streets and sectors but not a restaurant, a shop or a
--  hospital by its name. The owner typed "Riwaq" and got nothing. This file
--  lets the search ask Google's Places service, the one Google Maps uses,
--  without the app ever holding a key:
--
--   1. The phone asks the DATABASE (`place_suggest()`), and the database asks
--      Google with the key kept in Supabase Vault (`places_key()`: the secret
--      `google_places_key`, or `google_routes_key` when there is no such
--      secret, so one key can do both). Google is sent the typed words and a
--      one-search token. It is never sent who is asking: no name, number,
--      account or phone. Nothing typed is kept by Pechkas.
--
--   2. She taps a place: `place_point()` asks Google where it is, and the map
--      goes there. She still confirms the spot herself, and `post_job()`
--      still checks the address as before.
--
--   3. **It can never pass Google's free amount.** Google gives 10,000
--      suggestion asks and 10,000 place look-ups free each month. The
--      database counts both (`place_search_months`, by Google's own month)
--      and stops at 9,000 of each (`place_suggest_month`, `place_detail_month`,
--      locked: money). One account may cause 80 asks a day
--      (`place_search_per_day`, locked; `place_search_counts`, a count per
--      account per day, never the words, deleted the next day and with the
--      account). At a limit the phone is told the name search is off and
--      uses its own map service, as it did before this file.
--
--   4. **Whenever it cannot ask, the phone's own search still works.** No
--      key, the `http` extension missing, the switch off (`place_search`,
--      Pechkas Support, 0 or 1), Google refusing: `place_suggest()` answers
--      "on": false and the app looks the words up on the phone. Nothing here
--      can stop anybody posting a job.
--
--   5. `place_search_try()` asks Google once and says in plain words whether
--      it works and, if not, what Google said. Run it in the SQL editor
--      (`SELECT public.place_search_try();`) or tap **Try it now** in the
--      panel (Settings, "Address search by name").
--
--  Asking Google and waiting for its answer inside one request needs the
--  `http` extension (pg_net, which sends the notifications, cannot wait for
--  an answer). This file switches it on; if that cannot be done here the file
--  still runs, and the search stays on the phone's own map service until the
--  extension is switched on in Supabase (Database, Extensions, http).
--
--  No existing function is changed. Safe to run twice.
-- =============================================================================

BEGIN;

-- The http extension: asked for here, never required. A database that already has it, anywhere, is left alone.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_extension e WHERE e.extname = 'http')
     AND to_regtype('extensions.http_request') IS NULL THEN
    BEGIN
      CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'The http extension could not be switched on here (%). The address search keeps using the phone''s own map service.', SQLERRM;
    END;
  END IF;
END;
$$;

INSERT INTO public.settings (key, value, unit, meaning) VALUES
  ('place_search', 1, 'count', '1: the address search in Post a job finds places by name through Google. 0: only the phone''s own map service is asked.'),
  ('place_search_per_day', 80, 'count', 'Most asks to Google one account may cause in a day through the address search. Locked.'),
  ('place_suggest_month', 9000, 'count', 'Most suggestion asks to Google in one month. Google''s free amount is 10,000. Locked: money.'),
  ('place_detail_month', 9000, 'count', 'Most place look-ups at Google in one month. Google''s free amount is 10,000. Locked: money.')
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.setting_limits (key, lo, hi) VALUES
  ('place_search', 0, 1)
ON CONFLICT (key) DO UPDATE SET lo = excluded.lo, hi = excluded.hi;
DELETE FROM public.setting_limits WHERE key IN ('place_search_per_day', 'place_suggest_month', 'place_detail_month');

-- How many asks went to Google in each of Google's months. No person, no words.
CREATE TABLE IF NOT EXISTS public.place_search_months (
  month date NOT NULL,
  kind  text NOT NULL CHECK (kind IN ('suggest', 'detail')),
  n     integer NOT NULL DEFAULT 0,
  PRIMARY KEY (month, kind)
);
ALTER TABLE public.place_search_months ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.place_search_months FROM PUBLIC, anon, authenticated;

-- How many an account caused today: a count, never the words. Gone the next day, and with the account.
CREATE TABLE IF NOT EXISTS public.place_search_counts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day     date NOT NULL,
  n       integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
ALTER TABLE public.place_search_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.place_search_counts FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS place_search_counts_day ON public.place_search_counts (day);

-- One line: when Google last answered, and the last thing that went wrong. Never the key, never the words.
CREATE TABLE IF NOT EXISTS public.place_search_state (
  one            boolean PRIMARY KEY DEFAULT true CHECK (one),
  ok_at          timestamptz,
  trouble_at     timestamptz,
  trouble_kind   text,
  trouble_status integer,
  trouble_said   text
);
ALTER TABLE public.place_search_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.place_search_state FROM PUBLIC, anon, authenticated;
INSERT INTO public.place_search_state (one) VALUES (true) ON CONFLICT (one) DO NOTHING;

/** The key for Google's Places service from Supabase Vault, or NULL: `google_places_key`, else the minutes' own `google_routes_key`. Never returned to anybody. */
CREATE OR REPLACE FUNCTION public.places_key()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v text;
BEGIN
  IF to_regclass('vault.decrypted_secrets') IS NULL THEN
    RETURN NULL;
  END IF;
  EXECUTE 'SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $1' INTO v USING 'google_places_key';
  IF nullif(btrim(coalesce(v, '')), '') IS NULL THEN
    EXECUTE 'SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = $1' INTO v USING 'google_routes_key';
  END IF;
  RETURN nullif(btrim(coalesce(v, '')), '');
END;
$$;

/** The schema the http extension lives in, or NULL when the database has none. */
CREATE OR REPLACE FUNCTION public.http_schema()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(
    (SELECT n.nspname::text FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace WHERE e.extname = 'http'),
    CASE WHEN to_regtype('extensions.http_request') IS NOT NULL THEN 'extensions' END
  );
$$;

/** Google's billing month (it counts by Pacific time), as its first day. */
CREATE OR REPLACE FUNCTION public.google_month(p_at timestamptz)
RETURNS date
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT date_trunc('month', p_at AT TIME ZONE 'America/Los_Angeles')::date;
$$;

/** Why the name search cannot be used at all just now (switched_off, no_key, no_http), or NULL. */
CREATE OR REPLACE FUNCTION public.place_search_off()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN public.setting('place_search') IS DISTINCT FROM 1 THEN 'switched_off'
    WHEN public.places_key() IS NULL THEN 'no_key'
    WHEN public.http_schema() IS NULL THEN 'no_http'
  END;
$$;

/**
 * One more ask to Google this month, if the month still has room: true when
 * it was counted. The count never passes the limit, so the free amount is
 * never passed either.
 */
CREATE OR REPLACE FUNCTION public.place_month_count(p_kind text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cap bigint := public.setting(CASE p_kind WHEN 'detail' THEN 'place_detail_month' ELSE 'place_suggest_month' END);
  v_n   integer;
BEGIN
  IF coalesce(v_cap, 0) < 1 THEN
    RETURN false;
  END IF;
  INSERT INTO public.place_search_months AS m (month, kind, n) VALUES (public.google_month(now()), p_kind, 1)
  ON CONFLICT (month, kind) DO UPDATE SET n = m.n + 1 WHERE m.n < v_cap
  RETURNING m.n INTO v_n;
  RETURN v_n IS NOT NULL;
END;
$$;

/** One more ask by this account today, then by everybody this month: NULL when both have room, else 'day' or 'month'. */
CREATE OR REPLACE FUNCTION public.place_search_count(p_kind text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_me  uuid := auth.uid();
  v_day date := public.pk_day(now());
  v_cap bigint := public.setting('place_search_per_day');
  v_n   integer;
BEGIN
  IF v_me IS NULL THEN
    RETURN 'day';
  END IF;
  -- Yesterday's counts are nobody's business any more.
  DELETE FROM public.place_search_counts WHERE day < v_day;
  INSERT INTO public.place_search_counts AS c (user_id, day, n) VALUES (v_me, v_day, 1)
  ON CONFLICT (user_id, day) DO UPDATE SET n = c.n + 1 WHERE c.n < v_cap
  RETURNING c.n INTO v_n;
  IF v_n IS NULL OR coalesce(v_cap, 0) < 1 THEN
    RETURN 'day';
  END IF;
  IF NOT public.place_month_count(p_kind) THEN
    RETURN 'month';
  END IF;
  RETURN NULL;
END;
$$;

/**
 * The one place Google's Places service is asked. The key goes in the
 * request's header and nowhere else. It waits for the answer (the http
 * extension) and never raises: status 0 means the request could not be
 * made, and NULL that there is no key or no extension.
 */
CREATE OR REPLACE FUNCTION public.google_places(p_method text, p_url text, p_mask text, p_body text, OUT status integer, OUT content text)
RETURNS record
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_key text := public.places_key();
  v_in  text := public.http_schema();
BEGIN
  IF v_key IS NULL OR v_in IS NULL THEN
    RETURN;
  END IF;
  -- Four seconds at most (the extension's own limit is five): she is typing, and the phone's own search stands in.
  BEGIN
    PERFORM set_config('http.timeout_msec', '4000', true);
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
  BEGIN
    EXECUTE format(
      'SELECT r.status, r.content FROM %1$I.http(ROW($1, $2, ARRAY[%1$I.http_header(''X-Goog-Api-Key'', $3), %1$I.http_header(''X-Goog-FieldMask'', $4)], $5, $6)::%1$I.http_request) r',
      v_in)
    INTO status, content
    USING p_method, p_url, v_key, p_mask, CASE WHEN p_body IS NULL THEN NULL ELSE 'application/json' END, p_body;
  EXCEPTION WHEN OTHERS THEN
    status := 0;
    content := SQLERRM;
  END;
  -- Whatever came back is about to be read or written down: the key is never in it.
  content := replace(coalesce(content, ''), v_key, '[key]');
END;
$$;

/** Writes down that Google answered, or the last thing that went wrong: Google's own sentence, cut short. */
CREATE OR REPLACE FUNCTION public.place_search_note(p_kind text, p_status integer, p_content text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_said text;
BEGIN
  IF p_status = 200 THEN
    UPDATE public.place_search_state SET ok_at = now() WHERE one;
    RETURN;
  END IF;
  BEGIN
    v_said := (p_content::jsonb)->'error'->>'message';
  EXCEPTION WHEN OTHERS THEN
    v_said := NULL;
  END;
  UPDATE public.place_search_state
  SET trouble_at = now(), trouble_kind = p_kind, trouble_status = p_status,
      trouble_said = left(coalesce(v_said, nullif(btrim(coalesce(p_content, '')), ''), 'No answer.'), 300)
  WHERE one;
EXCEPTION WHEN OTHERS THEN
  RETURN;
END;
$$;

/** Google's suggestions as the app shows them: [{ id, name, where }], five at most. Anything unreadable is no places. */
CREATE OR REPLACE FUNCTION public.places_from(p_content text)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v jsonb;
BEGIN
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'where', x.place) ORDER BY x.ord), '[]'::jsonb)
  INTO v
  FROM (
    SELECT s.ord,
           s.v->'placePrediction'->>'placeId' AS id,
           left(coalesce(s.v->'placePrediction'->'structuredFormat'->'mainText'->>'text', s.v->'placePrediction'->'text'->>'text'), 120) AS name,
           left(regexp_replace(coalesce(s.v->'placePrediction'->'structuredFormat'->'secondaryText'->>'text', ''), ',?\s*Pakistan\s*$', ''), 160) AS place
    FROM jsonb_array_elements(coalesce((p_content::jsonb)->'suggestions', '[]'::jsonb)) WITH ORDINALITY AS s(v, ord)
    WHERE s.ord <= 5
  ) x
  WHERE x.id ~ '^[A-Za-z0-9_-]{10,255}$' AND nullif(btrim(x.name), '') IS NOT NULL;
  RETURN v;
EXCEPTION WHEN OTHERS THEN
  RETURN '[]'::jsonb;
END;
$$;

/**
 * The address search, as she types: the places Google suggests for these
 * words, in and around Islamabad.
 *   { ok: true, on: true, places: [{ id, name, where }] }
 *   { ok: true, on: false }    the name search cannot be used just now: the phone looks the words up itself.
 * Google is sent the words and the one-search token, never who is asking.
 * Words shaped like a CNIC or a phone number are not sent at all.
 */
CREATE OR REPLACE FUNCTION public.place_suggest(p_words text, p_session text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_words text := btrim(regexp_replace(coalesce(p_words, ''), '\s+', ' ', 'g'));
  v_why   text;
  r       record;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'why', 'Sign in first.');
  END IF;
  IF public.place_search_off() IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'on', false);
  END IF;
  IF length(v_words) NOT BETWEEN 3 AND 80 OR public.looks_like_cnic(v_words) OR v_words ~ '[0-9]{7,}'
     OR coalesce(p_session, '') !~ '^[A-Za-z0-9_-]{16,36}$' THEN
    RETURN jsonb_build_object('ok', true, 'on', true, 'places', '[]'::jsonb);
  END IF;
  v_why := public.place_search_count('suggest');
  IF v_why IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'on', false, 'limit', v_why);
  END IF;

  SELECT g.status, g.content INTO r
  FROM public.google_places(
    'POST', 'https://places.googleapis.com/v1/places:autocomplete',
    'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text',
    jsonb_build_object(
      'input', v_words,
      'sessionToken', p_session,
      'languageCode', 'en',
      'includedRegionCodes', jsonb_build_array('pk'),
      -- Islamabad and Rawalpindi, Bahria Town and DHA with them: a place of the same name elsewhere is no use to her.
      'locationRestriction', jsonb_build_object('rectangle', jsonb_build_object(
        'low', jsonb_build_object('latitude', 33.35, 'longitude', 72.70),
        'high', jsonb_build_object('latitude', 33.95, 'longitude', 73.50)))
    )::text) g;
  PERFORM public.place_search_note('suggest', r.status, r.content);
  IF r.status IS DISTINCT FROM 200 THEN
    RETURN jsonb_build_object('ok', true, 'on', false);
  END IF;
  RETURN jsonb_build_object('ok', true, 'on', true, 'places', public.places_from(r.content));
END;
$$;

/**
 * She tapped a suggestion: where that place is.
 *   { ok: true, on: true, lat, lng }
 *   { ok: true, on: false }    it could not be asked: the phone looks the place's name up itself.
 * The same one-search token ends the search at Google.
 */
CREATE OR REPLACE FUNCTION public.place_point(p_place text, p_session text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_why text;
  r     record;
  v_lat double precision;
  v_lng double precision;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'why', 'Sign in first.');
  END IF;
  IF public.place_search_off() IS NOT NULL
     OR coalesce(p_place, '') !~ '^[A-Za-z0-9_-]{10,255}$'
     OR coalesce(p_session, '') !~ '^[A-Za-z0-9_-]{16,36}$' THEN
    RETURN jsonb_build_object('ok', true, 'on', false);
  END IF;
  v_why := public.place_search_count('detail');
  IF v_why IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'on', false, 'limit', v_why);
  END IF;

  SELECT g.status, g.content INTO r
  FROM public.google_places('GET', 'https://places.googleapis.com/v1/places/' || p_place || '?sessionToken=' || p_session, 'location', NULL) g;
  PERFORM public.place_search_note('detail', r.status, r.content);
  IF r.status IS DISTINCT FROM 200 THEN
    RETURN jsonb_build_object('ok', true, 'on', false);
  END IF;
  BEGIN
    v_lat := ((r.content::jsonb)->'location'->>'latitude')::double precision;
    v_lng := ((r.content::jsonb)->'location'->>'longitude')::double precision;
  EXCEPTION WHEN OTHERS THEN
    v_lat := NULL;
  END;
  IF v_lat IS NULL OR v_lng IS NULL OR v_lat NOT BETWEEN -90 AND 90 OR v_lng NOT BETWEEN -180 AND 180 THEN
    RETURN jsonb_build_object('ok', true, 'on', false);
  END IF;
  RETURN jsonb_build_object('ok', true, 'on', true, 'lat', v_lat, 'lng', v_lng);
END;
$$;

/** How the name search stands: the switch, the key, the extension, this month's counts and the last trouble. Never the key. */
CREATE OR REPLACE FUNCTION public.place_search_status()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'on', public.setting('place_search') = 1,
    'key', public.places_key() IS NOT NULL,
    'http', public.http_schema() IS NOT NULL,
    'ready', public.place_search_off() IS NULL,
    'month', to_char(public.google_month(now()), 'YYYY-MM'),
    'suggests', coalesce((SELECT m.n FROM public.place_search_months m WHERE m.month = public.google_month(now()) AND m.kind = 'suggest'), 0),
    'suggest_limit', public.setting('place_suggest_month'),
    'details', coalesce((SELECT m.n FROM public.place_search_months m WHERE m.month = public.google_month(now()) AND m.kind = 'detail'), 0),
    'detail_limit', public.setting('place_detail_month'),
    'per_day', public.setting('place_search_per_day'),
    'ok_at', s.ok_at,
    'trouble', CASE WHEN s.trouble_at IS NOT NULL AND (s.ok_at IS NULL OR s.trouble_at > s.ok_at) THEN
      jsonb_build_object('at', s.trouble_at, 'kind', s.trouble_kind, 'status', s.trouble_status, 'said', s.trouble_said) END
  )
  FROM public.place_search_state s WHERE s.one;
$$;

/**
 * Asks Google once, for a place everybody in Islamabad knows, and says in
 * plain words whether the name search works: { ok, said }. For the SQL
 * editor and the panel's "Try it now"; it counts as one ask of the month.
 */
CREATE OR REPLACE FUNCTION public.place_search_try()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_off text := public.place_search_off();
  r     record;
  v_n   integer;
BEGIN
  IF v_off = 'no_key' THEN
    RETURN jsonb_build_object('ok', false, 'said', 'There is no Google key in Supabase Vault yet. Add a secret named google_places_key (or google_routes_key).');
  ELSIF v_off = 'no_http' THEN
    RETURN jsonb_build_object('ok', false, 'said', 'The http extension is not on. In Supabase open Database, then Extensions, find http and switch it on.');
  ELSIF v_off IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'said', 'The name search is switched off. Switch it on first.');
  END IF;
  IF NOT public.place_month_count('suggest') THEN
    RETURN jsonb_build_object('ok', false, 'said', 'This month''s limit has been reached, so Google is not asked again until next month.');
  END IF;
  SELECT g.status, g.content INTO r
  FROM public.google_places(
    'POST', 'https://places.googleapis.com/v1/places:autocomplete', 'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text',
    jsonb_build_object('input', 'Faisal Mosque', 'languageCode', 'en', 'includedRegionCodes', jsonb_build_array('pk'))::text) g;
  PERFORM public.place_search_note('try', r.status, r.content);
  IF r.status = 200 THEN
    v_n := jsonb_array_length(public.places_from(r.content));
    RETURN jsonb_build_object('ok', v_n > 0, 'said',
      CASE WHEN v_n > 0 THEN 'It works. Google answered with ' || v_n || ' places for "Faisal Mosque".'
           ELSE 'Google answered, but with no places. Try again in a minute.' END);
  END IF;
  RETURN jsonb_build_object('ok', false, 'status', r.status, 'said',
    'Google did not accept the ask (' || coalesce(r.status::text, 'no answer') || '): '
    || coalesce((SELECT s.trouble_said FROM public.place_search_state s WHERE s.one), 'no reason given.'));
END;
$$;

/** The panel's card: how the name search stands. */
CREATE OR REPLACE FUNCTION public.admin_place_search()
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
  RETURN public.place_search_status();
END;
$$;

/** The panel's "Try it now". */
CREATE OR REPLACE FUNCTION public.admin_place_search_try()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_staff() THEN
    RETURN NULL;
  END IF;
  RETURN public.place_search_try();
END;
$$;

REVOKE ALL ON FUNCTION public.places_key(), public.http_schema(), public.google_month(timestamptz), public.place_search_off(),
  public.place_month_count(text), public.place_search_count(text), public.google_places(text, text, text, text),
  public.place_search_note(text, integer, text), public.places_from(text), public.place_suggest(text, text),
  public.place_point(text, text), public.place_search_status(), public.place_search_try(),
  public.admin_place_search(), public.admin_place_search_try() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_suggest(text, text), public.place_point(text, text),
  public.admin_place_search(), public.admin_place_search_try() TO authenticated;

INSERT INTO public.applied_migrations (name)
VALUES ('075_place_search')
ON CONFLICT (name) DO NOTHING;

COMMIT;
