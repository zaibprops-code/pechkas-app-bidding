import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { commission, CURRENCY, pkClock, rupees, technicianKeeps } from '@pechkas/shared';
import { Icon } from '../components/Icon';
import { DuoIcon } from '../components/DuoIcon';
import { Press } from '../components/Press';
import { Loading, Notice } from '../components/ui';
import { useToast } from '../components/Toast';
import { JobReports } from '../components/Reports';
import { useSignedUrls } from '../post/RemoteMedia';
import { detailOf, takePhoto, takeVideo, upload } from '../post/media';
import { fixNow } from '../components/Map';
import { useAccount } from '../account';
import { ask, supabase } from '../supabase';
import { toOffice } from '../office';
import { done } from '../message';
import { fill, proError, useProWords, type ProWords } from '../words';
import { colour, font } from '../theme';
import { BigButton, FormInput, FormPage } from './Form';
import { ArrivalCheck, type ActiveJob } from './OnTheJob';

/**
 * The pages of a job in progress (A154, the owner's approved mocks of 30
 * November 2026, the inDrive way): everything with something to fill in is a
 * page of its own, with Close at the top and its one button at the foot —
 * the start code at the door, Cannot get in?, I can't come, Report a problem,
 * Request a new price and Work finished. The job's screen itself is the map
 * and its sheet (src/pro/Trip.tsx). Every rule is the database's, exactly as
 * before: each page sends the same function the old card did.
 */

export type JobPageKind = 'door' | 'cant-get-in' | 'cant-come' | 'report' | 'new-price' | 'finish';

/** His job, read again from pro_my_jobs() while the page is in front; null once it is no longer his. */
export function useProJob(id: string) {
  const [job, setJob] = useState<ActiveJob | null | undefined>(undefined);
  const [cap, setCap] = useState<number | null>(null);
  const load = useCallback(async () => {
    if (!supabase) return;
    const [m, t] = await Promise.all([supabase.rpc('pro_my_jobs'), supabase.rpc('my_trades')]);
    if (m.error) return;
    setJob(((m.data as ActiveJob[]) ?? []).find((j) => j.id === id) ?? null);
    setCap(t.error ? null : ((t.data as { price_cap_paisa?: number | null })?.price_cap_paisa ?? null));
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 10000);
      return () => clearInterval(t);
    }, [load]),
  );
  return { job, cap, load };
}

const close = () => (router.canGoBack() ? router.back() : router.replace('/pro'));

export function JobPage({ id, kind }: { id: string; kind: JobPageKind }) {
  const { w } = useProWords();
  const { job, cap, load } = useProJob(id);
  const { session } = useAccount();
  if (job === undefined) return <Loading />;
  if (job === null) {
    // Moved on (finished, cancelled, or taken back): back to Jobs, which shows where it stands.
    return (
      <FormPage onClose={close} title={w.errStage}>
        <BigButton label={w.back} onPress={close} />
      </FormPage>
    );
  }
  const userId = session?.user.id ?? '';
  if (kind === 'door') return <Door j={job} w={w} userId={userId} onChanged={load} />;
  if (kind === 'cant-get-in') return <CantGetIn j={job} w={w} userId={userId} onChanged={load} />;
  if (kind === 'cant-come') return <CantCome j={job} w={w} />;
  if (kind === 'report') return <Report j={job} w={w} />;
  if (kind === 'new-price') return <NewPrice j={job} w={w} userId={userId} firstCap={job.first_job ? cap : null} />;
  return <Finish j={job} w={w} userId={userId} />;
}

/** The small bar title: the job's number, and where he is. */
function Bar({ text }: { text: string }) {
  return <Text style={s.barText}>{text}</Text>;
}

// =============================================================================
// At the door: the start code, the photo before, Start the job.

