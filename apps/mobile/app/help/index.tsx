import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HelpTop, Questions, Section, TopicRow, helpStyles, topInk } from '../../src/components/HelpParts';
import { DuoRow } from '../../src/components/Rows';
import { Icon } from '../../src/components/Icon';
import { JobRow } from '../../src/components/SupportParts';
import { Press } from '../../src/components/Press';
import { useReports } from '../../src/components/Reports';
import { Notice, SystemBars, useScrollEnd } from '../../src/components/ui';
import { useAccount } from '../../src/account';
import { proSide, noModeYet, SUPPORT_AFTER_SETUP } from '../../src/side';
import { CUSTOMER_HELP, searchHelp, TECHNICIAN_HELP } from '../../src/help';
import { JOB_STATUS, type OfficeJob } from '../../src/support';
import { supabase } from '../../src/supabase';
import { colour, font, shadow } from '../../src/theme';

/**
 * Help (A139, the owner's design, 28 November 2026, replacing Help and
 * Support as two menu rows): one page the way big apps do it, each part
 * one short card with one thing to do.
 *   1. Search every answer, on the yellow (green) top.
 *   2. Need help with a job? Her last jobs, each opening that job's help
 *      (`help/job.tsx`): what went wrong, the answer, Message Support.
 *   3. Help topics: four, then every one.
 *   4. Pechkas Support: Support messages (how many wait for an answer) and
 *      a message about anything else.
 *   5. In danger? Emergency numbers, one brick row.
 * No hours and no "open now": Support answers in the app and a
 * notification says when.
 */

const JOBS_SHOWN = 3;
const TOPICS_SHOWN = 4;
const FIRST_TOPICS = { customer: ['guarantee', 'paying', 'cancelling', 'account'], technician: ['paid', 'owe', 'first', 'door'] };

