import { ask } from '../supabase';
import { readPoint, readSuggestions, type Suggestion } from './placewords';

/**
 * The two asks of the name search (A166). Both go to the database, never to
 * Google from the phone: the key stays in Supabase, Google is not told who is
 * asking, and the database keeps the count that stops at Google's free
 * amount. Neither can throw.
 */
export async function suggestPlaces(words: string, token: string): Promise<Suggestion[] | 'off'> {
  try {
    return readSuggestions(await ask('place_suggest', { p_words: words, p_session: token }));
  } catch {
    return 'off';
  }
}

export async function placePoint(id: string, token: string): Promise<{ latitude: number; longitude: number } | null> {
  try {
    return readPoint(await ask('place_point', { p_place: id, p_session: token }));
  } catch {
    return null;
  }
}
