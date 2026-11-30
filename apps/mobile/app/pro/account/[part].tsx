import { Redirect, useLocalSearchParams } from 'expo-router';
import { Loading } from '../../../src/components/ui';
import { useAccount } from '../../../src/account';
import { AccountPage, type AccountPart } from '../../../src/pro/Account';

const PARTS: AccountPart[] = ['pay', 'when', 'unpaid', 'paid-to', 'record', 'fees', 'month', 'lines', 'launch', 'bring'];

/** One part of the technician's My account, on a page of its own (A154): src/pro/Account.tsx. */
export default function Page() {
  const { part } = useLocalSearchParams<{ part: string }>();
  const { ready, session } = useAccount();
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  if (!PARTS.includes(part as AccountPart)) return <Redirect href="/pro/money" />;
  return <AccountPage part={part as AccountPart} />;
}
