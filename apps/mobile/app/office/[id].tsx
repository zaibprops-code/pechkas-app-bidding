import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DuoIcon } from '../../src/components/DuoIcon';
import { HelpTop, helpStyles, topInk } from '../../src/components/HelpParts';
import { Press } from '../../src/components/Press';
import { useReports, when } from '../../src/components/Reports';
import { Loading, SystemBars, useScrollEnd } from '../../src/components/ui';
import { useAccount } from '../../src/account';
import { stateOf } from '../../src/support';
import { colour, font, shadow } from '../../src/theme';

/**
 * One conversation with Pechkas Support (A139): what the person wrote, on
 * the right; Support's answer, on the left; or, while it waits, a line
 * saying a notification will come. Write again opens a new message about
 * the same job.
 */
export default function Conversation() {
  const { ready, session, account } = useAccount();
  const pro = account?.role === 'pro';
  const { id } = useLocalSearchParams<{ id: string }>();
  const end = useScrollEnd(28);
  const list = useReports(null);
  const ink = topInk(pro);

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  const r = list.find((x) => x.id === id);
  if (!r) return <Loading />;
  const st = stateOf(r);
  const said = r.kind === 'emergency' ? 'You pressed Emergency.' : r.body;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={pro ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <HelpTop pro={pro} title={st.word}>
          <Text style={[ink.title, { marginTop: 10, fontSize: 24, lineHeight: 29 }]} accessibilityRole="header">
            {r.ref ? [r.trade, r.ref].filter(Boolean).join(' · ') : 'Not about a job'}
          </Text>
        </HelpTop>

        <View style={[helpStyles.body, { gap: 14 }]}>
          {r.kind !== 'office' && said ? (
            <View style={s.mineWrap}>
              <View style={s.mine}>
                <Text style={s.mineText}>{said}</Text>
              </View>
              <Text style={[s.meta, { textAlign: 'right' }]}>You · {when(r.at)}</Text>
            </View>
          ) : null}

          {r.answer ? (
            <View style={s.theirsWrap}>
              <View style={s.who}>
                <View style={s.avatar}>
                  <DuoIcon name="support" size={18} />
                </View>
                <Text style={s.whoText}>Pechkas Support</Text>
              </View>
              <View style={s.theirs}>
                <Text style={s.theirsText}>{r.answer}</Text>
              </View>
              {r.answered_at ? <Text style={s.meta}>{when(r.answered_at)}</Text> : null}
            </View>
          ) : (
            <View style={s.waiting}>
              <Text style={s.waitingText}>
                {r.open ? 'Pechkas Support has your message. You will get a notification when it answers.' : 'Pechkas Support closed this without a written answer.'}
              </Text>
            </View>
          )}

          <Press
            onPress={() => router.push(r.job_id ? { pathname: '/office/write', params: { job: r.job_id } } : '/office/write')}
            accessibilityRole="button"
            sink={0.97}
            style={s.again}
          >
            <Text style={s.againText}>Write again</Text>
          </Press>
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  mineWrap: { alignItems: 'flex-end', gap: 4, marginLeft: 40 },
  mine: { padding: 14, borderRadius: 20, borderBottomRightRadius: 6, backgroundColor: colour.ink },
  mineText: { fontFamily: font.body, fontSize: 15, lineHeight: 22, color: colour.white },
  theirsWrap: { alignItems: 'flex-start', gap: 6, marginRight: 30 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  whoText: { fontFamily: font.display, fontSize: 13.5, color: colour.ink },
  theirs: { padding: 14, borderRadius: 20, borderTopLeftRadius: 6, backgroundColor: colour.white, boxShadow: shadow.card },
  theirsText: { fontFamily: font.body, fontSize: 15, lineHeight: 22, color: colour.ink },
  meta: { fontFamily: font.bodySemi, fontSize: 12, color: colour.steel },
  waiting: { padding: 14, borderRadius: 18, backgroundColor: colour.softYellow },
  waitingText: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: colour.inkSoft },
  again: { minHeight: 50, borderRadius: 25, borderWidth: 1.5, borderColor: 'rgba(20,23,26,0.2)', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  againText: { fontFamily: font.display, fontSize: 15, color: colour.ink },
});
