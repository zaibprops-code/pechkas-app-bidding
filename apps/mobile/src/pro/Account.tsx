import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { rupees } from '@pechkas/shared';
import { Loading, Notice } from '../components/ui';
import { Stars } from '../components/Stars';
import { supabase } from '../supabase';
import { fill, useProWords, type ProWords } from '../words';
import { colour, font, shadow } from '../theme';
import { FeeState, type VisitFee } from './OnTheJob';
import { PayPechkas, type Claim } from './PayPechkas';
import { PayAccountCard } from './PayAccount';
import { RecordCard, type ProRecord } from './Record';
import { UnpaidCard, type PaymentJob } from './Unpaid';
import { PayDatesCard, RefundCharges, type PayState, type RefundCharge } from './PayDates';
import { LaunchCard, ReferralCard, type Launch } from './Launch';
import { FormPage } from './Form';
import { OnItsPage } from './OnItsPage';

/**
 * The technician's account with Pechkas (A154, the owner's approved mocks):
 * app/pro/money.tsx is the green top with what he owes and **I have paid**,
 * three numbers and one list of rows; each row opens its part here, on a page
 * of its own (app/pro/account/[part].tsx). Every figure is pro_money() and its
 * neighbours, exactly as before: sums of real rows, and nothing here changes them.
 */

export type Money = {
  ok: true;
  owed_paisa: number;
  credit_limit_paisa: number;
  blocked: boolean;
  commission_bps?: number;
  repeat_commission_bps?: number;
  pay_to: string | null;
  /** When to pay (D36); absent until the database change has run. */
  pay?: PayState;
  refund_charges?: RefundCharge[];
  month: { jobs: number; collected_paisa: number; parts_paisa: number; commission_paisa: number };
  rating: { count: number; avg: number | null; jobs_done: number };
  comments: { stars: number; words: string | null; at: string; ref: string }[];
  lines: { kind: 'commission' | 'settlement' | 'reversal' | 'guarantee_pay' | 'guarantee_charge' | 'payout' | 'visit_fee_cover' | 'visit_fee_refund'; ref: string | null; amount_paisa: number; method: string | null; reference: string | null; at: string }[];
};

export type VisitFees = {
  fees: (VisitFee & { job_id: string; ref: string; customer_first_name: string })[];
  paid_paisa: number;
  waiting_paisa: number;
};

export type AccountPart = 'pay' | 'when' | 'unpaid' | 'paid-to' | 'record' | 'fees' | 'month' | 'lines' | 'launch' | 'bring';

const METHOD: Record<string, string> = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank', cash: 'Cash' };

