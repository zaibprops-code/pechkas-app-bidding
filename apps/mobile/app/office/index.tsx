import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HelpTop, helpStyles, topInk } from '../../src/components/HelpParts';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { useReports } from '../../src/components/Reports';
import { JobRow } from '../../src/components/SupportParts';
import { Loading, SystemBars, useScrollEnd } from '../../src/components/ui';
import { useAccount } from '../../src/account';
import { stateOf } from '../../src/support';
import { colour, font, shadow } from '../../src/theme';

/**
 * Support messages (A139): everything this person told Pechkas Support and
 * what it answered, as an inbox — one row each, newest first, with whether
 * it is waiting or answered; a row opens the conversation
 * (`office/[id].tsx`). A tapped `office_answer` or `office_wrote`
 * notification opens this page. New message is the one button.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "28 Nov", on Pakistan's clock. */
const day = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600 * 1000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};

export default function SupportMessages() {
  const { ready, session, account } = useAccount();
  const pro = account?.role === 'pro';
  const end = useScrollEnd(28);
  const list = useReports(null);
  const ink = topInk(pro);

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={pro ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <HelpTop pro={pro}>
          <Text style={[ink.title, { marginTop: 10 }]} accessibilityRole="header">
            Support messages
          </Text>
          <Text style={ink.line}>Answers come here, with a notification.</Text>
        </HelpTop>

        <View style={helpStyles.body}>
          <Press onPress={() => router.push('/office/write')} accessibilityRole="button" sink={0.97} style={s.newButton}>
            <Icon name="pencil" size={18} color={colour.white} strokeWidth={2.4} />
            <Text style={s.newText}>New message</Text>
          </Press>

          {list.length ? (
            <View style={s.card}>
              {list.map((r, i) => {
                const st = stateOf(r);
                const said = r.kind === 'office' ? r.answer : r.body;
                return (
                  <JobRow
                    key={r.id}
                    trade={r.trade}
                    title={r.ref ? [r.trade, r.ref].filter(Boolean).join(' · ') : 'Not about a job'}
                    line={`${day(r.at)} · ${said ?? ''}`}
                    lines={2}
                    last={i === list.length - 1}
                    onPress={() => router.push({ pathname: '/office/[id]', params: { id: r.id } })}
                    right={
                      <View style={[s.pill, st.tone === 'wait' ? s.pillWait : st.tone === 'done' ? s.pillDone : s.pillQuiet]}>
                        <Text style={[s.pillText, st.tone === 'done' && { color: colour.green }]}>{st.word}</Text>
                      </View>
                    }
                  />
                );
              })}
            </View>
          ) : (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>No messages yet</Text>
              <Text style={s.emptyText}>When you write to Pechkas Support, your message and its answer are kept here.</Text>
            </View>
          )}
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  newButton: { minHeight: 52, borderRadius: 26, backgroundColor: colour.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  newText: { fontFamily: font.display, fontSize: 15.5, color: colour.white },
  card: { paddingHorizontal: 14, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  pillWait: { backgroundColor: colour.softYellow },
  pillDone: { backgroundColor: colour.greenSoft },
  pillQuiet: { backgroundColor: colour.canvas },
  pillText: { fontFamily: font.display, fontSize: 12, color: colour.ink },
  empty: { gap: 6, padding: 18, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  emptyTitle: { fontFamily: font.display, fontSize: 17, color: colour.ink },
  emptyText: { fontFamily: font.body, fontSize: 14.5, lineHeight: 21, color: colour.steel },
});
