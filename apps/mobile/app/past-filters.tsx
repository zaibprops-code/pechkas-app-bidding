import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { FilterPage } from '../src/customer/Past';
import { filterRequest } from '../src/customer/pastFilters';

/** My jobs → Past → the filter button: every filter, on a page of its own (src/customer/Past.tsx, FilterPage). */
export default function PastFilters() {
  const [req] = useState(filterRequest);
  useEffect(() => {
    if (!req) router.back();
  }, [req]);
  if (!req) return null;
  return (
    <FilterPage
      facets={req.facets}
      start={req.start}
      q={req.q}
      tradeName={req.tradeName}
      onClose={() => router.back()}
      onApply={(f) => {
        req.apply(f);
        router.back();
      }}
    />
  );
}