export default function Help() {
  const { account, session } = useAccount();
  const pro = proSide(account);
  const topics = pro ? TECHNICIAN_HELP : CUSTOMER_HELP;
  const end = useScrollEnd(28);
  const [q, setQ] = useState('');
  const [jobs, setJobs] = useState<OfficeJob[]>([]);
  const [moreJobs, setMoreJobs] = useState(false);
  const [allTopics, setAllTopics] = useState(false);
  // Support files a message under customer or technician: an account with no mode yet is told what to do first.
  const [wait, setWait] = useState(0);
  const support = (go: () => void) => (noModeYet(account) ? setWait((n) => n + 1) : go());
  const reports = useReports(null);
  const typed = q.trim().length >= 2;
  const found = useMemo(() => (typed ? searchHelp(topics, q) : []), [topics, q, typed]);
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
  const ink = topInk(pro);

  useFocusEffect(
    useCallback(() => {
      if (!supabase || !session) return;
      void supabase.rpc('office_jobs').then(({ data }) => {
        if (Array.isArray(data)) setJobs(data as OfficeJob[]);
      });
    }, [session]),
  );

  const waiting = reports.filter((r) => r.kind !== 'office' && !r.answer && r.open).length;
  const first = FIRST_TOPICS[pro ? 'technician' : 'customer'];
  const shownTopics = allTopics ? topics : first.map((k) => topics.find((t) => t.key === k)).filter((t): t is (typeof topics)[number] => !!t).slice(0, TOPICS_SHOWN);

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={pro ? 'light' : 'dark'} />
      {wait ? <Notice key={wait} text={SUPPORT_AFTER_SETUP} /> : null}
      <ScrollView contentContainerStyle={{ paddingBottom: end }} keyboardShouldPersistTaps="handled">
        <HelpTop pro={pro}>
          <Text style={[ink.title, { marginTop: 10 }]} accessibilityRole="header">
            Help
          </Text>
          <View style={s.box}>
            <Icon name="search" size={20} color={colour.steel} strokeWidth={2.2} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={pro ? 'Search help, e.g. what I owe' : 'Search help, e.g. visit fee'}
              placeholderTextColor={colour.steel}
              accessibilityLabel="Search help"
              autoCorrect={false}
              returnKeyType="search"
              underlineColorAndroid="transparent"
              style={s.input}
            />
            {q ? (
              <Press onPress={() => setQ('')} accessibilityRole="button" accessibilityLabel="Clear the search" hitSlop={10} sink={0.9} style={s.clear}>
                <Icon name="cross" size={13} color={colour.white} strokeWidth={3} />
              </Press>
            ) : null}
          </View>
        </HelpTop>

        <View style={helpStyles.body}>
          {typed ? (
            found.length ? (
              <>
                <Section>
                  {found.length === 1 ? '1 answer' : `${found.length} answers`} for “{q.trim()}”
                </Section>
                <Questions key={q.trim().toLowerCase()} items={found.map((f) => ({ qa: f.qa, topic: f.topic.title }))} words={words} />
              </>
            ) : (
              <View style={s.nothing}>
                <Text style={s.nothingTitle}>No answer has those words</Text>
                <Text style={s.nothingText}>Try another word, or send a message to Pechkas Support.</Text>
              </View>
            )
          ) : (
            <>
              {jobs.length ? (
                <>
                  <Section>Need help with a job?</Section>
                  <View style={s.card}>
                    {(moreJobs ? jobs : jobs.slice(0, JOBS_SHOWN)).map((j, i, all) => (
                      <JobRow
                        key={j.id}
                        trade={j.trade}
                        title={j.title || [j.trade, j.ref].filter(Boolean).join(' · ')}
                        line={[j.ref, JOB_STATUS[j.status]].filter(Boolean).join(' · ')}
                        last={i === all.length - 1 && (moreJobs || jobs.length <= JOBS_SHOWN)}
                        onPress={() => router.push({ pathname: '/help/job', params: { id: j.id } })}
                      />
                    ))}
                    {jobs.length > JOBS_SHOWN && !moreJobs ? (
                      <Press onPress={() => setMoreJobs(true)} accessibilityRole="button" sink={0.98} style={s.more}>
                        <Text style={s.moreText}>Show older jobs</Text>
                      </Press>
                    ) : null}
                  </View>
                </>
              ) : null}

              <Section>Help topics</Section>
              <View style={helpStyles.rowCard}>
                {shownTopics.map((t, i) => (
                  <TopicRow key={t.key} topic={t} last={allTopics && i === shownTopics.length - 1} />
                ))}
                {allTopics ? null : (
                  <Press onPress={() => setAllTopics(true)} accessibilityRole="button" sink={0.98} style={s.more}>
                    <Text style={s.moreText}>See all {topics.length} topics</Text>
                  </Press>
                )}
              </View>

              <Section>Pechkas Support</Section>
              <View style={helpStyles.rowCard}>
                <DuoRow
                  icon="chat"
                  label="Support messages"
                  value={reports.length ? 'Your messages and the answers' : 'Nothing sent yet'}
                  onPress={() => support(() => router.push('/office'))}
                  right={
                    <View style={s.right}>
                      {waiting ? (
                        <View style={s.pill}>
                          <Text style={s.pillText}>{waiting} waiting</Text>
                        </View>
                      ) : null}
                      <Icon name="chevronRight" size={18} color="#9aa1a6" strokeWidth={2.2} />
                    </View>
                  }
                />
                <DuoRow icon="support" label="Message Support" value="About anything that is not one job" onPress={() => support(() => router.push('/office/write'))} last />
              </View>
            </>
          )}

          <View style={[helpStyles.rowCard, { marginTop: 6 }]}>
            <DuoRow icon="shield" label="In danger?" value="Emergency numbers and safety" onPress={() => router.push('/safety')} danger last />
          </View>
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, marginTop: 14, paddingLeft: 16, paddingRight: 10, borderRadius: 18, backgroundColor: colour.white, boxShadow: '0px 4px 14px rgba(20, 23, 26, 0.08)' },
  input: { flex: 1, minHeight: 52, fontFamily: font.bodySemi, fontSize: 15.5, color: colour.ink, padding: 0 },
  clear: { width: 26, height: 26, borderRadius: 13, backgroundColor: colour.steel, alignItems: 'center', justifyContent: 'center' },
  card: { paddingHorizontal: 14, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  more: { minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: font.display, fontSize: 14, color: colour.ink },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colour.yellow },
  pillText: { fontFamily: font.display, fontSize: 12, color: colour.ink },
  nothing: { gap: 8, padding: 18, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  nothingTitle: { fontFamily: font.display, fontSize: 17, color: colour.ink },
  nothingText: { fontFamily: font.body, fontSize: 14.5, lineHeight: 21, color: colour.steel },
});
