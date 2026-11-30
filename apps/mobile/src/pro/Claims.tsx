import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { addDays, dayLabel, openWindows, pkNow, rupees, showMobile, windowLabel } from '@pechkas/shared';
import { Loading, Notice } from '../components/ui';
import { MediaPick, isVideo } from '../components/MediaPick';
import { RemoteMedia } from '../post/RemoteMedia';
import { useToast } from '../components/Toast';
import { done } from '../message';
import { useAccount } from '../account';
import { ask, supabase } from '../supabase';
import { colour, font } from '../theme';
import { BigButton, FormInput, FormPage, formStyles as fs } from './Form';
import { Box, Link, Option } from './JobPages';

/**
 * A guarantee claim on his work (checks_and_guarantee, guarantee_followups),
 * on a page of its own (A155, the owner's approved mocks). He has 24 hours to
 * answer **I’ll come** — a two-hour window starting within 48 hours, chosen
 * from a list — or **This isn’t my work**, for Pechkas to decide; at the
 * house, **It’s fixed** with a photo; a charge for a replacement is recorded
 * first and only added to what he owes after 7 days, and he can appeal it
 * once. Each answer is a step of the page; every one is the same function as
 * before (answer_claim, claim_fixed, appeal_charge), read from pro_claims().
 */

export type Claim = {
  id: string;
  status: 'waiting' | 'coming' | 'checking' | 'refused' | 'replacing' | 'disputed' | 'fixed' | 'not_covered' | 'office_review';
  job_id: string;
  ref: string;
  title: string;
  sector: string;
  customer_first_name: string;
  description: string;
  media: string[];
  answer_due: string;
  late: boolean;
  can_answer: boolean;
  visit_date: string | null;
  visit_from: number | null;
  street: string | null;
  house: string | null;
  landmark: string | null;
  gate_note: string | null;
  customer_phone: string | null;
  why_replacing: 'no_answer' | 'missed_visit' | 'office' | null;
  still_broken: string | null;
  office_note: string | null;
  charge_paisa: number | null;
  charge_due: string | null;
  /** Added to what he owes. False while it waits for its date, or for the office's decision on his appeal. */
  charge_final: boolean;
  appeal_until: string | null;
  can_appeal: boolean;
  appeal_at: string | null;
  appeal_outcome: 'upheld' | 'cancelled' | null;
  appeal_note: string | null;
  blocks: boolean;
};

export const STATUS: Record<Claim['status'], string> = {
  waiting: 'Answer needed',
  coming: 'You are going back',
  checking: 'Customer checking your repair',
  refused: 'Pechkas is deciding',
  disputed: 'Pechkas is deciding',
  replacing: 'Another technician is being sent',
  fixed: 'Closed',
  not_covered: 'Not covered',
  // D35: a payment question on the job; the office decides the claim and he has nothing to answer yet.
  office_review: 'With Pechkas Support',
};

