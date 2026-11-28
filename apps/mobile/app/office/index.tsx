import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DAY_OPENS_HOUR, pkNow } from '@pechkas/shared';
import { DuoIcon } from '../../src/components/DuoIcon';
import { HelpTop, Section, helpStyles, topInk } from '../../src/components/HelpParts';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { ReportItem, useReports } from '../../src/components/Reports';
import { Loading, SystemBars, useScrollEnd } from '../../src/components/ui';
import { useAccount } from '../../src/account';
import { colour, font, shadow } from '../../src/theme';

/**
 * Support (the owner's design, 28 November 2026, after comparing it with
 * other apps' support pages): one page that says how the office is reached
 * and what happens after, then everything this person has told it. The
 * office is reached only here, in the app — no call, no WhatsApp, either way
 * (the owner's rule, 25 November 2026). Writing is its own page,
 * `office/write.tsx`; a job's "Write to the office" opens that page with the
 * job chosen (`toOffice(job)`), and a tapped `office_answer` or
 * `office_wrote` notification opens this one.
 *
 * Every line here is a rule the app already keeps: the office's hours are
 * the app's day (7am to 10pm), the notification says only that an answer
 * came, and `write_to_office()` refuses a CNIC number.
 */

/** The office's day: the app's own day, 7am to 10pm on Pakistan's clock. */
const OFFICE_CLOSES_HOUR = 22;
const SHOWN = 3;

