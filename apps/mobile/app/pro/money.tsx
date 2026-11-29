import { DuoIcon, type DuoName } from '../../src/components/DuoIcon';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees } from '@pechkas/shared';
import { Hero, Loading, Notice, SystemBars } from '../../src/components/ui';
import { MenuButton } from '../../src/components/Menu';
import { DuoRow, RowCard } from '../../src/components/Rows';
import { Stars } from '../../src/components/Stars';
import { PayPechkas, type Claim } from '../../src/pro/PayPechkas';
import { PayAccountCard } from '../../src/pro/PayAccount';
import { FeeState, type VisitFee } from '../../src/pro/OnTheJob';
import { RecordCard, type ProRecord } from '../../src/pro/Record';
import { UnpaidCard, type PaymentJob } from '../../src/pro/Unpaid';
import { PayDatesCard, RefundCharges, type PayState, type RefundCharge } from '../../src/pro/PayDates';
import { PayPauseCard } from '../../src/pro/PayPause';
import { LaunchCard, ReferralCard, type Launch } from '../../src/pro/Launch';
import { supabase } from '../../src/supabase';
import { fill, useProWords } from '../../src/words';
import { colour, font, radius } from '../../src/theme';

/**
 * The technician's account with Pechkas: what he owes, whether that stops
 * him offering, how to pay, this month's work, his stars and every line.
 * All of it is read from pro_money(); every figure is a sum of real rows,
 * and nothing here can change any of it.
 */

