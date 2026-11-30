import { useCallback, useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees, showMobile } from '@pechkas/shared';
import { workArt } from '@pechkas/shared/src/work';
import { DuoIcon } from '../components/DuoIcon';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Notice, SystemBars } from '../components/ui';
import { YellowTop } from '../components/YellowTop';
import { pictureOf, WorkArt } from '../components/WorkArt';
import { useToast } from '../components/Toast';
import { useSignedUrls } from '../post/RemoteMedia';
import { isVideo } from '../components/MediaPick';
import { done } from '../message';
import { toOffice } from '../office';
import { ask, supabase } from '../supabase';
import { colour, font } from '../theme';
import { BigButton } from '../pro/Form';
import { when } from './Checking';
import { answered, NO_ANSWERS, sendAnswers, TrialQuestions, type TrialAnswers } from './FirstJobs';
import type { Job } from './JobCard';

/**
 * The customer's job after the work starts (A155, the owner's approved mocks
 * of 30 November 2026). While he works she keeps the map and its one sheet
 * (Coming.tsx); a new price to answer is the sheet's first card
 * (`NewPriceCard`), the figure large; and when he says it is finished the job
 * is one clear page, "Is it working?" (`CheckView`): the photos, what she
 * pays him and how, and two big buttons. Every tap is the same database call
 * as before: decide_change, confirm_work, and Not finished yet's own page.
 */

/** A new price he asks for: large, his words and photo, then Approve or Decline. */
export function NewPriceCard({ job, onChanged }: { job: Job; onChanged: () => void }) {
  const change = job.change!;
  const name = job.pro?.first_name ?? 'The technician';
  const urls = useSignedUrls([{ kind: 'photo', path: change.photo, seconds: null }]);
  const [declining, setDeclining] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function decide(approve: boolean) {
    setBusy(true);
    setMsg(null);
    const r = await ask('decide_change', { p_change: change.id, p_approve: approve });
    setBusy(false);
    setDeclining(false);
    if (!r.ok) setMsg(r.why);
    onChanged();
  }

  return (
    <View style={s.priceCard}>
      <View style={{ alignItems: 'center' }}>
        <Text style={s.was}>Was {rupees(change.from_paisa)}</Text>
        <Text style={s.newPrice}>{rupees(change.price_paisa)}</Text>
      </View>
      <View style={s.said}>
        <Text style={s.saidWho}>{name} says:</Text>
        <Text style={s.saidText}>“{change.reason}”</Text>
        {change.parts_paisa ? <Text style={s.small}>Includes {rupees(change.parts_paisa)} of parts, with a shop receipt.</Text> : null}
      </View>
      {urls[change.photo] ? (
        <Press onPress={() => Linking.openURL(urls[change.photo])} accessibilityRole="imagebutton" accessibilityLabel="The photo he sent" sink={0.98}>
          <Image source={{ uri: urls[change.photo] }} style={s.changePhoto} />
        </Press>
      ) : null}
      {/* A104: the owner's words. She decides, knowing; the job then does not count as one of his first jobs. */}
      {change.over_first_limit && !change.office_decides ? (
        <Text style={s.small}>This is more than Pechkas allows new technicians. You can agree, or decline and pay only the visit fee.</Text>
      ) : null}
      {change.office_decides ? (
        <Text style={s.small}>Pechkas pays for this repair, so Pechkas Support answers this. You pay nothing.</Text>
      ) : !declining ? (
        <>
          {change.pro_says_no_at ? <Text style={s.small}>{name} says you told him no at the door. Please answer here, so the job can close.</Text> : null}
          <BigButton dark label={`Approve ${rupees(change.price_paisa)}`} busy={busy} onPress={() => decide(true)} />
          <BigButton grey label="Decline" onPress={() => setDeclining(true)} />
          <Text style={[s.small, { textAlign: 'center' }]}>If you decline, the job stops and you pay only the visit fee, {rupees(job.visit_fee_paisa)}.</Text>
        </>
      ) : (
        <>
          <Text style={s.small}>
            If you decline, the job stops here and you pay {name} only the visit fee of {rupees(job.visit_fee_paisa)}, before he leaves.
          </Text>
          <BigButton red label={`Decline and pay ${rupees(job.visit_fee_paisa)}`} busy={busy} onPress={() => decide(false)} />
          <BigButton grey label="Go back" onPress={() => setDeclining(false)} />
        </>
      )}
      <Notice text={msg} />
    </View>
  );
}

