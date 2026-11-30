import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees } from '@pechkas/shared';
import { Loading, Notice, SystemBars } from '../../src/components/ui';
import { MenuButton } from '../../src/components/Menu';
import { Press } from '../../src/components/Press';
import { DuoRow, RowCard } from '../../src/components/Rows';
import { Glow } from '../../src/components/YellowTop';
import { PayPauseCard } from '../../src/pro/PayPause';
import { BigButton } from '../../src/pro/Form';
import { dayLabel } from '../../src/pro/PayDates';
import { useMoney, type AccountPart } from '../../src/pro/Account';
import { fill, useProWords } from '../../src/words';
import { colour, font, glow, shadow } from '../../src/theme';

/**
 * The technician's account with Pechkas, the inDrive way (A154, the owner's
 * approved mocks): the green top says what he owes, when the next payment is
 * due and **I have paid**; then three real numbers (jobs this month, money
 * collected, his rating); then one list of rows, each opening its part on a
 * page of its own (src/pro/Account.tsx). All of it is read from pro_money()
 * and its neighbours; every figure is a sum of real rows, and nothing here
 * can change any of it. A pause by rule stays here, on top: he must see it.
 */
export default function MoneyScreen() {
  const { w } = useProWords();
  const insets = useSafeAreaInsets();
  const { m, problem, claims, fees, record, unpaid, launch, load } = useMoney();
  const [size, setSize] = useState({ w: 0, h: 0 });

  if (!m && !problem) return <Loading />;
  // A100: unspent referral credit lowers what he owes but is never paid out.
  const promo = launch?.promo_free_paisa ?? 0;
  const owedToHim = m ? Math.max(0, -(m.owed_paisa + promo)) : 0;
  const open = (part: AccountPart) => router.push({ pathname: '/pro/account/[part]', params: { part } });
  const waiting = claims.some((c) => c.status === 'pending');
  const due = m?.pay?.next_due ? dayLabel(m.pay.next_due) : null;

  // Only the rows that have something in them.
  const rows: { key: string; icon: Parameters<typeof DuoRow>[0]['icon']; label: string; value?: string; go: () => void }[] = [];
  if (m?.pay) rows.push({ key: 'when', icon: 'calendar', label: w.rowWhenPay, value: m.owed_paisa > 0 && due ? `${rupees(m.owed_paisa)} · ${due}` : w.rowWhenPayNone, go: () => open('when') });
  if (m && (m.owed_paisa <= 0 || waiting) && claims.length) rows.push({ key: 'pay', icon: 'wallet', label: w.iHavePaid, go: () => open('pay') });
  if (unpaid.length) rows.push({ key: 'unpaid', icon: 'broken', label: w.rowUnpaid, value: w.rowUnpaidHint, go: () => open('unpaid') });
  rows.push({ key: 'paid-to', icon: 'wallet', label: w.rowHowPaid, value: 'JazzCash · Easypaisa', go: () => open('paid-to') });
  if (record) rows.push({ key: 'record', icon: 'clock', label: w.rowRecord, value: `${record.late_arrivals} late · ${record.no_shows} no-show · ${record.days} days`, go: () => open('record') });
  if (fees && fees.fees.length) rows.push({ key: 'fees', icon: 'doc', label: w.rowVisitFees, value: fill(w.visitFeesTotal, { paid: rupees(fees.paid_paisa), waiting: rupees(fees.waiting_paisa) }), go: () => open('fees') });
  if (m) rows.push({ key: 'month', icon: 'jobs', label: w.rowMonth, value: `${rupees(m.month.collected_paisa)} · ${w.feeTotal} ${rupees(m.month.commission_paisa)}`, go: () => open('month') });
  rows.push({ key: 'first', icon: 'shield', label: w.firstJobsRow, value: w.firstJobsRowHint, go: () => router.push('/pro/first-jobs') });
  rows.push({ key: 'checks', icon: 'search', label: w.checksRow, value: w.checksRowHint, go: () => router.push('/pro/checks') });
  if (launch?.eligible && launch.trades.length) rows.push({ key: 'launch', icon: 'tag', label: w.rowLaunch, go: () => open('launch') });
  if (launch?.code) rows.push({ key: 'bring', icon: 'share', label: w.rowBring, value: `${w.referYourCode} ${launch.code}`, go: () => open('bring') });
  if (m) rows.push({ key: 'lines', icon: 'briefcase', label: w.rowLines, go: () => open('lines') });

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colour.white} />}>
        <View
          style={[s.top, { paddingTop: insets.top + 8 }, m?.blocked && s.topBlocked]}
          onLayout={(e) => setSize({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}
        >
          {m?.blocked || !size.w ? null : <Glow width={size.w} height={size.h} stops={glow.green} id="account-top" />}
          <MenuButton />
          {m ? (
            <View style={s.owed}>
              {/* Below nothing, Pechkas owes him: a guarantee repair he did for somebody else. Referral credit
                  (A100) is never money owed to him: it only pays his next fees, so it is said apart. */}
              {m.owed_paisa < 0 && owedToHim > 0 ? (
                <>
                  <Text style={s.owedLabel}>Pechkas owes you</Text>
                  <Text style={s.owedBig}>{rupees(owedToHim)}</Text>
                  <Text style={s.owedSub}>For a guarantee repair. Pechkas Support pays it to you.</Text>
                  {promo > 0 ? <Text style={s.owedSub}>{fill(w.owesYouPlusCredit, { amount: rupees(Math.min(promo, -m.owed_paisa)) })}</Text> : null}
                </>
              ) : m.owed_paisa < 0 ? (
                <>
                  <Text style={s.owedLabel}>{w.creditOnly}</Text>
                  <Text style={s.owedBig}>{rupees(-m.owed_paisa)}</Text>
                  <Text style={s.owedSub}>{w.creditNote}</Text>
                </>
              ) : (
                <>
                  <Text style={s.owedLabel}>{w.owe}</Text>
                  <Text style={s.owedBig}>{rupees(m.owed_paisa)}</Text>
                  {m.blocked ? (
                    <Text style={s.owedSub}>{fill(w.blockedText, { owed: rupees(m.owed_paisa), limit: rupees(m.credit_limit_paisa) })}</Text>
                  ) : due && m.owed_paisa > 0 ? (
                    <Text style={s.owedSub}>{fill(w.owedDue, { date: due })}</Text>
                  ) : null}
                </>
              )}
            </View>
          ) : null}
          {m && m.owed_paisa > 0 && !waiting ? (
            <View style={{ marginTop: 16 }}>
              <BigButton label={w.iHavePaid} onPress={() => open('pay')} />
            </View>
          ) : null}
        </View>

        <View style={{ paddingTop: 14, paddingHorizontal: 16, gap: 14 }}>
          <Notice text={problem} />
          {/* A5: paused by rule after two payments not received in full: why, and his appeal. */}
          {m?.pay?.pay_pause ? <PayPauseCard pause={m.pay.pay_pause} w={w} onChanged={load} /> : null}

          {m ? (
            <View style={s.strip}>
              <Stat big={String(m.month.jobs)} small={w.monthStrip} onPress={() => open('month')} />
              <Stat big={rupees(m.month.collected_paisa)} small={w.collectedStrip} onPress={() => open('month')} />
              <Stat big={m.rating.avg !== null ? `★ ${Number(m.rating.avg).toFixed(1)}` : 'New'} small={w.ratingStrip} onPress={() => router.push('/rating')} />
            </View>
          ) : null}

          <RowCard>
            {rows.map((r, i) => (
              <DuoRow key={r.key} icon={r.icon} label={r.label} value={r.value} onPress={r.go} last={i === rows.length - 1} />
            ))}
          </RowCard>
        </View>
      </ScrollView>
      {/* Scrolled, the list never runs under the clock: a strip of the top's own green sits behind it. */}
      <SystemBars bg={m?.blocked ? colour.brick : colour.green} bottom={false} />
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

function Stat({ big, small, onPress }: { big: string; small: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${big} ${small}`} sink={0.96} style={s.stat}>
      <Text style={s.statBig} numberOfLines={1} adjustsFontSizeToFit>
        {big}
      </Text>
      <Text style={s.statSmall}>{small}</Text>
    </Press>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingBottom: 20, backgroundColor: colour.green, overflow: 'hidden' },
  topBlocked: { backgroundColor: colour.brick },
  owed: { marginTop: 16, gap: 2 },
  owedLabel: { fontFamily: font.bodySemi, fontSize: 14.5, color: colour.white, opacity: 0.85 },
  owedBig: { fontFamily: font.display, fontSize: 40, lineHeight: 48, color: colour.white },
  owedSub: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.white, opacity: 0.85 },
  strip: { flexDirection: 'row', padding: 6, borderRadius: 20, backgroundColor: colour.white, boxShadow: shadow.card },
  stat: { flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  statBig: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  statSmall: { fontFamily: font.bodyMedium, fontSize: 12, color: colour.steel },
});
