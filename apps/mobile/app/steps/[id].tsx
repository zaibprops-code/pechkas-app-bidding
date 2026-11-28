import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HelpTop } from '../../src/components/HelpParts';
import { Loading, Notice, SystemBars, useScrollEnd } from '../../src/components/ui';
import { TradeTile } from '../../src/customer/bits';
import type { Job } from '../../src/customer/JobCard';
import { StepsList, type Story } from '../../src/customer/PastJob';
import { useAccount } from '../../src/account';
import { supabase } from '../../src/supabase';
import { colour, font } from '../../src/theme';

/**
 * "See every step" of a finished, stopped or cancelled job, on a page of its
 * own (the owner's choice: a long record is a page, never a sheet). The job
 * on the yellow top, then the record to the minute as one white card, what
 * she wrote, and her messages while they are kept. Everything is my_jobs()
 * and my_job_story(): her own job only, the steps as a fixed list of kinds
 * with only safe fields, put into words by stepWords().
 */
export default function EveryStep() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, session } = useAccount();
  const end = useScrollEnd(28);
  const [job, setJob] = useState<Job | null | undefined>(undefined);
  const [story, setStory] = useState<Story | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!supabase) return;
      void supabase.rpc('my_jobs').then(({ data }) => setJob(((data as Job[] | null) ?? []).find((j) => j.id === id) ?? null));
      void supabase.rpc('my_job_story', { p_job: id }).then(({ data, error }) => {
        if (!error && data && (data as Story).ok) setStory(data as Story);
      });
    }, [id]),
  );

  if (!ready || job === undefined) return <Loading />;
  if (!session) return <Redirect href="/start" />;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <HelpTop pro={false} title="Every step">
          {job ? (
            <View style={s.head}>
              <TradeTile trade={job.trade} job={job.title} size={60} />
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={s.title} accessibilityRole="header">
                  {job.title}
                </Text>
                <Text style={s.line}>{job.ref}</Text>
              </View>
            </View>
          ) : null}
        </HelpTop>
        <View style={s.body}>
          {!job ? <Notice text="This job is not on this account." inline /> : story ? <StepsList job={job} story={story} /> : <Loading />}
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.3, color: colour.ink },
  line: { fontFamily: font.bodySemi, fontSize: 14, color: colour.onYellow },
  body: { paddingHorizontal: 14, paddingTop: 16 },
});
