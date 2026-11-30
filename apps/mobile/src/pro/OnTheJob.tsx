import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { rupees } from '@pechkas/shared';
import { Button } from '../components/ui';
import { Press } from '../components/Press';
import { Stars } from '../components/Stars';
import { TradeTile } from '../customer/bits';
import { type StoredMedia } from '../post/RemoteMedia';
import { ask } from '../supabase';
import { fixNow } from '../components/Map';
import { fill, proError, type ProWords } from '../words';
import { colour, font, radius, shadow } from '../theme';

/**
 * What a job in progress is, as pro_my_jobs() gives it, and the pieces both
 * the job's screen (Trip.tsx) and its pages (JobPages.tsx) use: the arrival
 * check, and the last day's finished jobs on Jobs. The database decides every
 * step; the screens send the step they were showing, so a tap repeated on bad
 * signal cannot move the job twice.
 */

/** I'm running late and I can't come (D11): what pro_my_jobs() says about them. */
export type Reliability = {
  id: string;
  customer_first_name: string;
  withdraw_kind_now?: 'normal' | 'late' | null;
  eta_at?: string | null;
  etas_left?: number;
  eta_latest?: string;
  late_withdrawals_at?: number;
  flag_days?: number;
};

export type Stage = 'chosen' | 'on_way' | 'arrived' | 'working' | 'checking' | 'disputed';
export type Change = {
  id: string;
  from_paisa: number;
  price_paisa: number;
  reason: string;
  photo: string;
  pro_says_no_at?: string | null;
  office_decides?: boolean;
  /** A104: parts he said are in it, and whether its work is over the limit for first jobs. */
  parts_paisa?: number | null;
  over_first_limit?: boolean;
};
/** A visit fee as he may read it (visit_fee_view): never her words, only that she raised it. */
export type VisitFee = {
  id: string;
  amount_paisa: number;
  payer: 'customer' | 'pechkas';
  status: 'due' | 'paid' | 'unpaid' | 'disputed' | 'waived' | 'covered';
  reason: string;
  refund: 'owed' | 'returned' | 'charged' | null;
  customer_said: 'disagree' | 'paid' | null;
  office_note: string | null;
  can_mark: boolean;
};
export type ActiveJob = {
  id: string;
  ref: string;
  trade: string;
  title: string;
  when_kind: 'now' | 'today' | 'tomorrow' | 'later';
  when_part: 'morning' | 'afternoon' | 'evening' | null;
  when_date?: string | null;
  when_from?: number | null;
  sector: string;
  street: string;
  house: string;
  landmark: string | null;
  lat: number | null;
  lng: number | null;
  gate_note: string | null;
  customer_first_name: string;
  customer_phone: string | null;
  agreed_paisa: number;
  keeps_paisa: number;
  /** His share on this job: lower when the customer has had work done by him before. */
  commission_bps?: number;
  media: StoredMedia[];
  stage: Stage;
  code_locked: boolean;
  code_tries_left: number;
  change: Change | null;
  visit_fee_paisa: number;
  photos: { stage: string; path: string }[];
  /** He says finished, she checks (checks_and_guarantee). */
  check_due?: string | null;
  /** How long, for a helper's job (A135); she is asked "Did he do the work?". */
  work_hours?: number | null;
  not_finished?: number;
  last_check?: { round: number; reason: string; note: string | null; photo: string | null; pro_reply: string | null; can_reply: boolean } | null;
  dispute_outcome?: 'done' | 'stopped' | 'return' | null;
  dispute_note?: string | null;
  paid_by_pechkas?: boolean;
  /** Past late_from and not arrived: 15 minutes after he was due, or 30 into a window (older jobs). */
  late?: boolean;
  /** When he is due (A116): Google's minutes when she chose him, or the office's fallback; and from when he is late. */
  due_at?: string | null;
  late_from?: string | null;
  due_by_google?: boolean;
  /** He cannot get in (nobody_home): from when he may ask, and where it stands. */
  not_home_from?: string | null;
  guard_from?: string | null;
  not_home?: NotHomeState | null;
  /** His own arrival check (arrival_by_location): the result and distance, never coordinates. */
  arrival?: ArrivalState | null;
  /** D37: she has not yet confirmed his photo at her door; one of his first jobs; his checker. */
  face_needed?: boolean;
  first_job?: boolean;
  check?: { status: 'asked' | 'accepted'; kind: 'app' | 'outside'; checker: string | null } | null;
} & Omit<Reliability, 'id' | 'customer_first_name'>;

