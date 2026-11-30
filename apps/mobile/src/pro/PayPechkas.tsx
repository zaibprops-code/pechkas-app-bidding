import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { rupees } from '@pechkas/shared';
import { Field, Notice } from '../components/ui';
import { Press } from '../components/Press';
import { DuoIcon } from '../components/DuoIcon';
import { useAccount } from '../account';
import { takePhoto, upload, type Media } from '../post/media';
import { ask } from '../supabase';
import { done, type Message } from '../message';
import { fill, type ProWords } from '../words';
import { ShortfallCard } from './PayPause';
import { useOnItsPage } from './OnItsPage';
import { BigButton } from './Form';
import { colour, font, radius } from '../theme';

/**
 * Pay Pechkas, on My account. He pays OUTSIDE the app — JazzCash, Easypaisa
 * or the bank, to the account the office typed in — and then tells Pechkas
 * here: the amount, how, the transaction number and a screenshot
 * (claim_payment()). A5: it counts at once, through the same ledger line the
 * office's Confirm wrote; each transaction number once. For 30 days the
 * office may mark it "Not received" or "Received less", and he sees what
 * changed here (ShortfallCard). Nothing calls a payment "verified". A
 * payment sent before A5 still waits for the office, as it did.
 */

export type Claim = {
  id: string;
  amount_paisa: number;
  method: 'jazzcash' | 'easypaisa' | 'bank';
  reference: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'counted' | 'not_received' | 'received_less';
  reason: string | null;
  created_at: string;
  decided_at: string | null;
  final?: boolean;
  final_at?: string | null;
  correct_until?: string | null;
  received_paisa?: number | null;
  missing_paisa?: number | null;
  corrected_at?: string | null;
  note?: string | null;
};

const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' });

const METHODS = [
  ['jazzcash', 'JazzCash'],
  ['easypaisa', 'Easypaisa'],
  ['bank', 'Bank transfer'],
] as const;
const methodName = (m: string) => METHODS.find(([k]) => k === m)?.[1] ?? m;

