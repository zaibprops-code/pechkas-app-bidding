import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DuoIcon } from '../../src/components/DuoIcon';
import { HelpTop, Section, helpStyles, topInk } from '../../src/components/HelpParts';
import { Press } from '../../src/components/Press';
import { Button, Loading, SystemBars, useScrollEnd } from '../../src/components/ui';
import { useToast } from '../../src/components/Toast';
import { TradeTile } from '../../src/customer/bits';
import { done } from '../../src/message';
import { useAccount } from '../../src/account';
import { useLists } from '../../src/lists';
import { ask, supabase } from '../../src/supabase';
import { colour, font, shadow } from '../../src/theme';

/**
 * Write to the office (the owner's rule, 25 November 2026: everything with
 * the office happens inside the app — no call, no WhatsApp, either way).
 * Support (`office/index.tsx`) opens it, and so does every "Get help" or
 * "Write to the office" button on a job, with that job already chosen
 * (`?job=`). The person picks the job or "Not about a job", writes, and
 * sends (`write_to_office()`), then goes back to Support, where the message
 * is at the top of Your messages. A notification says only that the office
 * answered; the words are read in the app.
 */

const MAX = 500;
const SHOW_JOBS = 4;
const STATUS: Record<string, string> = { open: 'Looking for a technician', assigned: 'Happening now', done: 'Done', stopped: 'Visit fee only', cancelled: 'Cancelled' };

type OfficeJob = { id: string; ref: string; title: string; status: string; trade: string | null };

export default function WriteToTheOffice() {
  const { ready, session, account } = useAccount();
  const pro = account?.role === 'pro';
  const params = useLocalSearchParams<{ job?: string }>();
  const end = useScrollEnd(28);
  const toast = useToast();
  const [jobs, setJobs] = useState<OfficeJob[]>([]);
  const [job, setJob] = useState<string | null>(params.job ?? null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const lists = useLists();
  const ink = topInk(pro);
  // office_jobs() names the trade; its picture is found by the trade's key.
  const slugOf = (name: string | null) => lists?.trades.find((t) => t.name === name)?.slug ?? '';

  useFocusEffect(
    useCallback(() => {
      if (!supabase || !session) return;
      void supabase.rpc('office_jobs').then(({ data }) => {
        if (Array.isArray(data)) setJobs(data as OfficeJob[]);
      });
    }, [session]),
  );

  // Wait for the sign-in to be known: opened from a notification, the screen can draw before it is.
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;

  async function send() {
    setBusy(true);
    setError(null);
    const r = await ask('write_to_office', { p_job: job, p_text: text });
    setBusy(false);
    if (!r.ok) return setError(r.why);
    setText('');
    toast.show(done('Pechkas Support answers here, in the app. You are told when it does.', 'Sent'));
    if (router.canGoBack()) router.back();
    else router.replace('/office');
  }

  // The job it was opened for stays a choice even when it is older than the list.
  const shown = job && !jobs.some((j) => j.id === job) ? [{ id: job, ref: 'This job', title: '', status: '', trade: null }, ...jobs] : jobs;

  // A job chosen further down the list (opened from that job) is never hidden behind "Show more".
  const all = more || shown.findIndex((j) => j.id === job) >= SHOW_JOBS;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={pro ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: end }} keyboardShouldPersistTaps="handled">
        <HelpTop pro={pro}>
          <Text style={[ink.title, { marginTop: 10 }]} accessibilityRole="header">
            Write to Pechkas Support
          </Text>
          <Text style={ink.line}>Answered here, in the app, 7am to 10pm. Support never calls.</Text>
        </HelpTop>

        <View style={helpStyles.body}>
          <Section>1  What is it about?</Section>
          <View style={s.card}>
            <JobRow on={job === null} onPress={() => setJob(null)} title="Not about a job" line="A payment, your account, or anything else" />
            {(all ? shown : shown.slice(0, SHOW_JOBS)).map((j) => (
              <JobRow
                key={j.id}
                on={job === j.id}
                onPress={() => setJob(j.id)}
                trade={slugOf(j.trade)}
                title={j.title || [j.trade, j.ref].filter(Boolean).join(' · ')}
                line={[j.ref, STATUS[j.status]].filter(Boolean).join(' · ')}
              />
            ))}
            {shown.length > SHOW_JOBS && !all ? (
              <Press onPress={() => setMore(true)} accessibilityRole="button" sink={0.98} style={s.more}>
                <Text style={s.moreText}>Show {shown.length - SHOW_JOBS} more jobs</Text>
              </Press>
            ) : null}
          </View>

          <Section>2  Your message</Section>
          <View style={s.form}>
            <TextInput
              value={text}
              onChangeText={(t) => {
                setText(t);
                if (error) setError(null);
              }}
              placeholder="What happened, and what do you need?"
              placeholderTextColor={colour.steel}
              multiline
              maxLength={MAX}
              accessibilityLabel="What happened, and what do you need?"
              underlineColorAndroid="transparent"
              style={[s.box, error ? s.boxError : null]}
            />
            <Text style={s.count}>
              {text.length} / {MAX}
            </Text>
            {error ? (
              <Text style={s.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
            <Button kind="ink" label="Send to Pechkas Support" busy={busy} disabled={text.trim().length < 5} onPress={send} />
            <Text style={s.small}>Never write a CNIC number, a password or a sign-in code. You are told when Support answers.</Text>
          </View>
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

/** A job to choose, with its picture, or "Not about a job". A round selector, like every list of choices in the app. */
function JobRow({ on, onPress, trade, title, line }: { on: boolean; onPress: () => void; trade?: string; title: string; line: string }) {
  return (
    <Press onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: on }} sink={0.98} style={[s.row, on && s.rowOn]}>
      {trade !== undefined ? (
        <TradeTile trade={trade} job={title} size={48} />
      ) : (
        <View style={s.noJob}>
          <DuoIcon name="chat" size={24} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={s.rowTitle}>{title}</Text>
        <Text style={s.rowLine}>{line}</Text>
      </View>
      <View style={[s.radio, on && s.radioOn]}>{on ? <View style={s.radioDot} /> : null}</View>
    </Press>
  );
}

const s = StyleSheet.create({
  card: { padding: 6, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 18 },
  rowOn: { backgroundColor: colour.softYellow },
  noJob: { width: 48, height: 48, borderRadius: 16, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: font.displayBold, fontSize: 15, lineHeight: 20, color: colour.ink },
  rowLine: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#b9bec2', alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colour.ink },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colour.ink },
  more: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: font.display, fontSize: 14, color: colour.ink, textDecorationLine: 'underline' },
  form: { gap: 10, padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  box: { minHeight: 140, padding: 14, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: colour.canvas, fontFamily: font.body, fontSize: 15, lineHeight: 22, color: colour.ink, textAlignVertical: 'top' },
  boxError: { borderColor: colour.brick },
  count: { alignSelf: 'flex-end', marginTop: -4, fontFamily: font.bodySemi, fontSize: 12.5, color: colour.steel, fontVariant: ['tabular-nums'] },
  error: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.brick },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 19, color: colour.steel },
});