export type ArrivalState = {
  status: 'pending' | 'verified' | 'approved' | 'rejected' | 'code' | 'before_checks' | null;
  result: 'verified' | 'too_far' | 'poor_accuracy' | 'stale' | 'faked' | 'no_pin' | 'no_location' | 'outside_pakistan' | null;
  distance_m: number | null;
  accuracy_m: number | null;
  review_note: string | null;
};

export type NotHomeState = {
  reason: 'nobody_home' | 'guard';
  status: 'asking' | 'coming' | 'answered' | 'closed' | 'submitted' | 'disputed' | 'confirmed' | 'rejected';
  deadline: string;
  can_report: boolean;
};
export type FinishedJob = {
  id: string;
  ref: string;
  trade: string;
  title: string;
  sector: string;
  status: 'done' | 'stopped';
  collect_paisa: number;
  customer_first_name: string;
  parts_paisa?: number | null;
  my_rating?: number | null;
  can_rate?: boolean;
  paid_by_pechkas?: boolean;
  agreed_paisa?: number | null;
  confirmed_by?: 'customer' | 'clock' | 'office' | null;
  dispute_note?: string | null;
  visit_fee?: VisitFee | null;
};

/** What the location check found at his arrival, and checking again at the door. */
export function ArrivalCheck({ j, w, onChanged }: { j: ActiveJob; w: ProWords; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const a = j.arrival!;
  if (a.status === 'before_checks') return null;

  async function again() {
    setBusy(true);
    setMsg(null);
    const loc = await fixNow();
    const r = await ask('pro_check_arrival', { p_job: j.id, p_loc: loc });
    setBusy(false);
    if (!r.ok) setMsg(proError(w, r.field, r.why));
    onChanged();
  }

  // Distances as a person says them: "40 m", "2.0 km".
  const far = (m: number | null) => (m === null ? '?' : m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`);
  if (a.status === 'verified') return <Text style={s.okLine}>{fill(w.arrivalVerified, { m: far(a.distance_m) })}</Text>;
  if (a.status === 'approved') return <Text style={s.okLine}>{w.arrivalApproved}</Text>;
  if (a.status === 'code') return <Text style={s.okLine}>{w.arrivalCode}</Text>;
  const why = a.result ? w[`arrivalNot_${a.result}` as keyof ProWords] : w.arrivalNot_no_location;
  return (
    <View style={s.nhBox}>
      <Text style={s.waiting}>{a.status === 'rejected' ? w.arrivalRejected : fill(why, { m: far(a.distance_m), acc: a.accuracy_m ?? 0 })}</Text>
      {a.review_note ? <Text style={s.note}>“{a.review_note}”</Text> : null}
      <Text style={s.note}>{w.arrivalNotNote}</Text>
      {a.result !== 'no_pin' ? <Button kind="outline" label={w.arrivalRecheck} busy={busy} onPress={again} /> : null}
      {msg ? <Text style={s.error} accessibilityRole="alert">{msg}</Text> : null}
    </View>
  );
}

/** The last day's finished jobs: the job, what to collect, her rating; never her address. */
export function Finished({ items, w, tradeName, onChanged }: { items: FinishedJob[]; w: ProWords; tradeName: (slug: string) => string; onChanged: () => void }) {
  if (!items.length) return null;
  return (
    <View style={{ gap: 10 }}>
      <Text style={s.section} accessibilityRole="header">
        {w.finishedToday}
      </Text>
      {items.map((f) => (
        <View key={f.id} style={s.done}>
          <View style={s.doneHead}>
            <TradeTile trade={f.trade} job={f.title} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.doneTitle}>{f.title}</Text>
              <Text style={s.doneSub}>
                {f.customer_first_name} · {tradeName(f.trade)} · {f.ref}
                {f.status === 'stopped' ? ` · ${w.stoppedLine}` : ''}
              </Text>
            </View>
          </View>
          <View style={s.collectRow}>
            <Text style={s.collectLabel}>{f.paid_by_pechkas ? w.tripPaidByPechkas : w.collect.replace(': {price}', '')}</Text>
            <Text style={s.collectBig}>{rupees(f.paid_by_pechkas ? (f.agreed_paisa ?? null) : f.collect_paisa)}</Text>
          </View>
          {f.dispute_note ? <Text style={s.doneSub}>Pechkas decided: “{f.dispute_note}”</Text> : null}
          {f.visit_fee ? <FeeState fee={f.visit_fee} w={w} jobId={f.id} onChanged={onChanged} /> : null}
          {f.confirmed_by === 'clock' ? <Text style={s.doneSub}>Counted as finished after 24 hours, unchecked.</Text> : null}
          {f.can_rate ? <RateCustomer f={f} w={w} onDone={onChanged} /> : null}
          {f.my_rating ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={s.doneSub}>{w.rated}</Text>
              <Stars value={f.my_rating} size={14} />
            </View>
          ) : null}
          {f.status === 'done' && !f.paid_by_pechkas ? (
            <Press onPress={() => router.push('/pro/money')} accessibilityRole="link" style={s.unpaidLink}>
              <Text style={s.unpaidLinkText}>
                {w.unpaidTitle} {w.unpaidReportOn}
              </Text>
            </Press>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/**
 * A visit fee's state, and his two buttons while it is his to say: paid, or
 * not paid. Once paid it stays paid; a mistake is the office's to put right.
 */
export function FeeState({ fee, w, jobId, onChanged }: { fee: VisitFee; w: ProWords; jobId: string; onChanged: () => void }) {
  const [busy, setBusy] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const amount = rupees(fee.amount_paisa);
  const line =
    fee.status === 'waived'
      ? fee.refund === 'owed'
        ? fill(w.feeRefund, { fee: amount })
        : w.feeWaived
      : fee.status === 'covered'
        ? fill(w.feeCovered, { fee: amount })
        : fee.status === 'paid'
          ? fill(w.feePaid, { fee: amount })
          : fee.status === 'unpaid'
            ? fill(w.feeUnpaid, { fee: amount })
            : fee.status === 'disputed'
              ? fee.customer_said === 'paid'
                ? fill(w.feeDisputedPaid, { fee: amount })
                : fill(w.feeDisputed, { fee: amount })
              : fill(w.feeDue, { fee: amount });

  async function mark(paid: boolean) {
    setBusy(paid);
    setMsg(null);
    const r = await ask('pro_visit_fee', { p_job: jobId, p_paid: paid });
    setBusy(null);
    if (!r.ok) return setMsg(r.why);
    onChanged();
  }

  return (
    <View style={[s.feeBox, fee.status === 'unpaid' || fee.refund === 'owed' ? s.feeBoxWarn : null]}>
      <Text style={s.feeText}>{line}</Text>
      {fee.status === 'waived' && fee.office_note ? <Text style={s.doneSub}>Pechkas: “{fee.office_note}”</Text> : null}
      {fee.can_mark ? (
        <View style={s.feeButtons}>
          <Button kind="green" label={w.feeWasPaid} busy={busy === true} onPress={() => mark(true)} />
          {fee.status === 'due' ? <Button kind="outline" label={w.feeNotPaid} busy={busy === false} onPress={() => mark(false)} /> : null}
        </View>
      ) : null}
      {msg ? <Text style={[s.error, { color: colour.brick }]}>{msg}</Text> : null}
    </View>
  );
}

/** He rates the customer: only Pechkas sees it, and the screen says so. */
function RateCustomer({ f, w, onDone }: { f: FinishedJob; w: ProWords; onDone: () => void }) {
  const [stars, setStars] = useState(0);
  const [words, setWords] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function send() {
    if (!stars) return setMsg(w.errStars);
    setBusy(true);
    const r = await ask('rate_job', { p_job: f.id, p_stars: stars, p_words: words });
    setBusy(false);
    if (!r.ok) return setMsg(proError(w, r.field, r.why));
    onDone();
  }

  return (
    <View style={{ width: '100%', gap: 6 }}>
      <Text style={s.rateTitle}>{fill(w.rateCustomer, { name: f.customer_first_name })}</Text>
      <Stars value={stars} onPick={setStars} size={32} label={fill(w.rateCustomer, { name: f.customer_first_name })} />
      {stars ? (
        <>
          <TextInput value={words} onChangeText={setWords} maxLength={300} placeholder={w.rateWords} placeholderTextColor={colour.steel} accessibilityLabel={w.rateWords} style={s.input} />
          <Text style={s.doneSub}>{w.rateNote}</Text>
          <Button kind="yellow" label={w.rateSend} busy={busy} onPress={send} />
        </>
      ) : null}
      {msg ? <Text style={[s.error, { color: colour.brick }]}>{msg}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  dueLine: { fontFamily: font.bodySemi, fontSize: 14, color: colour.green },
  unpaidLink: { width: '100%', minHeight: 44, justifyContent: 'center' },
  unpaidLinkText: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.green, textDecorationLine: 'underline' },
  feeBox: { width: '100%', gap: 8, padding: 12, borderRadius: 16, backgroundColor: colour.softYellow },
  feeBoxWarn: { backgroundColor: colour.softBrick },
  feeText: { fontFamily: font.bodySemi, fontSize: 14.5, lineHeight: 20, color: colour.ink },
  feeButtons: { gap: 8 },
  paidBox: { gap: 4, padding: 12, borderRadius: 16, backgroundColor: colour.softYellow },
  paidTitle: { fontFamily: font.bodySemi, fontSize: 14.5, color: colour.ink },
  saidBox: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: colour.cream },
  saidTitle: { fontFamily: font.display, fontSize: 16, lineHeight: 21, color: colour.ink },
  saidQuote: { fontFamily: font.bodyMedium, fontSize: 15, lineHeight: 21, color: colour.ink },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4, borderRadius: 18, backgroundColor: colour.canvas },
  actionOn: { backgroundColor: colour.softYellow },
  actionText: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink },
  map: { height: 160, borderRadius: 16 },
  card: { gap: 10, padding: 14, borderRadius: 22 },
  feeLine: { fontFamily: font.bodySemi, fontSize: 14, color: colour.green },
  chosen: { backgroundColor: colour.white },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colour.ink },
  badgeText: { fontFamily: font.bodySemi, fontSize: 12, color: colour.yellow },
  when: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink },
  title: { fontFamily: font.displayBold, fontSize: 19, lineHeight: 24, color: colour.ink },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addr: { fontFamily: font.bodySemi, fontSize: 16, color: colour.ink },
  addrSub: { fontFamily: font.body, fontSize: 14, color: colour.inkSoft },
  money: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  moneyLabel: { fontFamily: font.body, fontSize: 12, color: colour.steel },
  moneyBig: { fontFamily: font.display, fontSize: 26, color: colour.ink },
  keep: { fontFamily: font.display, fontSize: 20, color: colour.green },
  row: { flexDirection: 'row', gap: 8 },
  rule: { height: 1, backgroundColor: colour.rule, marginVertical: 2 },
  step: { gap: 8 },
  note: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  label: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  code: {
    minHeight: 64,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colour.ink,
    backgroundColor: colour.white,
    textAlign: 'center',
    fontFamily: font.mono,
    fontSize: 32,
    letterSpacing: 12,
    color: colour.ink,
  },
  input: { minHeight: 52, borderRadius: 14, paddingHorizontal: 12, backgroundColor: colour.white, color: colour.ink, fontFamily: font.bodyMedium, fontSize: 16, borderWidth: 1.5, borderColor: colour.rule },
  warn: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 21, color: colour.brick },
  warnSmall: { fontFamily: font.bodySemi, fontSize: 13, color: colour.brick },
  okLine: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: colour.green },
  linkRow: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.steel, textDecorationLine: 'underline' },
  nhBox: { gap: 8, padding: 14, borderRadius: 18, backgroundColor: colour.softYellow },
  waiting: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 21, color: colour.ink },
  error: { fontFamily: font.bodySemi, fontSize: 13, lineHeight: 18, color: colour.brick },
  // A warning, something he must know before he sends: yellow, never brick (it is allowed).
  overLimit: { padding: 12, borderRadius: 14, backgroundColor: colour.softYellow, fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: colour.ink },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photo: { width: 64, height: 64, borderRadius: 12 },
  addPhoto: { width: 64, height: 64, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: colour.steel, alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { fontFamily: font.display, fontSize: 28, color: colour.ink },
  form: { padding: 12, borderRadius: radius.card, backgroundColor: colour.paper2 },
  formTitle: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  section: { fontFamily: font.display, fontSize: 18, color: colour.ink, marginTop: 6, paddingHorizontal: 6 },
  done: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card },
  doneHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  doneTitle: { fontFamily: font.displayBold, fontSize: 16, lineHeight: 21, color: colour.ink },
  doneSub: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  rateTitle: { fontFamily: font.displayBold, fontSize: 15, color: colour.ink },
  collectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, backgroundColor: colour.softYellow },
  collectLabel: { fontFamily: font.bodySemi, fontSize: 14, color: colour.onYellow },
  collectBig: { fontFamily: font.display, fontSize: 21, color: colour.ink },
});