function Door({ j, w, userId, onChanged }: { j: ActiveJob; w: ProWords; userId: string; onChanged: () => void }) {
  const toast = useToast();
  const [code, setCode] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const input = useRef<TextInput>(null);
  const name = j.customer_first_name;

  // The job has moved on (he started it, or she cancelled): this page has done its work.
  useEffect(() => {
    if (j.stage !== 'arrived') close();
  }, [j.stage]);

  async function start() {
    setMsg(null);
    if (code.length !== 4) return input.current?.focus();
    if (!photos.length) return setMsg(w.errPhotos);
    setBusy(true);
    const r = await ask('start_work', { p_job: j.id, p_code: code, p_photos: photos });
    setBusy(false);
    if (!r.ok) {
      setWrong(r.field === 'code');
      if (r.field !== 'code') setMsg(proError(w, r.field, r.why));
      onChanged();
      return;
    }
    toast.show(done(w.tripWorking));
    close();
  }

  const ready = code.length === 4 && photos.length > 0 && !j.code_locked;
  return (
    <FormPage
      onClose={close}
      bar={<Bar text={fill(w.doorBar, { ref: j.ref })} />}
      foot={
        <>
          {j.code_locked ? <BigButton label={w.callOffice} onPress={() => toOffice(j.id)} /> : <BigButton label={w.start} pale={!ready} busy={busy} onPress={start} />}
          <View style={s.links}>
            {j.not_home_from !== undefined ? <Link label={w.nhTitle} onPress={() => router.push({ pathname: '/pro/cant-get-in/[id]', params: { id: j.id } })} /> : null}
            {j.customer_phone ? <Link label={fill(w.callName, { name })} onPress={() => Linking.openURL(`tel:+${j.customer_phone!.replace(/^\+/, '')}`)} /> : null}
          </View>
        </>
      }
    >
      {j.arrival ? <ArrivalCheck j={j} w={w} onChanged={onChanged} /> : null}
      {j.face_needed ? <Box tone="yellow" text={w.faceWait} /> : null}
      {j.code_locked ? (
        <Box tone="brick" text={w.codeLocked} />
      ) : (
        <>
          <Text style={s.h2} accessibilityRole="header">
            {fill(w.doorTitle, { name })}
          </Text>
          <CodeBoxes code={code} setCode={(c) => { setCode(c); setWrong(false); }} wrong={wrong} input={input} label={w.codeLabel} />
          {wrong ? (
            <Text style={s.wrong} accessibilityRole="alert">
              {fill(w.doorWrong, { name, n: j.code_tries_left })}
            </Text>
          ) : null}
          <ShotRow label={w.beforePhoto} sub={fill(w.doorPhotoSub, { name })} paths={photos} setPaths={setPhotos} userId={userId} w={w} onProblem={setMsg} needed />
          <Text style={s.note}>{w.changeAfterCode}</Text>
        </>
      )}
      <Notice text={msg} />
    </FormPage>
  );
}

/** Four big boxes over one hidden field: a tap anywhere types the code. */
function CodeBoxes({ code, setCode, wrong, input, label }: { code: string; setCode: (c: string) => void; wrong: boolean; input: React.RefObject<TextInput | null>; label: string }) {
  return (
    <Press onPress={() => input.current?.focus()} accessibilityRole="none" sink={1} style={s.codeRow}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={[s.codeBox, code.length === i && !wrong ? s.codeBoxOn : null, wrong ? s.codeBoxBad : null]}>
          <Text style={[s.codeDigit, wrong && { color: colour.brick }]}>{code[i] ?? ''}</Text>
        </View>
      ))}
      <TextInput
        ref={input}
        value={code}
        onChangeText={(t) => setCode(t.replace(/[^0-9]/g, '').slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        accessibilityLabel={label}
        style={s.codeHidden}
        caretHidden
      />
    </Press>
  );
}

// =============================================================================
// Cannot get in: the database decides when he may ask, how long she has, when he may report.