export default function Support() {
  const { ready, session, account } = useAccount();
  const pro = account?.role === 'pro';
  const end = useScrollEnd(28);
  const list = useReports(null);
  const [all, setAll] = useState(false);
  const ink = topInk(pro);

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;

  const hour = pkNow().hour;
  const open = hour >= DAY_OPENS_HOUR && hour < OFFICE_CLOSES_HOUR;
  const waiting = list.filter((r) => r.kind !== 'office' && !r.answer && r.open).length;
  const shown = all ? list : list.slice(0, SHOWN);

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={pro ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <HelpTop pro={pro}>
          <Text style={[ink.title, { marginTop: 10 }]} accessibilityRole="header">
            Support
          </Text>
          <Text style={ink.line}>Pechkas Support answers here, in the app. It never calls.</Text>
        </HelpTop>

        <View style={helpStyles.body}>
          {/* The one thing most people came for, first and biggest. */}
          <View style={s.card}>
            <View style={s.head}>
              <View style={s.bigTile}>
                <DuoIcon name="chat" size={28} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={s.cardTitle}>Write to Pechkas Support</Text>
                <Text style={s.cardLine}>About a job, a payment, your account or anything else.</Text>
              </View>
            </View>
            <View style={[s.hours, open ? s.hoursOpen : s.hoursShut]}>
              <View style={[s.dot, { backgroundColor: open ? colour.green : colour.steel }]} />
              <Text style={[s.hoursText, open && { color: colour.green }]}>
                {open ? 'Open now' : 'Closed now'} · <Text style={s.hoursQuiet}>7am to 10pm daily</Text>
              </Text>
            </View>
            <Press onPress={() => router.push('/office/write')} accessibilityRole="button" sink={0.97} style={s.write}>
              <Text style={s.writeText}>Write a message</Text>
              <Icon name="arrowRight" size={20} color={colour.white} strokeWidth={2.4} />
            </Press>
          </View>

          <View style={s.tips}>
            <View style={s.tipsHead}>
              <DuoIcon name="doc" size={20} />
              <Text style={s.tipsTitle}>Before you write</Text>
            </View>
            <Tip>Choose the job it is about, so Support sees the job with your message.</Tip>
            <Tip>Say what happened and what you need, in a few lines.</Tip>
            <Tip>Never write a CNIC number, a password or a sign-in code.</Tip>
          </View>

          <Section>Other help</Section>
          <View style={s.pair}>
            <Tile icon="help" title="Help answers" line="Quick answers to common questions" onPress={() => router.push('/help')} />
            <Tile icon="shield" title="In danger?" line="Emergency numbers and safety" onPress={() => router.push('/safety')} />
          </View>

          <Section>What happens next</Section>
          <View style={s.steps}>
            <Step n={1} title="Support reads it" line="With the job it is about, if you chose one." />
            <Step n={2} title="You are told" line="A notification says an answer has come. It never shows the words." />
            <Step n={3} title="Read the answer here" line="Under Your messages, and on the job too." last />
          </View>

          {list.length ? (
            <>
              <View style={s.listHead}>
                <Text style={s.listTitle} accessibilityRole="header">
                  Your messages
                </Text>
                {waiting ? (
                  <View style={s.pill}>
                    <Text style={s.pillText}>{waiting} waiting</Text>
                  </View>
                ) : null}
              </View>
              {shown.map((r) => (
                <ReportItem key={r.id} r={r} withJob white />
              ))}
              {list.length > SHOWN && !all ? (
                <Press onPress={() => setAll(true)} accessibilityRole="button" sink={0.97} style={s.more}>
                  <Text style={s.moreText}>Show all {list.length} messages</Text>
                </Press>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

function Tip({ children }: { children: string }) {
  return (
    <View style={s.tip}>
      <View style={s.tick}>
        <Icon name="check" size={13} color={colour.white} strokeWidth={3} />
      </View>
      <Text style={s.tipText}>{children}</Text>
    </View>
  );
}

function Tile({ icon, title, line, onPress }: { icon: 'help' | 'shield'; title: string; line: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" sink={0.97} style={s.tile}>
      <View style={s.tileIcon}>
        <DuoIcon name={icon} size={24} />
      </View>
      <Text style={s.tileTitle}>{title}</Text>
      <Text style={s.tileLine}>{line}</Text>
    </Press>
  );
}

function Step({ n, title, line, last = false }: { n: number; title: string; line: string; last?: boolean }) {
  return (
    <View style={s.step}>
      <View style={s.rail}>
        <View style={s.num}>
          <Text style={s.numText}>{n}</Text>
        </View>
        {last ? null : <View style={s.line} />}
      </View>
      <View style={{ flex: 1, gap: 2, paddingBottom: last ? 0 : 16 }}>
        <Text style={s.stepTitle}>{title}</Text>
        <Text style={s.stepLine}>{line}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { gap: 14, padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  bigTile: { width: 56, height: 56, borderRadius: 18, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: font.display, fontSize: 19, color: colour.ink },
  cardLine: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.inkSoft },
  hours: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  hoursOpen: { backgroundColor: colour.greenSoft },
  hoursShut: { backgroundColor: colour.canvas },
  dot: { width: 8, height: 8, borderRadius: 4 },
  hoursText: { flex: 1, fontFamily: font.displayBold, fontSize: 13.5, color: colour.inkSoft },
  hoursQuiet: { fontFamily: font.bodySemi, color: colour.inkSoft },
  write: { minHeight: 54, borderRadius: 27, backgroundColor: colour.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  writeText: { fontFamily: font.display, fontSize: 16, color: colour.white },
  tips: { gap: 10, padding: 16, borderRadius: 24, backgroundColor: colour.softYellow },
  tipsHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tipsTitle: { fontFamily: font.display, fontSize: 15.5, color: colour.ink },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tick: { width: 20, height: 20, borderRadius: 10, marginTop: 1, backgroundColor: colour.green, alignItems: 'center', justifyContent: 'center' },
  tipText: { flex: 1, fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.ink },
  pair: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, minWidth: 0, gap: 4, padding: 14, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card },
  tileIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileTitle: { fontFamily: font.display, fontSize: 15, color: colour.ink },
  tileLine: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  steps: { padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  step: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: 28 },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: font.display, fontSize: 13.5, color: colour.ink },
  line: { flex: 1, width: 2, marginVertical: 4, borderRadius: 1, backgroundColor: colour.rule },
  stepTitle: { fontFamily: font.display, fontSize: 15, color: colour.ink, marginTop: 4 },
  stepLine: { fontFamily: font.body, fontSize: 13.5, lineHeight: 19, color: colour.inkSoft },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginHorizontal: 6 },
  listTitle: { fontFamily: font.display, fontSize: 13, color: colour.steel },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colour.yellow },
  pillText: { fontFamily: font.display, fontSize: 12, color: colour.ink },
  more: { minHeight: 48, borderRadius: 24, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.card },
  moreText: { fontFamily: font.display, fontSize: 14, color: colour.ink },
});