type Pay = { method: 'jazzcash' | 'easypaisa'; number: string; name: string } | null;

/** He says it is finished: one page to check it, then Yes, it works or Not finished yet. */
export function CheckView({ job, trade, onChanged }: { job: Job; trade: string; onChanged: () => void }) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const name = job.pro?.first_name ?? 'The technician';
  const timed = Boolean(job.work_hours);
  const asking = Boolean(job.trial_questions);
  const [answers, setAnswers] = useState<TrialAnswers>(NO_ANSWERS);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pay, setPay] = useState<Pay>(null);

  // His own JazzCash or Easypaisa number (A151), for paying him once she is happy.
  const load = useCallback(() => {
    supabase?.rpc('coming_info', { p_job: job.id }).then(({ data, error }) => setPay(error ? null : ((data as { pay?: Pay })?.pay ?? null)));
  }, [job.id]);
  useFocusEffect(useCallback(() => load(), [load]));

  const before = job.photos.filter((p) => p.stage === 'before');
  const after = job.photos.filter((p) => p.stage === 'after' || p.stage === 'video');
  const shots = [...before.slice(-1).map((p) => ({ ...p, label: 'Before' })), ...after.map((p) => ({ ...p, label: p.stage === 'video' ? 'Video' : 'After' }))];
  const urls = useSignedUrls(shots.map((p) => ({ kind: isVideo(p.path) ? 'video' : 'photo', path: p.path, seconds: null })));

  async function yes() {
    if (asking && !answered(answers)) return setMsg('Answer the three questions first.');
    setBusy(true);
    setMsg(null);
    if (asking) {
      const a = await sendAnswers(job.id, answers);
      if (!a.ok) {
        setBusy(false);
        return setMsg(a.why);
      }
    }
    const r = await ask('confirm_work', { p_job: job.id });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    toast.show(done(job.paid_by_pechkas ? 'Pechkas pays for this repair.' : `Now pay ${name} ${rupees(job.collect_paisa)}.`, 'Thank you'));
    onChanged();
  }

  useEffect(() => setMsg(null), [job.stage]);

  return (
    <View style={{ flex: 1, backgroundColor: colour.white }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <YellowTop>
          <View style={s.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.kicker}>
                {trade} · {job.ref}
              </Text>
              <Text style={s.topTitle} accessibilityRole="header">
                {timed ? 'Did he do the work?' : 'Is it working?'}
              </Text>
            </View>
            <View style={s.ring}>
              <WorkArt art={workArt(job.trade, job.title)} source={pictureOf(job.trade, job.title)} size={40} picture={58} />
            </View>
          </View>
        </YellowTop>
        <View style={s.body}>
          <Text style={s.lead}>{name} says the work is finished. Check it, then pay him.</Text>
          {shots.length ? (
            <View style={s.shots}>
              {shots.map((p) => (
                <Press
                  key={p.path}
                  onPress={urls[p.path] ? () => Linking.openURL(urls[p.path]) : undefined}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={p.label}
                  sink={0.98}
                  style={s.shotWrap}
                >
                  {urls[p.path] && !isVideo(p.path) ? <Image source={{ uri: urls[p.path] }} style={s.shot} /> : <View style={[s.shot, s.shotEmpty]}><Icon name={isVideo(p.path) ? 'video' : 'camera'} size={24} color={colour.steel} /></View>}
                  <Text style={s.shotLabel}>{p.label}</Text>
                </Press>
              ))}
            </View>
          ) : null}
          <View style={s.payBox}>
            <View style={s.payRow}>
              <Text style={s.payLabel}>{job.paid_by_pechkas ? 'Paid by Pechkas' : `You pay ${name}`}</Text>
              <Text style={s.payFigure}>{job.paid_by_pechkas ? 'Nothing to pay' : rupees(job.collect_paisa)}</Text>
            </View>
            {pay && !job.paid_by_pechkas ? (
              <View style={s.payTo}>
                <DuoIcon name="wallet" size={24} />
                <View style={{ flex: 1 }}>
                  <Text selectable style={s.payNumber}>
                    {showMobile(pay.number)}
                  </Text>
                  <Text style={s.small}>
                    {pay.method === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} · {pay.name}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
          {asking ? <TrialQuestions name={name} value={answers} onChange={setAnswers} /> : null}
          {job.check_due ? <Text style={s.small}>If you do nothing, it counts as finished on {when(job.check_due)}.</Text> : null}
          <Notice text={msg} />
          <View style={{ gap: 10, marginTop: 4 }}>
            <BigButton green label={timed ? 'Yes, it is done' : 'Yes, it works'} busy={busy} onPress={yes} />
            {/* A form of its own, on its own page (app/check/[id].tsx): never a sheet. */}
            <BigButton grey label="Not finished yet" onPress={() => router.push({ pathname: '/check/[id]', params: { id: job.id } })} />
          </View>
          <Press onPress={() => toOffice(job.id)} accessibilityRole="button" sink={0.98} style={s.row}>
            <View style={s.rowTile}>
              <DuoIcon name="support" size={22} />
            </View>
            <Text style={s.rowText}>Get help with this job</Text>
            <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
          </Press>
          <Press onPress={() => router.push({ pathname: '/emergency/[job]', params: { job: job.id } })} accessibilityRole="button" sink={0.98} style={s.row}>
            <View style={[s.rowTile, { backgroundColor: colour.softBrick }]}>
              <DuoIcon name="shield" size={22} />
            </View>
            <Text style={[s.rowText, { color: colour.brick }]}>Emergency</Text>
            <Icon name="chevronRight" size={18} color={colour.brick} strokeWidth={2.2} />
          </Press>
        </View>
      </ScrollView>
      <View style={{ height: insets.bottom }} />
      <SystemBars bg={colour.white} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  priceCard: { gap: 12, marginTop: 12 },
  was: { fontFamily: font.bodySemi, fontSize: 14, color: colour.steel },
  newPrice: { fontFamily: font.display, fontSize: 40, lineHeight: 48, color: colour.ink },
  said: { gap: 2, padding: 14, borderRadius: 16, backgroundColor: colour.canvas },
  saidWho: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel },
  saidText: { fontFamily: font.bodySemi, fontSize: 15.5, lineHeight: 22, color: colour.ink },
  changePhoto: { width: '100%', height: 170, borderRadius: 16 },
  small: { fontFamily: font.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colour.steel },
  topRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 18, paddingTop: 28, paddingBottom: 18 },
  kicker: { fontFamily: font.bodySemi, fontSize: 13, color: colour.onYellow },
  topTitle: { fontFamily: font.display, fontSize: 27, lineHeight: 33, color: colour.ink },
  ring: { width: 64, height: 64, borderRadius: 32, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  body: { paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  lead: { fontFamily: font.bodyMedium, fontSize: 15, lineHeight: 21, color: colour.inkSoft },
  shots: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  shotWrap: { flexGrow: 1, flexBasis: 140, gap: 6 },
  shot: { width: '100%', height: 130, borderRadius: 16 },
  shotEmpty: { backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  shotLabel: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel, textAlign: 'center' },
  payBox: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: colour.softYellow },
  payRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  payLabel: { flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: colour.inkSoft },
  payFigure: { fontFamily: font.display, fontSize: 24, color: colour.ink },
  payTo: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colour.white },
  payNumber: { fontFamily: font.display, fontSize: 17, color: colour.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  rowTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15.5, color: colour.ink },
});