function CantGetIn({ j, w, userId, onChanged }: { j: ActiveJob; w: ProWords; userId: string; onChanged: () => void }) {
  const toast = useToast();
  const [now, setNow] = useState(Date.now());
  const [photo, setPhoto] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [noCamera, setNoCamera] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (j.stage !== 'arrived') close();
  }, [j.stage]);
  const name = j.customer_first_name;
  const nh = j.not_home;
  const at = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : Infinity);

  async function go(fn: string, args: Record<string, unknown>, said?: string) {
    setBusy(true);
    setMsg(null);
    // The report carries a fresh reading, judged by the database like his arrival.
    if (fn === 'pro_report_not_home') args = { ...args, p_loc: await fixNow(), p_no_camera: noCamera && !args.p_photo };
    const r = await ask(fn, args);
    setBusy(false);
    if (!r.ok) {
      setMsg(proError(w, r.field, r.why));
      return onChanged();
    }
    if (said) toast.show(done(said));
    setPhoto([]);
    setNote('');
    onChanged();
  }

  const waiting = nh && (nh.status === 'asking' || nh.status === 'coming');
  const canReport = Boolean(waiting && (nh.can_report || now >= at(nh.deadline)));
  const nobodyFrom = now < at(j.not_home_from) && j.not_home_from ? pkClock(j.not_home_from) : null;
  return (
    <FormPage
      onClose={close}
      bar={<Bar text={fill(w.doorBar, { ref: j.ref })} />}
      title={w.nhTitle}
      foot={
        canReport ? (
          <>
            <BigButton label={nh!.reason === 'guard' ? w.nhReportGuard : w.nhReport} busy={busy} onPress={() => go('pro_report_not_home', { p_job: j.id, p_photo: photo[0] ?? null, p_note: note.trim() || null }, w.nhSent)} />
            <Text style={[s.note, { textAlign: 'center' }]}>{w.nhReportNote}</Text>
          </>
        ) : (
          <BigButton grey label={w.backToCode} onPress={close} />
        )
      }
    >
      <Text style={s.sub}>{fill(w.cantGetInSub, { name })}</Text>
      {!nh ? (
        <>
          {now < at(j.guard_from) ? <Box tone="yellow" text={w.nhWindowFirst} /> : null}
          <Option label={w.nhGuard} on={false} disabled={now < at(j.guard_from) || busy} onPress={() => go('pro_cannot_get_in', { p_job: j.id, p_reason: 'guard' })} />
          <Option label={w.nhNobody} hint={nobodyFrom ? `from ${nobodyFrom}` : undefined} on={false} disabled={now < at(j.not_home_from) || busy} onPress={() => go('pro_cannot_get_in', { p_job: j.id, p_reason: 'nobody_home' })} />
          {nobodyFrom ? <Text style={s.note}>{fill(w.nhCallFirst, { name, time: nobodyFrom })}</Text> : null}
        </>
      ) : (
        <Option label={nh.reason === 'guard' ? w.nhGuard : w.nhNobody} on onPress={() => {}} disabled />
      )}
      {waiting && !canReport ? (
        <Box tone="yellow" text={fill(nh!.status === 'coming' ? w.nhComing : nh!.reason === 'guard' ? w.nhAskedGuard : w.nhAsked, { name, time: pkClock(nh!.deadline) })} />
      ) : null}
      {canReport ? (
        <>
          <Box tone="yellow" text={w.nhCanReport} />
          {noCamera ? (
            <Text style={s.note}>{w.nhNoCameraNote}</Text>
          ) : (
            <ShotRow label={w.nhPhotoIfNeeded} paths={photo} setPaths={setPhoto} userId={userId} w={w} onProblem={setMsg} max={1} />
          )}
          {!noCamera && photo.length === 0 ? <Link label={w.nhNoCamera} onPress={() => setNoCamera(true)} left /> : null}
          <FormInput label={w.nhNote} value={note} onChangeText={setNote} maxLength={300} />
        </>
      ) : null}
      <Notice text={msg} />
    </FormPage>
  );
}

// =============================================================================
// I can't come (D11): from my_assigned_job() in the database, only while withdraw_kind() allows.

const REASONS = ['emergency', 'vehicle', 'other_job', 'cannot_reach', 'unwell', 'other'] as const;
type Reason = (typeof REASONS)[number];

function CantCome({ j, w }: { j: ActiveJob; w: ProWords }) {
  const toast = useToast();
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const name = j.customer_first_name;
  const kind = j.withdraw_kind_now;

  async function send() {
    if (!reason) return;
    setBusy(true);
    setMsg(null);
    const r = await ask('pro_withdraw', { p_job: j.id, p_reason: reason, p_note: note.trim() || null });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    toast.show(done(w.cantSent));
    router.dismissTo('/pro');
  }

  return (
    <FormPage onClose={close} bar={<Bar text={j.ref} />} title={w.cantTitle} foot={kind ? <BigButton red label={w.cantConfirm} pale={!reason} busy={busy} onPress={send} /> : <BigButton grey label={w.back} onPress={close} />}>
      {kind ? (
        <>
          {REASONS.map((r) => (
            <Option key={r} label={w[`cantReason_${r}` as keyof ProWords]} on={reason === r} onPress={() => setReason(reason === r ? null : r)} />
          ))}
          <FormInput label={reason === 'other' ? w.cantNoteOther : w.cantNote} value={note} onChangeText={setNote} maxLength={200} multiline />
          <Box tone={kind === 'late' ? 'brick' : 'green'} text={`${kind === 'late' ? fill(w.cantLate, { n: j.late_withdrawals_at ?? 3, days: j.flag_days ?? 60 }) : w.cantNormal} ${fill(w.cantAfter, { name })}`} />
        </>
      ) : (
        // His arrival counts now: the database no longer lets him withdraw.
        <Box tone="yellow" text={w.errStage} />
      )}
      <Notice text={msg} />
    </FormPage>
  );
}

