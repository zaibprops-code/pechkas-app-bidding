import { Redirect, useLocalSearchParams } from 'expo-router';
import { Loading } from '../../../src/components/ui';
import { useAccount } from '../../../src/account';
import { JobPage } from '../../../src/pro/JobPages';

/** A page of a job in progress (A154): src/pro/JobPages.tsx. */
export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, session } = useAccount();
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  return <JobPage id={String(id)} kind="cant-get-in" />;
}