/** "Mon 2 Nov, 3:39pm", on Pakistan's clock. */
export const at = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })}, ${d
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })
    .replace(' ', '')
    .toLowerCase()}`;
};


/** One claim on its own page (A155): what she says, what to do now, and each answer as a step of the page. */
export function ClaimPage({ id }: { id: string }) {
  const { session } = useAccount();
  const toast = useToast();
  const [c, setC] = useState<Claim | null | undefined>(undefined);
  const [mode, setMode] = useState<'come' | 'refuse' | 'fixed' | 'appeal' | null>(null);
  const [slot, setSlot] = useState<{ day: string; from: number } | null>(null);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('pro_claims');
    if (error) return setMsg('No connection. Pull down to try again.');
    setC(((data as Claim[]) ?? []).find((x) => x.id === id) ?? null);
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace('/pro/claims'));
  if (c === undefined) return <Loading />;
  if (c === null) {
    return (
      <FormPage onClose={close} title="This claim is no longer open">
        <BigButton grey label="Back" onPress={close} />
      </FormPage>
    );
  }

  const now = pkNow();
  const limit = Date.now() + 48 * 3600e3;
  const startOf = (d: string, h: number) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00+05:00`).getTime();
  const slots = [0, 1, 2]
    .map((i) => addDays(now.date, i))
    .flatMap((d) => openWindows(d, now).filter((h) => startOf(d, h) <= limit).map((h) => ({ day: d, from: h })));
  const name = c.customer_first_name;
  const items = c.media.map((path) => ({ kind: (isVideo(path) ? 'video' : 'photo') as 'video' | 'photo', path, seconds: null }));

  async function send(fn: string, args: Record<string, unknown>, after: string) {
    setBusy(true);
    setMsg(null);
    const r = await ask(fn, args);
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    setMode(null);
    setText('');
    setPhotos([]);
    setSlot(null);
    toast.show(done(after));
    load();
  }
  const bar = <Text style={s.bar}>{c.ref}</Text>;
  const back = () => { setMode(null); setMsg(null); };

  if (mode === 'come') {
    return (
      <FormPage onClose={close} onBack={back} bar={bar} title="When will you come?" foot={<BigButton label="Send my time" pale={!slot} busy={busy} onPress={() => (slot ? send('answer_claim', { p_claim: c.id, p_come: true, p_date: slot.day, p_from: slot.from, p_reason: null }, 'She has been told when you will come.') : undefined)} />}>
        <Text style={fs.sub}>Within 48 hours. The repair is free for {name}, and she is told your time.</Text>
        {slots.map((x) => (
          <Option key={`${x.day}:${x.from}`} label={`${dayLabel(x.day, now.date)} · ${windowLabel(x.from)}`} on={slot?.day === x.day && slot.from === x.from} onPress={() => setSlot(x)} />
        ))}
        <Notice text={msg} />
      </FormPage>
    );
  }
  if (mode === 'refuse') {
    return (
      <FormPage onClose={close} onBack={back} bar={bar} title="Why is this not your work?" foot={<BigButton label="Send to Pechkas" pale={text.trim().length < 5} busy={busy} onPress={() => send('answer_claim', { p_claim: c.id, p_come: false, p_date: null, p_from: null, p_reason: text }, 'Pechkas will decide.')} />}>
        <FormInput label="Why is this not your work" value={text} onChangeText={setText} maxLength={300} multiline />
        <Box tone="yellow" text="Pechkas looks at the photos from both jobs and decides. If it finds the fault is yours, another technician is sent and the cost is charged to you, never more than your labour on the job." />
        <Notice text={msg} />
      </FormPage>
    );
  }
  if (mode === 'fixed' && session) {
    return (
      <FormPage onClose={close} onBack={back} bar={bar} title="It’s fixed" foot={<BigButton label="Send: it’s fixed" pale={!photos.length} busy={busy} onPress={() => send('claim_fixed', { p_claim: c.id, p_photos: photos }, `${name} is asked to check it.`)} />}>
        <Text style={fs.sub}>A photo of the repair. {name} is asked to check it.</Text>
        <MediaPick paths={photos} setPaths={setPhotos} userId={session.user.id} onProblem={setMsg} />
        <Notice text={msg} />
      </FormPage>
    );
  }
  if (mode === 'appeal' && session) {
    return (
      <FormPage onClose={close} onBack={back} bar={bar} title="Appeal the charge" foot={<BigButton label="Send my appeal" pale={text.trim().length < 5} busy={busy} onPress={() => send('appeal_charge', { p_claim: c.id, p_text: text, p_photos: photos }, 'Pechkas will decide your appeal.')} />}>
        <FormInput label="Why is the charge wrong" value={text} onChangeText={setText} maxLength={500} multiline />
        <Text style={s.label}>Photos (optional)</Text>
        <MediaPick paths={photos} setPaths={setPhotos} userId={session.user.id} onProblem={setMsg} />
        <Text style={fs.note}>Pechkas decides once, and that decision is final.</Text>
        <Notice text={msg} />
      </FormPage>
    );
  }

  const answering = c.status === 'waiting' || c.can_answer;
  const title = answering ? `${name} says it has failed again` : c.status === 'coming' ? `Go back to ${name}` : STATUS[c.status];
  const foot = c.can_answer ? (
    <>
      <BigButton label="I’ll come" onPress={() => setMode('come')} />
      <BigButton grey label="This isn’t my work" onPress={() => setMode('refuse')} />
    </>
  ) : c.status === 'coming' ? (
    <BigButton label="It’s fixed" onPress={() => setMode('fixed')} />
  ) : undefined;

  return (
    <FormPage onClose={close} bar={bar} title={title} foot={foot}>
      <Text style={fs.sub}>
        {c.title} · {c.sector}
      </Text>
      <View style={s.quote}>
        <Text style={s.quoteText}>“{c.description}”</Text>
      </View>
      <RemoteMedia items={items} voiceLabel="Play" videoLabel="Watch her video" photoSize={96} />
      {answering ? (
        <Box tone={c.late ? 'brick' : 'yellow'} text={c.late ? 'The time to answer has passed. Answer now, before a replacement is booked.' : `Answer by ${at(c.answer_due)}. If you do not, another technician is sent, and the cost of his work may be charged to you after a chance to appeal. Your new offers stop until you answer.`} />
      ) : null}
      {c.status === 'coming' ? (
        <View style={s.visit}>
          <Text style={s.visitWhen}>{c.visit_date ? `${dayLabel(c.visit_date, now.date)}, ${windowLabel(c.visit_from ?? 8)}` : 'Soon'}</Text>
          <Text style={s.line}>
            {c.house}, {c.street}, {c.sector}
            {c.landmark ? ` · ${c.landmark}` : ''}
            {c.gate_note ? ` · ${c.gate_note}` : ''}
          </Text>
          {c.customer_phone ? <Link label={`Call ${name} · ${showMobile(c.customer_phone)}`} left onPress={() => Linking.openURL(`tel:+${c.customer_phone!.replace(/^\+/, '')}`)} /> : null}
        </View>
      ) : null}
      {c.status === 'checking' ? <Box tone="green" text={`${name} is checking your repair. If nobody answers, it closes by itself after 24 hours.`} /> : null}
      {c.status === 'refused' ? <Box tone="yellow" text="You said this is not your work. Pechkas is looking at the photos and will decide." /> : null}
      {c.status === 'disputed' ? <Box tone="yellow" text={`${name} says it is still broken: “${c.still_broken ?? ''}”. Pechkas is deciding.`} /> : null}
      {c.status === 'office_review' ? <Box tone="yellow" text="A payment question is open on this job, so Pechkas Support decides this claim. You have nothing to answer yet." /> : null}
      {c.status === 'replacing' ? (
        <Box
          tone="brick"
          text={
            c.why_replacing === 'office'
              ? `Pechkas decided the fault is covered: “${c.office_note ?? ''}”. Another technician is being sent, and the cost will be charged to you, never more than your labour on the job.`
              : c.why_replacing === 'missed_visit'
                ? 'The visit was missed. Another technician is being sent, and the cost will be charged to you, never more than your labour on the job. Your new offers come back when it is closed.'
                : 'You did not answer in time. Another technician is being sent, and the cost will be charged to you, never more than your labour on the job.'
          }
        />
      ) : null}
      {c.status === 'not_covered' ? <Box tone="green" text={`Pechkas found this is not covered: “${c.office_note ?? ''}”`} /> : null}
      {c.charge_paisa ? (
        <View style={s.charge}>
          <Text style={s.chargeTitle}>
            {c.appeal_outcome === 'cancelled'
              ? `${rupees(c.charge_paisa)} charge cancelled`
              : c.charge_final
                ? `${rupees(c.charge_paisa)} added to what you owe`
                : `${rupees(c.charge_paisa)} to be charged for the replacement repair`}
          </Text>
          <Text style={s.line}>
            {c.appeal_outcome
              ? `${c.appeal_outcome === 'cancelled' ? 'Your appeal was accepted. Nothing is added to what you owe.' : 'Your appeal was not accepted, so the charge has been added to what you owe.'} “${c.appeal_note ?? ''}”`
              : c.appeal_at
                ? 'You appealed. Nothing is added to what you owe until Pechkas decides.'
                : c.charge_final
                  ? 'It is final. Pay it from My account, through I have paid.'
                  : `It is added to what you owe on ${c.appeal_until ? at(c.appeal_until) : 'its date'} unless you appeal before then. Never more than your labour on the job.`}
          </Text>
          {c.can_appeal && !c.appeal_at ? <BigButton grey label="Appeal" onPress={() => setMode('appeal')} /> : null}
        </View>
      ) : null}
      <Notice text={msg} />
    </FormPage>
  );
}

const s = StyleSheet.create({
  bar: { fontFamily: font.displayBold, fontSize: 15, color: colour.ink },
  label: { fontFamily: font.displayBold, fontSize: 15, color: colour.ink },
  line: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.inkSoft },
  quote: { padding: 14, borderRadius: 16, backgroundColor: colour.canvas },
  quoteText: { fontFamily: font.bodySemi, fontSize: 15.5, lineHeight: 22, color: colour.ink },
  visit: { gap: 4, padding: 14, borderRadius: 16, backgroundColor: colour.greenSoft },
  visitWhen: { fontFamily: font.display, fontSize: 18, color: colour.green },
  charge: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: colour.softYellow },
  chargeTitle: { fontFamily: font.displayBold, fontSize: 15.5, color: colour.ink },
});