// =============================================================================
// Report a problem: report() for this job; Pechkas Support answers in writing, in the app.

function Report({ j, w }: { j: ActiveJob; w: ProWords }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(0);

  async function send() {
    setBusy(true);
    setMsg(null);
    const r = await ask('report', { p_job: j.id, p_kind: 'problem', p_text: text });
    setBusy(false);
    if (!r.ok) return setMsg(proError(w, r.field, r.why));
    toast.show(done(w.reportSentDone));
    setText('');
    setSent((n) => n + 1);
  }

  return (
    <FormPage onClose={close} bar={<Bar text={j.ref} />} title={w.reportProblem} foot={<BigButton label={w.reportSend} pale={text.trim().length < 5} busy={busy} onPress={send} />}>
      <Text style={s.sub}>{w.reportSub}</Text>
      <FormInput label={w.reportPlaceholder} value={text} onChangeText={setText} maxLength={500} multiline style={{ minHeight: 96, textAlignVertical: 'top' }} />
      <Notice text={msg} />
      {/* What he told Support about this job, and its answers. */}
      <JobReports job={j.id} again={sent} />
      <Press onPress={() => router.push({ pathname: '/emergency/[job]', params: { job: j.id } })} accessibilityRole="button" sink={0.98} style={s.danger}>
        <View style={s.dangerTile}>
          <DuoIcon name="shield" size={22} />
        </View>
        <Text style={s.dangerText}>{w.emergency}</Text>
        <Icon name="chevronRight" size={18} color={colour.brick} strokeWidth={2.2} />
      </Press>
    </FormPage>
  );
}

// =============================================================================
// Request a new price: a request until she approves it; the start code is the proof he is there.

const PRICE_STEP = 10000;