type Money = {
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

const METHOD: Record<string, string> = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank', cash: 'Cash' };

type VisitFees = {
  fees: (VisitFee & { job_id: string; ref: string; customer_first_name: string })[];
  paid_paisa: number;
  waiting_paisa: number;
};

export default function MoneyScreen() {
  const { w } = useProWords();
  const insets = useSafeAreaInsets();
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
    // D38: a database without the launch-offers change answers with an error: then there are no launch cards.
    setLaunch(ln.data && (ln.data as Launch).ok ? (ln.data as Launch) : null);
    // A database without the payment-disputes change (D35) answers with an error: then there is no card.
    setUnpaid(Array.isArray(pj.data) ? (pj.data as PaymentJob[]) : []);
    // A database without the cancellations change answers with an error: then there is no record card.
    setRecord(rec.data && Array.isArray((rec.data as ProRecord).incidents) ? (rec.data as ProRecord) : null);
    // A database without the visit-fee change answers with an error: then there is simply no card.
    setFees(vf.data && Array.isArray((vf.data as VisitFees).fees) ? (vf.data as VisitFees) : null);
    // A database without the Pay Pechkas change answers with an error: then there is simply no list.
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

  if (!m && !problem) return <Loading />;
  // A100: unspent referral credit lowers what he owes but is never paid out.
  const promo = launch?.promo_free_paisa ?? 0;
  const owedToHim = m ? Math.max(0, -(m.owed_paisa + promo)) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colour.green} />}
      >
        <Hero title={w.moneyTitle} left={<MenuButton />} />
        <View style={{ paddingTop: 18, paddingHorizontal: 16, gap: 14 }}>
        <Notice text={problem} />

        {m ? (
          <>
            <View style={[s.owed, m.blocked && s.owedBlocked]}>
              <View style={s.owedTop}>
                <View style={{ flex: 1 }}>
                  {/* Below nothing, Pechkas owes him: a guarantee repair he did for somebody else. Referral credit (A100)
                      is never money owed to him: it only pays his next fees, so it is said apart. */}
                  {m.owed_paisa < 0 && owedToHim > 0 ? (
                    <>
                      <Text style={[s.owedLabel, m.blocked && { color: colour.white }]}>Pechkas owes you</Text>
                      <Text style={[s.owedBig, m.blocked && { color: colour.white }]}>{rupees(owedToHim)}</Text>
                      <Text style={s.owedLabel}>For a guarantee repair. Pechkas Support pays it to you.</Text>
                      {promo > 0 ? <Text style={s.owedLabel}>{fill(w.owesYouPlusCredit, { amount: rupees(Math.min(promo, -m.owed_paisa)) })}</Text> : null}
                    </>
                  ) : m.owed_paisa < 0 ? (
                    <>
                      <Text style={s.owedLabel}>{w.creditOnly}</Text>
                      <Text style={s.owedBig}>{rupees(-m.owed_paisa)}</Text>
                      <Text style={s.owedLabel}>{w.creditNote}</Text>
                    </>
                  ) : (
                    <>
                      <Text style={[s.owedLabel, m.blocked && { color: colour.white }]}>{w.owe}</Text>
                      <Text style={[s.owedBig, m.blocked && { color: colour.white }]}>{rupees(m.owed_paisa)}</Text>
                    </>
                  )}
                </View>
                <View style={s.owedIcon}>
                  <DuoIcon name="wallet" size={28} accent={colour.white} />
                </View>
              </View>
              {m.blocked ? (
                <Text style={s.blockedText}>{fill(w.blockedText, { owed: rupees(m.owed_paisa), limit: rupees(m.credit_limit_paisa) })}</Text>
              ) : null}
            </View>

            {/* A5: paused by rule after two payments not received in full: why, and his appeal. */}
            {m.pay?.pay_pause ? <PayPauseCard pause={m.pay.pay_pause} w={w} onChanged={load} /> : null}

            {/* D38: his launch rate, and his code for bringing in another technician. */}
            {launch ? <LaunchCard l={launch} w={w} /> : null}
            {launch ? <ReferralCard l={launch} w={w} /> : null}

            {/* D37: his first jobs and what each trade opens, and checks he is asked to do. */}
            <RowCard>
              <DuoRow icon="shield" label={w.firstJobsRow} value={w.firstJobsRowHint} onPress={() => router.push('/pro/first-jobs')} />
              <DuoRow icon="search" label={w.checksRow} value={w.checksRowHint} onPress={() => router.push('/pro/checks')} last />
            </RowCard>

            {m.pay ? <PayDatesCard pay={m.pay} w={w} /> : null}

            <PayPechkas
              owed={m.owed_paisa}
              payTo={m.pay_to}
              claims={claims}
              w={w}
              onSent={load}
              correctDays={m.pay?.correct_days ?? 30}
              strikeDays={m.pay?.strike_days ?? 90}
              paused={Boolean(m.pay?.pay_pause)}
            />

            {/* A151: his own JazzCash or Easypaisa number, for customers to pay him directly. */}
            <PayAccountCard w={w} />

            <UnpaidCard jobs={unpaid} w={w} onChanged={load} />

            {m.refund_charges ? <RefundCharges items={m.refund_charges} w={w} onChanged={load} /> : null}

            <View style={s.card}>
              <CardHead icon="jobs" title={w.thisMonth} />
              <Text style={s.big}>{m.month.jobs === 1 ? w.jobDone : fill(w.jobsDone, { n: m.month.jobs })}</Text>
              <Row k={w.collected} v={rupees(m.month.collected_paisa)} />
              <Row k={w.partsSpent} v={rupees(m.month.parts_paisa)} />
              <Row k={w.feeTotal} v={rupees(m.month.commission_paisa)} />
              {m.commission_bps !== undefined ? <Text style={s.note}>{fill(w.feeLine, { pct: Math.round(m.commission_bps / 100) })}</Text> : null}
              {m.repeat_commission_bps !== undefined && m.repeat_commission_bps !== m.commission_bps ? (
                <Text style={s.note}>{fill(w.feeRepeatRule, { pct: Math.round(m.repeat_commission_bps / 100) })}</Text>
              ) : null}
            </View>

            <View style={s.card}>
              <CardHead icon="star" title={w.myRating} />
              {m.rating.avg !== null ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Stars value={Math.round(m.rating.avg)} size={22} />
                  <Text style={s.big}>{Number(m.rating.avg).toFixed(1)}</Text>
                  <Text style={s.note}>{fill(w.ratingFrom, { n: m.rating.count })}</Text>
                </View>
              ) : (
                <Text style={s.note}>{w.ratingNew}</Text>
              )}
              {m.comments.length ? <Text style={[s.cardTitle, { marginTop: 6 }]}>{w.comments}</Text> : null}
              {m.comments.map((c, i) => (
                <View key={i} style={s.comment}>
                  <Stars value={c.stars} size={14} />
                  {c.words ? <Text style={s.commentText}>“{c.words}”</Text> : null}
                  <Text style={s.note}>{c.ref}</Text>
                </View>
              ))}
            </View>

            {record ? <RecordCard record={record} w={w} onChanged={load} /> : null}

            {fees && fees.fees.length ? (
              <View style={s.card}>
                <CardHead icon="wallet" title={w.visitFeesTitle} />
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

            <View style={s.card}>
              <CardHead icon="briefcase" title={w.lines} />
              {m.lines.length === 0 ? <Text style={s.note}>{w.nothingYet}</Text> : null}
              {m.lines.map((l, i) => (
                <View key={i} style={s.line}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.lineText}>
                      {l.kind === 'commission'
                        ? fill(w.lineCommission, { ref: l.ref ?? '' })
                        : l.kind === 'settlement'
                          ? fill(w.lineSettlement, { method: METHOD[l.method ?? ''] ?? '' })
                          : l.kind === 'guarantee_pay'
                            ? `Guarantee repair ${l.ref ?? ''}, paid by Pechkas`
                            : l.kind === 'guarantee_charge'
                              ? `Guarantee charge, job ${l.ref ?? ''}`
                              : l.kind === 'payout'
                                ? `Paid to you by ${METHOD[l.method ?? ''] ?? 'Pechkas'}`
                                : l.kind === 'visit_fee_cover'
                                  ? `Visit fee ${l.ref ?? ''}, paid by Pechkas`
                                  : l.kind === 'visit_fee_refund'
                                    ? `Visit fee ${l.ref ?? ''}, paid back to the customer`
                                    : w.lineReversal}
                    </Text>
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
          </>
        ) : null}

        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} />
    </View>
  );
}

