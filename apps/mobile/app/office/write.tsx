import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DuoIcon } from '../../src/components/DuoIcon';
import { Icon } from '../../src/components/Icon';
import { HelpTop, Section, helpStyles, topInk } from '../../src/components/HelpParts';
import { Press } from '../../src/components/Press';
import { Button, Loading, SystemBars, useScrollEnd } from '../../src/components/ui';
import { AttachSheet, AttachmentTray, RecordingBar, useAttachments } from '../../src/components/SupportComposer';
import { TradeTile } from '../../src/customer/bits';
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
  const params = useLocalSearchParams<{ job?: string; about?: string; show?: string }>();
  const about = params.about?.trim() || null;
  // Something best shown (damage, D3): the photo and the voice note come first, big, and words are optional.
  const show = params.show === '1' && !!about;
  const end = useScrollEnd(28);
  const [jobs, setJobs] = useState<OfficeJob[]>([]);
  const [job, setJob] = useState<string | null>(params.job ?? null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  // Opened for one job (from its help page or the job itself): that job is shown, not the list, until Change.
  const [picking, setPicking] = useState(!params.job);
  const [sent, setSent] = useState(false);
  const a = useAttachments(session?.user.id ?? null, setError);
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
    // The problem chosen on the job's help page goes first, so Support reads it before her words.
    const words = text.trim();
    const r = await ask('write_to_support', {
      p_job: job,
      p_text: about && job === params.job ? `${about}.${words ? ` ${words}` : ''}` : words || null,
      p_media: a.media(),
    });
    setBusy(false);
    if (!r.ok) return setError(r.why);
    setText('');
    a.clear();
    setSent(true);
  }

  if (sent) {
    return (
      <View style={{ flex: 1, backgroundColor: colour.canvas }}>
        {/* The Sent page has no coloured top: the canvas is light on both sides, so the clock is dark. */}
        <StatusBar style="dark" />
        <View style={[s.sentWrap, { paddingBottom: end }]}>
          <View style={s.tick}>
            <Icon name="check" size={40} color={colour.white} strokeWidth={3} />
          </View>
          <Text style={s.sentTitle} accessibilityRole="header">
            Sent to Pechkas Support
          </Text>
          <Text style={s.sentText}>You will get a notification when Support answers. The answer will be in Support messages.</Text>
          <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 18 }}>
            <Button kind="ink" label="See my messages" onPress={() => router.replace('/office')} />
            <Button kind="outline" label="Done" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          </View>
        </View>
        <SystemBars bg={colour.canvas} />
      </View>
    );
  }

  // The job it was opened for stays a choice even when it is older than the list.
  const shown = job && !jobs.some((j) => j.id === job) ? [{ id: job, ref: 'This job', title: '', status: '', trade: null }, ...jobs] : jobs;

  // A job chosen further down the list (opened from that job) is never hidden behind "Show more".
  const chosen = shown.find((j) => j.id === job) ?? null;
  const all = more || shown.findIndex((j) => j.id === job) >= SHOW_JOBS;

  // A photo, a screenshot, a short video or a voice note in Urdu often says it better than words.
  const adds = (
    <>
      <AttachmentTray a={a} />
      {a.recording ? (
        <RecordingBar a={a} />
      ) : (
        <View style={s.adds}>
          <Press onPress={a.openSheet} accessibilityRole="button" accessibilityLabel="Photo or video" sink={0.97} style={[s.add, show && s.addBig, !(a.can.photo || a.can.video) && s.addOff]} disabled={!(a.can.photo || a.can.video)}>
            <DuoIcon name="camera" size={show ? 30 : 22} />
            <Text style={s.addText}>Photo or video</Text>
          </Press>
          <Press onPress={a.startRecording} accessibilityRole="button" accessibilityLabel="Record a voice note, up to a minute" sink={0.97} style={[s.add, show && s.addBig, !a.can.voice && s.addOff]} disabled={!a.can.voice}>
            <DuoIcon name="mic" size={show ? 30 : 22} />
            <Text style={s.addText}>Voice note</Text>
          </Press>
        </View>
      )}
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={pro ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: end }} keyboardShouldPersistTaps="handled">
        <HelpTop pro={pro}>
          <Text style={[ink.title, { marginTop: 10 }]} accessibilityRole="header">
            Message Support
          </Text>
          <Text style={ink.line}>Pechkas Support answers here, in the app. It never calls.</Text>
        </HelpTop>

        <View style={helpStyles.body}>
          <Section>What is it about?</Section>
          {!picking && chosen ? (
            <View style={[s.card, s.chosen]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <JobRow plain on onPress={() => setPicking(true)} trade={slugOf(chosen.trade)} title={chosen.title || chosen.ref} line={about ?? [chosen.ref, STATUS[chosen.status]].filter(Boolean).join(' · ')} />
              </View>
              <Press onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel="Change what it is about" sink={0.95} style={s.change}>
                <Text style={s.changeText}>Change</Text>
              </Press>
            </View>
          ) : (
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
          )}

          <Section>{show ? 'Show it' : 'Your message'}</Section>
          <View style={s.form}>
            {show ? (
              <>
                {adds}
                <Text style={s.showLine}>Take a photo. You can speak instead of typing.</Text>
              </>
            ) : null}
            <TextInput
              value={text}
              onChangeText={(t) => {
                setText(t);
                if (error) setError(null);
              }}
              placeholder={show ? 'A few words, if you like' : 'What happened, and what do you need?'}
              placeholderTextColor={colour.steel}
              multiline
              maxLength={about ? MAX - about.length - 2 : MAX}
              accessibilityLabel="What happened, and what do you need?"
              underlineColorAndroid="transparent"
              style={[s.box, error ? s.boxError : null]}
            />
            <Text style={s.count}>
              {text.length} / {about ? MAX - about.length - 2 : MAX}
            </Text>
            {show ? null : adds}
            {error ? (
              <Text style={s.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
            <Button
              kind="ink"
              label="Send to Pechkas Support"
              busy={busy}
              disabled={a.recording || a.uploading || (text.trim().length < 5 && a.items.length === 0 && !(about && job === params.job))}
              onPress={send}
            />
            <Text style={s.small}>Never write a CNIC number, a password or a sign-in code, and never send a photo of a CNIC card.</Text>
          </View>
        </View>
      </ScrollView>
      <AttachSheet a={a} />
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

/** A job to choose, with its picture, or "Not about a job". A round selector, like every list of choices in the app. */
function JobRow({ on, onPress, trade, title, line, plain = false }: { on: boolean; onPress: () => void; trade?: string; title: string; line: string; plain?: boolean }) {
  return (
    <Press onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: on }} sink={0.98} style={[s.row, on && !plain && s.rowOn]}>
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
      {plain ? null : <View style={[s.radio, on && s.radioOn]}>{on ? <View style={s.radioDot} /> : null}</View>}
    </Press>
  );
}

const s = StyleSheet.create({
  adds: { flexDirection: 'row', gap: 10 },
  add: { flex: 1, minHeight: 52, borderRadius: 16, backgroundColor: colour.softYellow, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  addOff: { opacity: 0.45 },
  addBig: { minHeight: 96, flexDirection: 'column', gap: 6 },
  showLine: { fontFamily: font.body, fontSize: 13.5, lineHeight: 19, color: colour.steel, textAlign: 'center' },
  addText: { fontFamily: font.displayBold, fontSize: 14, color: colour.ink },
  chosen: { flexDirection: 'row', alignItems: 'center' },
  change: { minHeight: 44, paddingHorizontal: 12, marginRight: 4, justifyContent: 'center' },
  changeText: { fontFamily: font.display, fontSize: 14, color: colour.ink, textDecorationLine: 'underline' },
  sentWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 10 },
  tick: { width: 84, height: 84, borderRadius: 42, backgroundColor: colour.green, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  sentTitle: { fontFamily: font.display, fontSize: 24, color: colour.ink, textAlign: 'center' },
  sentText: { fontFamily: font.body, fontSize: 15, lineHeight: 22, color: colour.inkSoft, textAlign: 'center' },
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