function NewPrice({ j, w, userId, firstCap }: { j: ActiveJob; w: ProWords; userId: string; firstCap: number | null }) {
  const toast = useToast();
  const [price, setPrice] = useState(String(Math.round(j.agreed_paisa / 100)));
  const [parts, setParts] = useState('');
  const [reason, setReason] = useState('');
  const [photo, setPhoto] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const typed = Number(price.replace(/[^0-9]/g, ''));
  const paisa = Number.isFinite(typed) && typed > 0 ? typed * 100 : null;
  // A104: on a first job, the work in the new price (price less parts with a receipt) against the limit.
  const partsPaisa = Number(parts.replace(/[^0-9]/g, '')) * 100 || 0;
  const overLimit = firstCap !== null && paisa !== null && paisa - partsPaisa > firstCap;
  const bps = j.commission_bps ?? null;
  const name = j.customer_first_name;

  const bump = (by: number) => setPrice(String(Math.max(0, Math.round(((paisa ?? j.agreed_paisa) + by) / 100))));

  async function send() {
    setErrors({});
    if (!paisa) return setErrors({ price: w.errNewPrice });
    setBusy(true);
    const r = await ask('ask_change', {
      p_job: j.id,
      p_price_paisa: paisa,
      p_reason: reason,
      p_photo: photo[0] ?? null,
      ...(firstCap !== null ? { p_parts_paisa: partsPaisa || null } : {}),
    });
    setBusy(false);
    if (!r.ok) {
      const field = r.field ?? 'form';
      const words: Record<string, string> = { price: w.errNewPrice, parts: w.errPartsInPrice, reason: w.errReason, photos: w.errPhotos, stage: w.errStage };
      return setErrors({ [field]: words[field] ?? r.why });
    }
    toast.show(done(fill(w.tripWaiting, { name, price: rupees(paisa), was: rupees(j.agreed_paisa) })));
    close();
  }

  const keep = paisa && bps !== null ? technicianKeeps(paisa - Math.min(partsPaisa, paisa), bps) + Math.min(partsPaisa, paisa) : null;
  return (
    <FormPage onClose={close} bar={<Bar text={j.ref} />} title={w.newPrice} foot={<BigButton label={w.sendChange} pale={!paisa || paisa === j.agreed_paisa || !reason.trim() || !photo.length} busy={busy} onPress={send} />}>
      <Text style={s.sub}>{fill(w.newPriceSub, { name })}</Text>
      <View style={s.stepper}>
        <Press onPress={() => bump(-PRICE_STEP)} accessibilityRole="button" accessibilityLabel={w.newPriceLower} sink={0.9} style={s.pm}>
          <Icon name="minus" size={24} color={colour.ink} strokeWidth={2.4} />
        </Press>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={s.priceRow}>
            <Text style={s.rs}>{CURRENCY}</Text>
            <TextInput
              value={price}
              onChangeText={(t) => setPrice(t.replace(/[^0-9]/g, '').slice(0, 7))}
              keyboardType="number-pad"
              accessibilityLabel={w.newPriceLabel}
              style={[s.priceInput, { width: Math.max(3, price.length) * 21 + 8 }]}
            />
          </View>
          {keep !== null ? <Text style={s.keep}>{fill(w.newPriceKeep, { keep: rupees(keep), was: rupees(j.agreed_paisa) })}</Text> : null}
        </View>
        <Press onPress={() => bump(PRICE_STEP)} accessibilityRole="button" accessibilityLabel={w.newPriceHigher} sink={0.9} style={[s.pm, s.pmYellow]}>
          <Icon name="plus" size={24} color={colour.ink} strokeWidth={2.4} />
        </Press>
      </View>
      {errors.price ? <Text style={s.wrong}>{errors.price}</Text> : null}
      {firstCap !== null ? (
        <>
          <FormInput label={w.partsInChange} value={parts} onChangeText={(t) => setParts(t.replace(/[^0-9]/g, '').slice(0, 7))} keyboardType="number-pad" error={errors.parts} />
          {/* Before he sends it: allowed, but the job will not count. */}
          {overLimit ? <Box tone="yellow" text={w.overFirstLimit} /> : null}
        </>
      ) : null}
      <FormInput label={w.reasonLabel} value={reason} onChangeText={setReason} maxLength={300} multiline error={errors.reason} />
      <ShotRow label={w.changePhoto} paths={photo} setPaths={setPhoto} userId={userId} w={w} onProblem={(m) => setErrors(m ? { photos: m } : {})} max={1} needed />
      {errors.photos ? <Text style={s.wrong}>{errors.photos}</Text> : null}
      <Box tone="yellow" text={fill(w.declineFee, { fee: rupees(j.visit_fee_paisa) })} />
      {errors.stage || errors.form ? <Notice text={errors.stage ?? errors.form} /> : null}
    </FormPage>
  );
}

// =============================================================================
// Work finished: photos, parts with a receipt, a video if he wants, a note for her, then she checks.

