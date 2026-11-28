import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Button, Field, Loading, Notice, Screen } from '../../src/components/ui';
import { HelpTop } from '../../src/components/HelpParts';
import { MediaPick } from '../../src/components/MediaPick';
import { Panel } from '../../src/components/Panel';
import { Press } from '../../src/components/Press';
import { useToast } from '../../src/components/Toast';
import { TradeTile } from '../../src/customer/bits';
import { answered, NO_ANSWERS, sendAnswers, TrialQuestions, type TrialAnswers } from '../../src/customer/FirstJobs';
import { done } from '../../src/message';
import { useAccount } from '../../src/account';
import { ask, supabase } from '../../src/supabase';
import { colour, font, shadow } from '../../src/theme';

/**
 * "Not finished yet", on a page of its own (the owner's choice: a form is a
 * page, never a sheet — and on his Android 9 phone the camera opened from a
 * sheet was the trouble). The job on the yellow top; what is not finished as
 * one card of rows with a round selector; anything to add; one photo; what
 * happens next; and the button at the foot naming who is told.
 * not_finished() checks everything again: her job, at the check, the reason
 * one of four, the note without a phone number or CNIC, the photo her own.
 */

type Mine = {
  id: string; ref: string; title: string; trade: string; status: string; stage: string | null;
  pro: { first_name: string } | null; not_finished?: number; work_hours?: number | null; trial_questions?: boolean;
};

const REASONS = [
  { key: 'not_working', label: 'Still not working' },
  { key: 'unfinished', label: 'Work left unfinished' },
  { key: 'mess', label: 'Mess left behind' },
  { key: 'price', label: 'Price is not what we agreed' },
] as const;

export default function NotFinished() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, session } = useAccount();
  const toast = useToast();
  const [job, setJob] = useState<Mine | null | undefined>(undefined);
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<string[]>([]);
  const [answers, setAnswers] = useState<TrialAnswers>(NO_ANSWERS);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      supabase?.rpc('my_jobs').then(({ data }) => setJob(((data as Mine[] | null) ?? []).find((j) => j.id === id) ?? null));
    }, [id]),
  );

  if (!ready || job === undefined) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  const name = job?.pro?.first_name ?? 'The technician';
  const timed = Boolean(job?.work_hours);
  const second = (job?.not_finished ?? 0) >= 1;
  const open = !!job && job.status === 'assigned' && job.stage === 'checking';

  async function send() {
    if (!reason) return setMsg('Choose what is not finished.');
    setBusy(true);
    setMsg(null);
    // Answered already on a first job: they go with her "not finished".
    if (job?.trial_questions && answered(answers)) await sendAnswers(id, answers);
    const r = await ask('not_finished', { p_job: id, p_reason: reason, p_note: note || null, p_photo: photo[0] ?? null });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    toast.show(done(r.disputed ? 'Pechkas will look at both sides, decide, and show it on your job.' : `${name} has been told why.`, 'Sent'));
    router.back();
  }

  return (
    <Screen
      top={
        <HelpTop pro={false}>
          <View style={s.head}>
            {job ? <TradeTile trade={job.trade} job={job.title} size={60} /> : null}
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={s.title} accessibilityRole="header">
                What is not finished?
              </Text>
              {job ? <Text style={s.job} numberOfLines={2}>{`${job.title} · ${job.ref}`}</Text> : null}
            </View>
          </View>
        </HelpTop>
      }
      footer={open ? <Button kind="yellow" icon="arrowRight" label={second ? 'Send to Pechkas Support' : `Send to ${name}`} busy={busy} onPress={send} /> : undefined}
    >
      {!open ? (
        <Panel icon="jobs" title="This job is not waiting for your check" hint="It may have been answered already. The job’s own screen says where it has got to." />
      ) : (
        <>
          <View style={{ gap: 8 }}>
            <Text style={s.label}>Choose one</Text>
            <View style={s.list} accessibilityRole="radiogroup">
              {REASONS.filter((r) => !(timed && r.key === 'not_working')).map((r, i) => {
                const on = reason === r.key;
                return (
                  <Press key={r.key} onPress={() => { setReason(r.key); setMsg(null); }} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={r.label} sink={0.98} style={[s.row, i > 0 && s.rule, on && s.rowOn]}>
                    <Text style={s.rowText}>{r.label}</Text>
                    <View style={[s.radio, on && s.radioOn]}>{on ? <View style={s.dot} /> : null}</View>
                  </Press>
                );
              })}
            </View>
          </View>

          <Panel icon="chat" title="Anything to add?" hint="Optional. He reads the reason; Pechkas Support reads your words if it has to decide.">
            <Field label="In your own words" value={note} onChangeText={setNote} maxLength={300} multiline />
          </Panel>

          <Panel icon="camera" title="A photo" hint="Optional. Show what is not right.">
            <MediaPick paths={photo} setPaths={setPhoto} userId={session.user.id} max={1} onProblem={setMsg} />
          </Panel>

          {job?.trial_questions ? (
            <Panel icon="star" title="His first jobs" hint="You can answer these now or when you check again.">
              <TrialQuestions name={name} value={answers} onChange={setAnswers} />
            </Panel>
          ) : null}

          <View style={s.next}>
            <Text style={s.nextTitle}>What happens next</Text>
            <Text style={s.nextText}>
              {second
                ? 'This is the second time. Pechkas Support looks at both sides’ photos and words, decides, and shows you both its decision on the job.'
                : `${name} is told your reason and puts it right. Then you check again. You pay nothing until it is done.`}
            </Text>
          </View>
        </>
      )}
      <Notice text={msg} />
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 29, letterSpacing: -0.4, color: colour.ink },
  job: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 19, color: colour.onYellow },
  label: { fontFamily: font.display, fontSize: 15, color: colour.steel, paddingLeft: 4 },
  list: { borderRadius: 22, overflow: 'hidden', backgroundColor: colour.white, boxShadow: shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingHorizontal: 16 },
  rule: { borderTopWidth: 1, borderTopColor: colour.rule },
  rowOn: { backgroundColor: colour.softYellow },
  rowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15.5, color: colour.ink },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colour.rule, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colour.ink },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colour.ink },
  next: { gap: 4, padding: 16, borderRadius: 20, backgroundColor: colour.greenSoft },
  nextTitle: { fontFamily: font.display, fontSize: 15, color: colour.green },
  nextText: { fontFamily: font.body, fontSize: 14.5, lineHeight: 21, color: colour.ink },
});
