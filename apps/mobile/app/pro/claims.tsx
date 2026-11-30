import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loading, Notice, SystemBars } from '../../src/components/ui';
import { DuoIcon } from '../../src/components/DuoIcon';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { supabase } from '../../src/supabase';
import { useProWords } from '../../src/words';
import { colour, font, shadow } from '../../src/theme';
import { GreenTop } from '../../src/pro/GreenTop';
import { STATUS, at, type Claim } from '../../src/pro/Claims';

/**
 * His guarantee claims (A155): the green top, the ones that need him first
 * with what to do and by when, then the ones closed recently. A tap opens
 * the claim on its own page (src/pro/Claims.tsx, app/pro/claim/[id].tsx).
 * Before he accepts he has her first name and the sector only; once he is
 * coming, the address and her number, as with any job (pro_claims()).
 */
export default function Claims() {
  const insets = useSafeAreaInsets();
  const { w } = useProWords();
  const [rows, setRows] = useState<Claim[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('pro_claims');
    if (error) return setProblem('No connection. Pull down to try again.');
    setProblem(null);
    setRows((data as Claim[]) ?? []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!rows && !problem) return <Loading />;
  const open = (rows ?? []).filter(
    (c) => !['fixed', 'not_covered'].includes(c.status) || c.can_appeal || (c.appeal_at && !c.appeal_outcome) || (c.charge_paisa && !c.charge_final && c.appeal_outcome !== 'cancelled'),
  );
  const closed = (rows ?? []).filter((c) => !open.includes(c));

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colour.white} />}>
        <GreenTop menu title={w.claimsTitle} sub="When a customer says a fault on your work has come back." />
        <View style={{ paddingTop: 14, paddingHorizontal: 16, gap: 12 }}>
          <Notice text={problem} />
          {rows && !rows.length ? (
            <View style={s.empty}>
              <View style={s.emptyTile}>
                <DuoIcon name="medal" size={30} />
              </View>
              <Text style={s.emptyTitle}>No guarantee claims</Text>
              <Text style={s.emptyText}>Good work keeps it that way. If a customer claims, you are told at once and have 24 hours to answer.</Text>
            </View>
          ) : null}
          {open.length ? <Text style={s.section}>Needs you</Text> : null}
          {open.map((c) => (
            <Row key={c.id} c={c} />
          ))}
          {closed.length ? <Text style={s.section}>Closed recently</Text> : null}
          {closed.map((c) => (
            <Row key={c.id} c={c} />
          ))}
        </View>
      </ScrollView>
      <SystemBars bg={colour.green} bottom={false} />
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

function Row({ c }: { c: Claim }) {
  const now = c.can_answer || c.status === 'waiting' || c.status === 'coming' || c.can_appeal;
  const line = c.can_answer || c.status === 'waiting' ? `by ${at(c.answer_due)}` : c.status === 'coming' && c.visit_date ? 'Go back and fix it' : null;
  return (
    <Press onPress={() => router.push({ pathname: '/pro/claim/[id]', params: { id: c.id } })} accessibilityRole="button" accessibilityLabel={`${c.title}, ${STATUS[c.status]}`} sink={0.98} style={[s.card, now && s.cardNow, c.blocks && s.cardBlocking]}>
      <View style={s.head}>
        <View style={s.tile}>
          <DuoIcon name="medal" size={24} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.title} numberOfLines={2}>
            {c.title}
          </Text>
          <Text style={s.sub}>
            {c.customer_first_name} · {c.ref} · {c.sector}
          </Text>
        </View>
        <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
      </View>
      <View style={[s.state, now ? s.stateNow : null, c.late || c.blocks ? s.stateBad : null]}>
        <Text style={[s.stateText, c.late || c.blocks ? { color: colour.brick } : null]}>{c.can_appeal ? 'You can appeal the charge' : STATUS[c.status]}</Text>
        {line ? <Text style={[s.stateText, c.late ? { color: colour.brick } : null]}>{line}</Text> : null}
      </View>
    </Press>
  );
}

const s = StyleSheet.create({
  section: { fontFamily: font.bodySemi, fontSize: 15, color: colour.steel, marginTop: 4, paddingHorizontal: 2 },
  empty: { alignItems: 'center', gap: 8, padding: 22, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card },
  emptyTile: { width: 64, height: 64, borderRadius: 32, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  emptyText: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.steel, textAlign: 'center' },
  card: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card },
  cardNow: { borderWidth: 2, borderColor: colour.yellow },
  cardBlocking: { borderColor: colour.brick },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 46, height: 46, borderRadius: 23, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.displayBold, fontSize: 16, lineHeight: 21, color: colour.ink },
  sub: { fontFamily: font.bodyMedium, fontSize: 13, color: colour.steel },
  state: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: colour.canvas },
  stateNow: { backgroundColor: colour.softYellow },
  stateBad: { backgroundColor: colour.softBrick },
  stateText: { flexShrink: 1, fontFamily: font.bodySemi, fontSize: 13.5, color: colour.onYellow },
});