function Finish({ j, w, userId }: { j: ActiveJob; w: ProWords; userId: string }) {
  const toast = useToast();
  const [photos, setPhotos] = useState<string[]>([]);
  const [parts, setParts] = useState('');
  const [receipt, setReceipt] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [advice, setAdvice] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [field, setField] = useState<string | null>(null);
  const partsPaisa = Number(parts || '0') * 100;
  const labour = Math.max(j.agreed_paisa - partsPaisa, 0);
  const bps = j.commission_bps ?? null;
  const name = j.customer_first_name;

  async function addVideo() {
    setMsg(null);
    setVideoBusy(true);
    try {
      const m = await takeVideo(true);
      if (m) setVideo(await upload(m, userId));
    } catch (e) {
      setMsg(`${w.errPhotos} (Details: ${detailOf(e)})`);
      setField('video');
    } finally {
      setVideoBusy(false);
    }
  }

  async function finish() {
    setMsg(null);
    setField(null);
    if (!photos.length) {
      setField('photos');
      return setMsg(w.errPhotos);
    }
    setBusy(true);
    // His note first: a refused note never leaves the job finished without it.
    if (advice.trim()) {
      const n = await ask('pro_set_note', { p_job: j.id, p_note: advice });
      if (!n.ok) {
        setBusy(false);
        setField('advice');
        return setMsg(proError(w, n.field, n.why));
      }
    }
    const r = await ask('finish_work', { p_job: j.id, p_photos: photos, p_parts_paisa: partsPaisa, p_receipt: partsPaisa > 0 ? (receipt[0] ?? null) : null, p_video: video });
    setBusy(false);
    if (!r.ok) {
      setField(r.field ?? null);
      return setMsg(proError(w, r.field, r.why));
    }
    toast.show(done(fill(w.finishedDone, { name })));
    close();
  }

  return (
    <FormPage
      onClose={close}
      bar={<Bar text={j.ref} />}
      title={w.finish}
      foot={
        <>
          <Text style={[s.note, { textAlign: 'center' }]}>{j.paid_by_pechkas ? w.guaranteeRepairNote : fill(w.finishNote, { price: rupees(j.agreed_paisa) })}</Text>
          <BigButton label={w.finish} pale={!photos.length} busy={busy} onPress={finish} />
        </>
      }
    >
      <ShotRow label={w.afterPhoto} paths={photos} setPaths={setPhotos} userId={userId} w={w} onProblem={setMsg} needed bad={field === 'photos'} />
      <FormInput label={w.partsLabel} value={parts} onChangeText={(t) => setParts(t.replace(/[^0-9]/g, '').slice(0, 7))} keyboardType="number-pad" error={field === 'parts' ? msg : null} />
      {partsPaisa > 0 ? <ShotRow label={w.receiptPhoto} sub={w.receiptSub} paths={receipt} setPaths={setReceipt} userId={userId} w={w} onProblem={setMsg} max={1} needed bad={field === 'receipt'} /> : null}
      <Press onPress={video ? undefined : addVideo} accessibilityRole="button" accessibilityLabel={w.showWorking} sink={0.98} style={s.shot}>
        <View style={[s.tile, field === 'video' && s.tileBad]}>
          {video ? <Icon name="check" size={30} color={colour.green} strokeWidth={2.6} /> : <Icon name="video" size={28} color={colour.ink} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.shotLabel}>{w.showWorking}</Text>
          <Text style={[s.shotSub, video ? { color: colour.green } : null]}>{videoBusy ? w.uploading : video ? w.photoTaken : w.videoSub}</Text>
        </View>
      </Press>
      <FormInput label={w.adviceLabel} value={advice} onChangeText={setAdvice} maxLength={300} multiline error={field === 'advice' ? msg : null} />
      {bps !== null && !j.paid_by_pechkas ? (
        <View style={[s.box, s.boxGreen, s.feeRow]}>
          <Text style={s.feeText}>{fill(w.feeKeep, { fee: rupees(commission(labour, bps)), keep: rupees(j.agreed_paisa - commission(labour, bps)) })}</Text>
        </View>
      ) : null}
      {msg && !['parts', 'advice'].includes(field ?? '') ? <Notice text={msg} /> : null}
    </FormPage>
  );
}

// =============================================================================
// Shared pieces.

/**
 * A photo straight from the camera, uploaded at once so a failed tap later does
 * not lose it: the tile (a camera, or the picture), its name and whether it is
 * needed. More than one photo shows them in a row before the tile.
 */