export function PayPechkas({ owed, payTo, claims, w, onSent, correctDays = 30, strikeDays = 90, paused = false, startOpen = false }: {
  owed: number;
  payTo: string | null;
  claims: Claim[];
  w: ProWords;
  onSent: () => void;
  correctDays?: number;
  strikeDays?: number;
  /** Paused by rule: the pause card says it all, so no shortfall card here as well. */
  paused?: boolean;
  /** Opened from "I have paid" on My account (A154): the form is open from the start. */
  startOpen?: boolean;
}) {
  const plain = useOnItsPage();
  const { session } = useAccount();
  const latest = claims[0] ?? null;
  const waiting = latest?.status === 'pending' ? latest : null;
  // The newest payment the office corrected, for 30 days after it did.
  const short = claims.find((c) => (c.status === 'not_received' || c.status === 'received_less') && c.corrected_at
    && Date.now() - new Date(c.corrected_at).getTime() < 30 * 86400000) ?? null;
  const [open, setOpen] = useState(startOpen);
  const [amount, setAmount] = useState(String(Math.max(0, Math.round(owed / 100))));
  const [method, setMethod] = useState<Claim['method'] | null>(null);
  const [ref, setRef] = useState('');
  const [shot, setShot] = useState<Media | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | Message | null>(null);
  const [busy, setBusy] = useState(false);

  if (owed <= 0 && !latest) return null;

  async function pick() {
    setMsg(null);
    try {
      const m = await takePhoto(false);
      if (m) {
        setShot(m);
        setErrors((e) => ({ ...e, screenshot: '' }));
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function send() {
    setMsg(null);
    const rupeesWhole = Number(amount.replace(/[^0-9]/g, ''));
    const early: Record<string, string> = {};
    if (!rupeesWhole) early.amount = 'Write the amount you sent.';
    if (!method) early.method = 'Choose how you paid.';
    if (ref.replace(/[^A-Za-z0-9]/g, '').length < 3) early.reference = 'Write the transaction number.';
    if (!shot) early.screenshot = 'Add a screenshot of the payment.';
    if (Object.keys(early).length) return setErrors(early);
    if (!session) return;
    setErrors({});
    setBusy(true);
    let path: string;
    try {
      path = await upload(shot!, session.user.id);
      setShot({ ...shot!, path });
    } catch {
      setBusy(false);
      return setMsg('The screenshot did not send. Check your signal and try again.');
    }
    const r = await ask('claim_payment', { p_amount_paisa: rupeesWhole * 100, p_method: method, p_reference: ref.trim(), p_screenshot: path });
    setBusy(false);
    if (!r.ok) {
      if (r.field && ['amount', 'method', 'reference', 'screenshot'].includes(r.field)) setErrors({ [r.field]: r.why });
      else setMsg(r.why);
      return;
    }
    setOpen(false);
    setShot(null);
    setRef('');
    setMsg(done(fill(w.payCountedNow, { amount: rupees(rupeesWhole * 100) })));
    onSent();
  }

  return (
    <View style={[s.card, plain && s.plainCard]}>
      <View style={[s.head, plain && s.hidden]}>
        <View style={s.soft}>
          <DuoIcon name="wallet" size={22} />
        </View>
        <Text style={s.headText} accessibilityRole="header">
          {w.howToPay}
        </Text>
      </View>

      {owed > 0 ? (
        <>
          <Text style={s.label}>{fill(w.paySendTo, { owed: rupees(owed) })}</Text>
          {/* Selectable, so a long press copies the number into JazzCash or the bank's app. */}
          <View style={s.payBox}>
            <Text selectable style={s.payTo}>
              {payTo ?? w.payAsk}
            </Text>
          </View>
          {payTo ? <Text style={s.note}>{w.payHold}</Text> : null}
        </>
      ) : null}

      {/* What happened to the last one he sent. */}
      {waiting ? (
        <View style={[s.status, { backgroundColor: colour.softYellow }]}>
          <Text style={s.statusText}>{fill(w.payWaiting, { amount: rupees(waiting.amount_paisa), method: methodName(waiting.method), ref: waiting.reference })}</Text>
        </View>
      ) : latest?.status === 'rejected' ? (
        <View style={[s.status, { backgroundColor: colour.softBrick }]}>
          <Text style={s.statusText}>{fill(w.payRejected, { amount: rupees(latest.amount_paisa), reason: latest.reason ?? '' })}</Text>
          {owed > 0 ? <Text style={s.note}>{w.payRejectedAgain}</Text> : null}
        </View>
      ) : latest?.status === 'counted' ? (
        <View style={[s.status, { backgroundColor: colour.greenSoft }]}>
          <Text style={s.statusText}>
            {fill(w.payCounted, { amount: rupees(latest.amount_paisa), method: methodName(latest.method), date: shortDay(latest.created_at) })}
          </Text>
          {latest.correct_until ? <Text style={s.note}>{fill(w.payCorrectable, { until: shortDay(latest.correct_until) })}</Text> : null}
        </View>
      ) : latest?.status === 'confirmed' ? (
        <View style={[s.status, { backgroundColor: colour.greenSoft }]}>
          <Text style={s.statusText}>
            {fill(w.payConfirmed, { amount: rupees(latest.amount_paisa), date: new Date(latest.decided_at ?? latest.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) })}
          </Text>
        </View>
      ) : null}

      {short && !paused ? <ShortfallCard c={{ ...short, received_paisa: short.received_paisa ?? 0, missing_paisa: short.missing_paisa ?? null, corrected_at: short.corrected_at ?? null, note: short.note ?? null }} strikeDays={strikeDays} w={w} /> : null}

      {!waiting && owed > 0 && !open ? (
        <>
          <BigButton label={w.iHavePaid} onPress={() => setOpen(true)} />
          <Text style={s.note}>{fill(w.payOutside, { days: correctDays })}</Text>
        </>
      ) : null}

      {!waiting && owed > 0 && open ? (
        <View style={{ gap: 12 }}>
          <Field
            label={w.payAmount}
            value={amount}
            onChangeText={(v) => {
              setAmount(v);
              setErrors((e) => ({ ...e, amount: '' }));
            }}
            keyboardType="number-pad"
            error={errors.amount}
          />
          <View style={{ gap: 8 }}>
            <Text style={s.label}>{w.payHow}</Text>
            <View style={s.chips}>
              {METHODS.map(([k, label]) => (
                <Press
                  key={k}
                  onPress={() => {
                    setMethod(k);
                    setErrors((e) => ({ ...e, method: '' }));
                  }}
                  sink={0.94}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: method === k }}
                  style={[s.chip, method === k && s.chipOn]}
                >
                  <Text style={[s.chipText, method === k && { color: colour.white }]}>{label}</Text>
                </Press>
              ))}
            </View>
            {errors.method ? <Text style={s.error}>{errors.method}</Text> : null}
          </View>
          <Field
            label={w.payRef}
            value={ref}
            onChangeText={(v) => {
              setRef(v);
              setErrors((e) => ({ ...e, reference: '' }));
            }}
            autoCapitalize="characters"
            hint={w.payRefHint}
            error={errors.reference}
            maxLength={80}
          />
          <View style={{ gap: 8 }}>
            <Text style={s.label}>{w.payShotNeeded}</Text>
            {shot ? <Image source={{ uri: shot.uri }} style={s.shot} resizeMode="contain" accessibilityLabel={w.payShotNeeded} /> : null}
            <BigButton grey label={shot ? w.payShotChange : w.payShot} onPress={pick} />
            {errors.screenshot ? <Text style={s.error}>{errors.screenshot}</Text> : null}
          </View>
          <BigButton green label={w.paySend} busy={busy} onPress={send} />
          <BigButton grey label={w.payCancel} onPress={() => setOpen(false)} />
          <Text style={s.note}>{fill(w.payOutside, { days: correctDays })}</Text>
        </View>
      ) : null}
      <Notice text={msg} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { gap: 10, padding: 16, borderRadius: 22, backgroundColor: colour.white, boxShadow: '0px 2px 10px rgba(20, 23, 26, 0.04)' },
  plainCard: { padding: 0, backgroundColor: 'transparent', boxShadow: 'none' },
  hidden: { display: 'none' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  soft: { width: 38, height: 38, borderRadius: 12, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  headText: { flex: 1, fontFamily: font.display, fontSize: 17, color: colour.ink },
  label: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  payBox: { padding: 14, borderRadius: 16, backgroundColor: colour.canvas },
  payTo: { fontFamily: font.bodySemi, fontSize: 17, lineHeight: 24, color: colour.ink },
  note: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  status: { gap: 4, padding: 12, borderRadius: 16 },
  statusText: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: colour.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1.5, borderColor: colour.rule, backgroundColor: colour.white },
  chipOn: { backgroundColor: colour.green, borderColor: colour.green },
  chipText: { fontFamily: font.bodySemi, fontSize: 14.5, color: colour.ink },
  // The whole screenshot, never cropped: the amount and the ID must be readable before sending.
  shot: { width: '100%', height: 260, borderRadius: 16, backgroundColor: colour.canvas },
  error: { fontFamily: font.bodySemi, fontSize: 13, color: colour.brick },
});
