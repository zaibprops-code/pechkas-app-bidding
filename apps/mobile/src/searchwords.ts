import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { missWords, readSearchAnswer, readSearchWords, type SearchWords } from '@pechkas/shared/src/work';
import { supabase } from './supabase';

const KEY = 'pechkas.searchwords';
let memory: SearchWords | null = null;
/**
 * Whether the database is keeping words that found nothing: true only once it
 * has said so in this run of the app. While it is off, or not yet known,
 * nothing typed in Search is sent anywhere.
 */
let keeping = false;

/**
 * The words Pechkas Support added to Search (A165), from the database, so a
 * new word works on every phone with no new copy of the app. Kept on the
 * phone after the first load; a database from before this (no such function)
 * simply adds none.
 */
export function useSearchWords(): SearchWords | undefined {
  const [words, setWords] = useState<SearchWords | null>(memory);
  useEffect(() => {
    let alive = true;
    if (!memory) {
      AsyncStorage.getItem(KEY)
        .then((saved) => {
          const had = saved ? readSearchWords(JSON.parse(saved)) : null;
          if (alive && had && !memory) setWords(had);
        })
        .catch(() => {});
    }
    supabase?.rpc('search_words').then(
      ({ data, error }) => {
        const got = error ? null : readSearchAnswer(data);
        if (!got) return;
        keeping = got.keep;
        memory = got.words;
        AsyncStorage.setItem(KEY, JSON.stringify(got.words)).catch(() => {});
        if (alive) setWords(got.words);
      },
      () => {},
    );
    return () => {
      alive = false;
    };
  }, []);
  return words ?? undefined;
}

/** Each phrase is told once while the app is open, however often she types it. */
const told = new Set<string>();

/**
 * Search found no job for these words: the database is told, so Pechkas
 * Support can teach Search what they mean. No name goes with them; nothing
 * is sent at all until that is switched on (`keeping`); and nothing here can
 * fail a search.
 */
export function tellMissed(typed: string) {
  const words = missWords(typed);
  if (!keeping || !words || told.has(words) || !supabase) return;
  told.add(words);
  supabase.rpc('search_missed', { p_words: words }).then(
    () => {},
    () => {},
  );
}