export function ShotRow({
  label,
  sub,
  paths,
  setPaths,
  userId,
  w,
  onProblem,
  max = 4,
  needed = false,
  bad = false,
}: {
  label: string;
  sub?: string;
  paths: string[];
  setPaths: (p: string[]) => void;
  userId: string;
  w: ProWords;
  onProblem: (m: string | null) => void;
  max?: number;
  needed?: boolean;
  bad?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const urls = useSignedUrls(paths.map((path) => ({ kind: 'photo', path, seconds: null })));
  async function add() {
    onProblem(null);
    setBusy(true);
    try {
      const m = await takePhoto(true);
      if (m) setPaths([...paths, await upload(m, userId)]);
    } catch (e) {
      onProblem(e instanceof Error && e.message === 'camera' ? w.errCamera : w.errPhotos);
    } finally {
      setBusy(false);
    }
  }
  const status = busy ? w.uploading : paths.length ? w.photoTaken : sub ?? (needed ? w.photoNeeded : w.photoOptional);
  return (
    <View style={s.shot}>
      {paths.map((p) => (urls[p] ? <Image key={p} source={{ uri: urls[p] }} style={s.tile} /> : <View key={p} style={[s.tile, { backgroundColor: colour.tile }]} />))}
      {paths.length < max ? (
        <Press onPress={busy ? undefined : add} accessibilityRole="button" accessibilityLabel={label} sink={0.95} style={[s.tile, bad && s.tileBad]}>
          <Icon name={paths.length ? 'plus' : 'camera'} size={28} color={bad ? colour.brick : colour.ink} />
        </Press>
      ) : null}
      {paths.length < 2 ? (
        <View style={{ flex: 1 }}>
          <Text style={s.shotLabel}>{label}</Text>
          <Text style={[s.shotSub, paths.length ? { color: colour.green } : bad ? { color: colour.brick } : null]}>{status}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** A choice in a list: a grey row, black outline and a filled circle when chosen. */
export function Option({ label, hint, on, onPress, disabled = false }: { label: string; hint?: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Press
      onPress={disabled ? undefined : onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on, disabled }}
      accessibilityLabel={label}
      sink={0.98}
      style={[s.option, on && s.optionOn]}
    >
      <Text style={[s.optionText, disabled && !on ? { color: colour.steel } : null]}>{label}</Text>
      {hint ? <Text style={s.optionHint}>{hint}</Text> : null}
      <View style={[s.radio, on && s.radioOn]} />
    </Press>
  );
}

export function Box({ tone, text }: { tone: 'yellow' | 'green' | 'brick'; text: string }) {
  return (
    <View style={[s.box, tone === 'green' ? s.boxGreen : tone === 'brick' ? s.boxBrick : null]}>
      <Text style={[s.boxText, tone === 'green' ? { color: colour.green } : tone === 'brick' ? { color: colour.brick } : null]}>{text}</Text>
    </View>
  );
}

export function Link({ label, onPress, left = false }: { label: string; onPress: () => void; left?: boolean }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" sink={0.95} style={[s.link, left && { alignSelf: 'flex-start' }]}>
      <Text style={s.linkText}>{label}</Text>
    </Press>
  );
}

const s = StyleSheet.create({
  barText: { fontFamily: font.displayBold, fontSize: 15, color: colour.ink },
  h2: { fontFamily: font.display, fontSize: 22, lineHeight: 28, color: colour.ink },
  sub: { fontFamily: font.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colour.steel, marginTop: -6 },
  note: { fontFamily: font.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colour.steel },
  wrong: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: colour.brick, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 20 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: 4 },
  linkText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.ink, textDecorationLine: 'underline' },
  codeRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingVertical: 4 },
  codeBox: { width: 64, height: 72, borderRadius: 16, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  codeBoxOn: { backgroundColor: colour.white, borderWidth: 2, borderColor: colour.ink },
  codeBoxBad: { backgroundColor: colour.softBrick, borderWidth: 2, borderColor: colour.brick },
  codeDigit: { fontFamily: font.display, fontSize: 30, color: colour.ink },
  codeHidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  shot: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  tile: { width: 84, height: 84, borderRadius: 16, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tileBad: { borderWidth: 2, borderColor: colour.brick },
  shotLabel: { fontFamily: font.displayBold, fontSize: 15.5, color: colour.ink },
  shotSub: { fontFamily: font.bodyMedium, fontSize: 13, lineHeight: 18, color: colour.steel, marginTop: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colour.canvas },
  optionOn: { backgroundColor: colour.white, borderWidth: 2, borderColor: colour.ink },
  optionText: { flexShrink: 1, fontFamily: font.bodySemi, fontSize: 15.5, color: colour.ink },
  optionHint: { fontFamily: font.bodyMedium, fontSize: 12.5, color: colour.steel },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colour.steel, marginLeft: 'auto' },
  radioOn: { borderWidth: 7, borderColor: colour.ink },
  box: { padding: 14, borderRadius: 16, backgroundColor: colour.softYellow },
  boxGreen: { backgroundColor: colour.greenSoft },
  boxBrick: { backgroundColor: colour.softBrick },
  boxText: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.onYellow },
  feeRow: { flexDirection: 'row', justifyContent: 'center' },
  feeText: { fontFamily: font.displayBold, fontSize: 14.5, color: colour.green },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 20, backgroundColor: colour.canvas },
  pm: { width: 52, height: 52, borderRadius: 26, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  pmYellow: { backgroundColor: colour.yellow },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  rs: { fontFamily: font.display, fontSize: 26, color: colour.ink },
  priceInput: { fontFamily: font.display, fontSize: 32, color: colour.ink, padding: 0, textAlign: 'left' },
  keep: { fontFamily: font.bodySemi, fontSize: 13, color: colour.green, marginTop: 2, textAlign: 'center' },
  danger: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginTop: 8 },
  dangerTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colour.softBrick, alignItems: 'center', justifyContent: 'center' },
  dangerText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15.5, color: colour.brick },
});
