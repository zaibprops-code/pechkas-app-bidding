import { router } from 'expo-router';
import type { Facets, Filters } from './Past';

/**
 * Handing the filters to their own page (app/past-filters.tsx) and back.
 * Past stays open underneath, so the page is given what Past already knows —
 * what her jobs offer, the filters on now and what she has typed — and the
 * filters she chooses are handed straight back. Nothing is kept anywhere: if
 * the page opens with nothing handed to it (the phone closed the app in
 * between), it simply goes back.
 */
export type FilterRequest = { facets: Facets; start: Filters; q: string; tradeName: (slug: string) => string; apply: (f: Filters) => void };

let pending: FilterRequest | null = null;

export function openFilters(req: FilterRequest) {
  pending = req;
  router.push('/past-filters');
}

export function filterRequest(): FilterRequest | null {
  return pending;
}
