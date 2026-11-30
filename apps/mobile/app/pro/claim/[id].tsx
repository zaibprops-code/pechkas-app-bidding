import { Redirect, useLocalSearchParams } from 'expo-router';
import { Loading } from '../../../src/components/ui';
import { useAccount } from '../../../src/account';
import { ClaimPage } from '../../../src/pro/Claims';

/** One guarantee claim on his work, on a page of its own (A155): src/pro/Claims.tsx. */
export default function Page() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, session } = useAccount();
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  return <ClaimPage id={String(id)} />;
}