/** A card's heading: a two-tone icon on a soft tile and the title, as on home and in the menu. */
function CardHead({ icon, title }: { icon: DuoName; title: string }) {
  return (
    <View style={s.head}>
      <View style={s.soft}>
        <DuoIcon name={icon} size={22} />
      </View>
      <Text style={s.headText} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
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
  owed: { gap: 6, padding: 18, borderRadius: 24, backgroundColor: colour.yellow },
  owedTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  owedIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: 'rgba(20, 23, 26, 0.08)', alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  soft: { width: 38, height: 38, borderRadius: 12, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  headText: { flex: 1, fontFamily: font.display, fontSize: 17, color: colour.ink },
  owedBlocked: { backgroundColor: colour.brick },
  owedLabel: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  owedBig: { fontFamily: font.display, fontSize: 34, color: colour.ink },
  blockedText: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.white },
  card: { gap: 8, padding: 16, borderRadius: 22, backgroundColor: colour.white, boxShadow: '0px 2px 10px rgba(20, 23, 26, 0.04)' },
  cardTitle: { fontFamily: font.bodySemi, fontSize: 14, color: colour.steel },
  big: { fontFamily: font.display, fontSize: 20, color: colour.ink },
  note: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  k: { fontFamily: font.body, fontSize: 14, color: colour.steel },
  v: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  comment: { gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colour.rule },
  commentText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.ink },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colour.rule },
  lineText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  lineAmount: { fontFamily: font.display, fontSize: 15 },
});
