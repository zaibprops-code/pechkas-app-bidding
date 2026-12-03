import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HelpTop, Section, helpStyles, topInk } from '../../src/components/HelpParts';
import { DuoIcon } from '../../src/components/DuoIcon';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { AnswerText, useTradeSlug } from '../../src/components/SupportParts';
import { Loading, SystemBars, useScrollEnd } from '../../src/components/ui';
import { TradeTile } from '../../src/customer/bits';
import { useAccount } from '../../src/account';
import { proSide } from '../../src/side';
import { answerTo, JOB_STATUS, problemsFor, type OfficeJob, type Problem } from '../../src/support';
import { supabase } from '../../src/supabase';
import { colour, font, shadow } from '../../src/theme';

/**
 * Help with one job (A139): the job on the top, then "What went wrong?" as
 * a short list of problems for where the job stands (`problemsFor()`). One
 * opens at a time: Help's own answer, then **Message Support** about this,
 * which opens the message with the job and the problem already chosen.
 * "Something else" goes straight to the message.
 */
export default function JobHelp() {
  const { ready, session, account } = useAccount();
  const pro = proSide(account);
  const { id } = useLocalSearchParams<{ id: string }>();
  const end = useScrollEnd(28);
  const ink = topInk(pro);
  const slugOf = useTradeSlug();
  const [job, setJob] = useState<OfficeJob | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!supabase || !session) return;
      void supabase.rpc('office_jobs').then(({ data }) => {
        if (Array.isArray(data)) setJob((data as OfficeJob[]).find((j) => j.id === id) ?? null);
      });
    }, [session, id]),
  );

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  if (!job) return <Loading />;

  const slug = slugOf(job.trade);
  // A problem shown best in a photo (damage) opens the message with the photo and voice note first.
  const message = (p: Problem) => router.push({ pathname: '/office/write', params: { job: job.id, about: p.title, ...(p.photo ? { show: '1' } : {}) } });

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={pro ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <HelpTop pro={pro}>
          <View style={s.jobHead}>
            {slug ? <TradeTile trade={slug} job={job.title} size={64} /> : null}
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={[s.jobTitle, pro && { color: colour.white }]} accessibilityRole="header">
                {job.title}
              </Text>
              <Text style={ink.line}>{[job.ref, JOB_STATUS[job.status]].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
        </HelpTop>

        <View style={helpStyles.body}>
          <Section>What went wrong?</Section>
          <View style={s.card}>
            {problemsFor(job.status, pro).map((p, i) => {
              const qa = answerTo(p.q, pro);
              const shown = open === p.title;
              return (
                <View key={p.title} style={[i > 0 && s.rule, shown && s.openBg]}>
                  <Press
                    onPress={() => (qa ? setOpen(shown ? null : p.title) : message(p))}
                    accessibilityRole="button"
                    accessibilityState={qa ? { expanded: shown } : undefined}
                    sink={0.985}
                    style={s.problem}
                  >
                    {/* The problem in a picture too: many customers read little. */}
                    <View style={s.tile}>
                      <DuoIcon name={p.icon} size={22} />
                    </View>
                    <Text style={s.problemText}>{p.title}</Text>
                    {qa ? (
                      // Turned, not eased: only transform may change, and this one snaps.
                      <View style={[s.chevron, shown && s.chevronOpen]}>
                        <Icon name="chevronDown" size={18} color={colour.steel} strokeWidth={2.4} />
                      </View>
                    ) : (
                      <Icon name="chevronRight" size={18} color="#9aa1a6" strokeWidth={2.2} />
                    )}
                  </Press>
                  {shown && qa ? (
                    <View style={s.answer}>
                      <AnswerText text={qa.a} />
                      <Text style={s.still}>Still need help?</Text>
                      <Press onPress={() => message(p)} accessibilityRole="button" sink={0.97} style={s.button}>
                        <Text style={s.buttonText}>Message Support about this</Text>
                      </Press>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  jobHead: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 },
  jobTitle: { fontFamily: font.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.3, color: colour.ink },
  card: { borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card, overflow: 'hidden' },
  rule: { borderTopWidth: 1, borderTopColor: colour.rule },
  openBg: { backgroundColor: '#fffbf0' },
  problem: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingHorizontal: 16, paddingVertical: 12 },
  tile: { width: 36, height: 36, borderRadius: 12, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  problemText: { flex: 1, fontFamily: font.displayBold, fontSize: 15.5, lineHeight: 21, color: colour.ink },
  chevron: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  chevronOpen: { transform: [{ rotate: '180deg' }] },
  answer: { gap: 10, paddingHorizontal: 16, paddingBottom: 16 },
  still: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel, marginTop: 4 },
  button: { minHeight: 48, borderRadius: 24, backgroundColor: colour.ink, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  buttonText: { fontFamily: font.display, fontSize: 15, color: colour.white },
});
