import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DAY_HOURS, hourText, readDayHours, type DayHours } from '@pechkas/shared';
import { supabase } from './supabase';

/**
 * The hours jobs run (A168). Pechkas Support may change them in the office
 * panel, so no screen has "7am" or "10pm" typed in: each asks here, and here
 * asks the database (`day_hours()`).
 *
 * Until the database has answered, a screen says the hours this phone last
 * heard (kept on the phone), and before that the hours the app was built with.
 * No answer changes nothing: a screen is never left without its words.
 */
const KEY = 'pechkas.dayhours';
/** Asked again after this long, and whenever a screen that says the hours opens after it. */
const ASK_EVERY_MS = 5 * 60 * 1000;

let memory: DayHours = DAY_HOURS;
let askedAt = 0;
let read = false;
const watching = new Set<(h: DayHours) => void>();

function keep(h: DayHours) {
  if (h.opens === memory.opens && h.closes === memory.closes && h.last_post === memory.last_post) return;
  memory = h;
  watching.forEach((tell) => tell(h));
}

/** Asks the database, at most once every few minutes unless `now`. Never throws. */
export function askHours(now = false): Promise<DayHours> {
  if (!read) {
    read = true;
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        const had = saved ? readDayHours(JSON.parse(saved)) : null;
        // What the phone last heard, unless the database has already answered in this run.
        if (had && askedAt === 0) keep(had);
      })
      .catch(() => {});
  }
  if (!supabase || (!now && askedAt && Date.now() - askedAt < ASK_EVERY_MS)) return Promise.resolve(memory);
  const stamp = Date.now();
  return Promise.resolve(supabase.rpc('day_hours')).then(
    ({ data, error }) => {
      const got = error ? null : readDayHours(data);
      if (!got) return memory;
      askedAt = stamp;
      keep(got);
      AsyncStorage.setItem(KEY, JSON.stringify(got)).catch(() => {});
      return memory;
    },
    () => memory,
  );
}

/** An hour in a sentence: midnight by its name, since "12am" could be either end of the day. */
const say = (hour: number) => (hour % 24 === 0 ? 'midnight' : hourText(hour));

/** The hours, for a screen: it draws again when the database says they have changed. */
export function useHours(): DayHours & { opensText: string; closesText: string } {
  const [hours, setHours] = useState<DayHours>(memory);
  useEffect(() => {
    watching.add(setHours);
    setHours(memory);
    askHours();
    return () => {
      watching.delete(setHours);
    };
  }, []);
  return { ...hours, opensText: say(hours.opens), closesText: say(hours.closes) };
}