/** Everything My account shows, read again whenever the screen comes to the front. */
export function useMoney() {
  const [m, setM] = useState<Money | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [fees, setFees] = useState<VisitFees | null>(null);
  const [record, setRecord] = useState<ProRecord | null>(null);
  const [unpaid, setUnpaid] = useState<PaymentJob[]>([]);
  const [launch, setLaunch] = useState<Launch | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [{ data, error }, sent, vf, rec, pj, ln] = await Promise.all([
      supabase.rpc('pro_money'),
      supabase.rpc('my_payment_claims'),
      supabase.rpc('pro_visit_fees'),
      supabase.rpc('pro_record'),
      supabase.rpc('pro_payment_jobs'),
      supabase.rpc('my_launch'),
    ]);
    // An older database without one of these changes answers with an error: then that part simply is not shown.
    setLaunch(ln.data && (ln.data as Launch).ok ? (ln.data as Launch) : null);
    setUnpaid(Array.isArray(pj.data) ? (pj.data as PaymentJob[]) : []);
    setRecord(rec.data && Array.isArray((rec.data as ProRecord).incidents) ? (rec.data as ProRecord) : null);
    setFees(vf.data && Array.isArray((vf.data as VisitFees).fees) ? (vf.data as VisitFees) : null);
    setClaims(Array.isArray(sent.data) ? (sent.data as Claim[]) : []);
    if (error || !data?.ok) setProblem(error ? 'No connection. Pull down to try again.' : (data?.why ?? null));
    else {
      setProblem(null);
      setM(data as Money);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { m, problem, claims, fees, record, unpaid, launch, load };
}

const TITLE = (w: ProWords): Record<AccountPart, string> => ({
  pay: w.iHavePaid,
  when: w.rowWhenPay,
  unpaid: w.rowUnpaid,
  'paid-to': w.rowHowPaid,
  record: w.rowRecord,
  fees: w.rowVisitFees,
  month: w.rowMonth,
  lines: w.rowLines,
  launch: w.rowLaunch,
  bring: w.rowBring,
});

const close = () => (router.canGoBack() ? router.back() : router.replace('/pro/money'));

/** One part of My account, on its own page. */
export function AccountPage({ part }: { part: AccountPart }) {
  const { w } = useProWords();
  const { m, problem, claims, fees, record, unpaid, launch, load } = useMoney();
  if (!m && !problem) return <Loading />;
  return (
    <FormPage onClose={close} bar={<Text style={s.bar}>{w.moneyTitle}</Text>} title={TITLE(w)[part]}>
      <OnItsPage.Provider value>
      <Notice text={problem} />
      {m && part === 'pay' ? (
        <PayPechkas
          owed={m.owed_paisa}
          payTo={m.pay_to}
          claims={claims}
          w={w}
          onSent={load}
          correctDays={m.pay?.correct_days ?? 30}
          strikeDays={m.pay?.strike_days ?? 90}
          paused={Boolean(m.pay?.pay_pause)}
          startOpen={m.owed_paisa > 0 && !claims.some((c) => c.status === 'pending')}
        />
      ) : null}
      {m && part === 'when' ? (
        <>
          {m.pay ? <PayDatesCard pay={m.pay} w={w} /> : null}
          {m.refund_charges ? <RefundCharges items={m.refund_charges} w={w} onChanged={load} /> : null}
        </>
      ) : null}
      {part === 'unpaid' ? <UnpaidCard jobs={unpaid} w={w} onChanged={load} /> : null}
      {part === 'paid-to' ? <PayAccountCard w={w} /> : null}
      {part === 'record' && record ? <RecordCard record={record} w={w} onChanged={load} /> : null}
      {part === 'fees' && fees ? (
        <View style={s.card}>
          <Text style={s.note}>{w.visitFeesHint}</Text>
          <Text style={s.big}>{fill(w.visitFeesTotal, { paid: rupees(fees.paid_paisa), waiting: rupees(fees.waiting_paisa) })}</Text>
          {fees.fees.map((f) => (
            <View key={f.id} style={{ gap: 6 }}>
              <Text style={s.lineText}>
                {f.ref} · {f.customer_first_name}
              </Text>
              <FeeState fee={f} w={w} jobId={f.job_id} onChanged={load} />
            </View>
          ))}
        </View>
      ) : null}
      {m && part === 'month' ? (
        <View style={s.card}>
          <Text style={s.big}>{m.month.jobs === 1 ? w.jobDone : fill(w.jobsDone, { n: m.month.jobs })}</Text>
          <Row k={w.collected} v={rupees(m.month.collected_paisa)} />
          <Row k={w.partsSpent} v={rupees(m.month.parts_paisa)} />
          <Row k={w.feeTotal} v={rupees(m.month.commission_paisa)} />
          {m.commission_bps !== undefined ? <Text style={s.note}>{fill(w.feeLine, { pct: Math.round(m.commission_bps / 100) })}</Text> : null}
          {m.repeat_commission_bps !== undefined && m.repeat_commission_bps !== m.commission_bps ? (
            <Text style={s.note}>{fill(w.feeRepeatRule, { pct: Math.round(m.repeat_commission_bps / 100) })}</Text>
          ) : null}
          {m.comments.length ? <Text style={[s.note, { marginTop: 8 }]}>{w.comments}</Text> : null}
          {m.comments.map((c, i) => (
            <View key={i} style={s.comment}>
              <Stars value={c.stars} size={14} />
              {c.words ? <Text style={s.lineText}>“{c.words}”</Text> : null}
              <Text style={s.note}>{c.ref}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {m && part === 'lines' ? (
        <View style={s.card}>
          {m.lines.length === 0 ? <Text style={s.note}>{w.nothingYet}</Text> : null}
          {m.lines.map((l, i) => (
            <View key={i} style={[s.line, i === 0 && { borderTopWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={s.lineText}>{lineWords(l, w)}</Text>
                <Text style={s.note}>
                  {new Date(l.at).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' })}
                  {l.reference ? ` · ${l.reference}` : ''}
                </Text>
              </View>
              {/* + is what he came to owe, − what he paid off. */}
              <Text style={[s.lineAmount, { color: l.amount_paisa > 0 ? colour.ink : colour.green }]}>
                {l.amount_paisa > 0 ? '+' : '−'} {rupees(Math.abs(l.amount_paisa))}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {part === 'launch' && launch ? <LaunchCard l={launch} w={w} /> : null}
      {part === 'bring' && launch ? <ReferralCard l={launch} w={w} /> : null}
      </OnItsPage.Provider>
    </FormPage>
  );
}

function lineWords(l: Money['lines'][number], w: ProWords): string {
  switch (l.kind) {
    case 'commission':
      return fill(w.lineCommission, { ref: l.ref ?? '' });
    case 'settlement':
      return fill(w.lineSettlement, { method: METHOD[l.method ?? ''] ?? '' });
    case 'guarantee_pay':
      return `Guarantee repair ${l.ref ?? ''}, paid by Pechkas`;
    case 'guarantee_charge':
      return `Guarantee charge, job ${l.ref ?? ''}`;
    case 'payout':
      return `Paid to you by ${METHOD[l.method ?? ''] ?? 'Pechkas'}`;
    case 'visit_fee_cover':
      return `Visit fee ${l.ref ?? ''}, paid by Pechkas`;
    case 'visit_fee_refund':
      return `Visit fee ${l.ref ?? ''}, paid back to the customer`;
    default:
      return w.lineReversal;
  }
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={s.row}>
      <Text style={s.k}>{k}</Text>
      <Text style={s.v}>{v}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { fontFamily: font.displayBold, fontSize: 15, color: colour.ink },
  card: { gap: 8 },
  big: { fontFamily: font.display, fontSize: 20, color: colour.ink },
  note: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  k: { fontFamily: font.body, fontSize: 14, color: colour.steel },
  v: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  comment: { gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colour.rule },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colour.rule },
  lineText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  lineAmount: { fontFamily: font.display, fontSize: 15 },
});
