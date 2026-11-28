import { Redirect, useLocalSearchParams } from 'expo-router';
import { Loading } from '../../../src/components/ui';
import { useAccount } from '../../../src/account';
import { RequestPage } from '../../../src/pro/Request';

/** A job from the technician's list, on its own page (src/pro/Request.tsx). */
export default function RequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, session } = useAccount();
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  return <RequestPage id={id} />;
}
