import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pkClock, rupees, technicianKeeps } from '@pechkas/shared';
import { TradeTile } from '../customer/bits';
import { HelpTop } from '../components/HelpParts';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Button, Loading, Notice, SystemBars } from '../components/ui';
import { RemoteMedia } from '../post/RemoteMedia';
import { ask, supabase } from '../supabase';
import { notSetUp, type Message } from '../message';
import { fill, proError, useProWords } from '../words';
import { colour, font, radius, shadow } from '../theme';
import { ago, awayText, ETAS, STEPS, whenText, type Feed, type FeedJob, type FirstJobsBrief, type Near } from './Work';

/**
 * A job from his list, on a page of its own (the owner's choice, 28
 * November 2026: a page, never a sheet — the same rule as A142). Everything
 * the approved mock's sheet had, in the same order: the job, her name and
 * how far; her words and files; her offer and what he keeps; "Or ask for
 * more"; and **Accept for PKR…**, now fixed at the foot where a thumb is.
 * Once sent: "✓ Offer sent to …" with Change and Withdraw. If she says No
 * thanks the job stays here and says so, and he may send another (A175).
 *
 * It asks pro_feed() again every 15 seconds while it is in front, so an
 * offer that runs out, or a job somebody else got, shows at once. Every rule
 * in the offer is still the database's: make_offer() checks it all again.
 */
export function RequestPage({ id }: { id: string }) {
  const { w } = useProWords();
  const insets = useSafeAreaInsets();
  const [feed, setFeed] = useState<Feed | null>(null);
  const [first, setFirst] = useState<FirstJobsBrief | null>(null);
  const [near, setNear] = useState<Near | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    // While this page is open he counts as viewing her job (A147): she sees "N technicians are viewing your job".
    supabase.rpc('pro_saw_job', { p_job: id }).then(() => {}, () => {});
    const [f, t] = await Promise.all([supabase.rpc('pro_feed'), supabase.rpc('my_trades')]);
    if (f.error) return setFailed(true);
    setFailed(false);
    setFeed(f.data as Feed);
    setFirst(t.error ? null : ((t.data as FirstJobsBrief) ?? null));
    supabase.rpc('pro_nearby').then(({ data, error }) => {
      if (!error && data) setNear((data as { jobs: Record<string, Near> }).jobs?.[id]);
      else
        supabase?.rpc('pro_distances').then((r) => {
          const m = (r.data as Record<string, number> | null)?.[id];
          setNear(m === undefined ? undefined : { distance_m: m, eta_seconds: null, route_m: null });
        });
    });
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const t = setInterval(load, 15000);
      return () => clearInterval(t);
    }, [load]),
  );

  if (!feed && !failed) return <Loading />;
  const j = feed?.jobs.find((x) => x.id === id) ?? null;
  if (!feed || !j) {
    return (
      <View style={[s.screen, { paddingBottom: insets.bottom }]}>
        <StatusBar style="light" />
        <HelpTop pro title={w.newJob}>
          <View style={{ height: 8 }} />
        </HelpTop>
        <View style={s.body}>
          <View style={s.card}>
            <Text style={s.cardTitle}>{failed ? 'No connection' : w.gone}</Text>
            <Text style={s.line}>{failed ? 'Check your signal and try again.' : 'Somebody else may have been chosen, or the customer called it off.'}</Text>
            <Button kind="outline" label={failed ? 'Try again' : 'Back to the jobs'} onPress={() => (failed ? void load() : router.back())} />
          </View>
        </View>
        <SystemBars bg={colour.canvas} top={false} />
      </View>
    );
  }
  const trial = first?.trades.some((t) => t.trade === j.trade && t.level === 'trial');
  return <Request j={j} feed={feed} away={awayText(near)} firstCap={trial ? (first?.price_cap_paisa ?? null) : undefined} onChanged={load} />;
}

function Request({ j, feed, away, firstCap, onChanged }: { j: FeedJob; feed: Feed; away: string | null; firstCap?: number | null; onChanged: () => void }) {
  const { w } = useProWords();
  const insets = useSafeAreaInsets();
  // At 320 wide "+PKR1,000" must still fit its chip.
  const narrow = useWindowDimensions().width < 360;
  // A150: posted at night, the job goes out at 7am; his offer is held till then, and is still his offer.
  const outAt = j.out_at ? pkClock(j.out_at).replace(':00', '') : null;
  const held = j.my_offer?.status === 'held' && new Date(j.my_offer.expires_at).getTime() > Date.now() ? j.my_offer : null;
  const live = j.my_offer?.live ? j.my_offer : held;
  const [editing, setEditing] = useState(!live);
  const [price, setPrice] = useState(live?.price_paisa ?? j.offered_paisa);
  const [eta, setEta] = useState<number | null>(live?.eta_minutes ?? (j.when_kind === 'now' ? 30 : null));
  // A104: on a first job, the parts in his price (with a shop receipt) are taken off before the limit.
  const onFirst = firstCap !== undefined;
  const [parts, setParts] = useState(live?.parts_paisa ? String(live.parts_paisa / 100) : '');
  const partsPaisa = Number(parts.replace(/[^0-9]/g, '')) * 100 || 0;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | Message | null>(null);
  const [busy, setBusy] = useState(false);
  const wasLive = useRef(Boolean(live));

  // An offer that just went live closes the editor; one that ran out opens it.
  useEffect(() => {
    if (Boolean(live) !== wasLive.current) {
      wasLive.current = Boolean(live);
      setEditing(!live);
    }
  }, [live]);

  const min = feed.min_offer_paisa;
  const max = Math.floor((j.offered_paisa * feed.max_counter_bps) / 10000 / 100) * 100;
  // Per job: 7% for a customer he has worked for before, 10% otherwise, or his launch rate (A99).
  const bps = j.commission_bps ?? feed.commission_bps;
  // A176: once the offer is on her screen it has about a minute, so under a minute is said in words.
  const leftMs = live ? Math.max(0, new Date(live.expires_at).getTime() - Date.now()) : 0;
  const leftLine = leftMs < 60000 ? w.underMinute : fill(w.minutesLeft, { n: Math.ceil(leftMs / 60000) });
  const keeps = editing
    ? technicianKeeps(price - Math.min(partsPaisa, price), bps) + Math.min(partsPaisa, price)
    : technicianKeeps((live?.price_paisa ?? price) - (live?.parts_paisa ?? 0), bps) + (live?.parts_paisa ?? 0);

  async function send(p: number) {
    setErrors({});
    setMsg(null);
    setBusy(true);
    const r = await ask('make_offer', {
      p_job: j.id,
      p_price_paisa: p,
      p_eta_minutes: j.when_kind === 'now' ? eta : null,
      p_note: live?.note ?? '',
      p_arrive_from: null,
      ...(onFirst ? { p_parts_paisa: partsPaisa || null } : {}),
    });
    setBusy(false);
    if (!r.ok) {
      // A price refusal is said for its real reason, in the database's own order. The owner's friend
      // tapped Accept at her price and read "must be between Rs 1,000 and Rs 2,200" for Rs 1,100 (money was written "Rs" then): the
      // limit for first jobs was not set, and the range was never the trouble (4 December 2026).
      if (r.field === 'price' && onFirst && !firstCap) {
        setMsg(notSetUp('Offering on first jobs', w.errFirstNotSet, 'the price limit for first jobs is not set (the Pechkas admin panel → Settings → First jobs → Highest price on a technician’s first jobs).'));
      } else if (r.field === 'price' && onFirst && firstCap && p - partsPaisa > firstCap) setErrors({ price: fill(w.errFirstLimit, { cap: rupees(firstCap) }) });
      else if (r.field === 'price' && (p < min || p > max)) setErrors({ price: fill(w.errPrice, { min: rupees(min), max: rupees(max) }) });
      else if (r.field === 'price') setErrors({ price: r.why || w.gone });
      else if (r.field === 'parts') setErrors({ parts: w.errPartsInPrice });
      else if (r.field === 'eta') setErrors({ eta: w.errEta });
      else setMsg(proError(w, r.field, w.gone));
      return;
    }
    setEditing(false);
    onChanged();
  }

  async function pass() {
    setBusy(true);
    const r = await ask('pass_asked', { p_job: j.id });
    setBusy(false);
    if (!r.ok) return setMsg(w.gone);
    router.back();
  }

  async function withdraw() {
    setBusy(true);
    await ask('withdraw_offer', { p_job: j.id });
    setBusy(false);
    setEditing(true);
    onChanged();
  }

  const more = STEPS.filter((d) => j.offered_paisa + d <= max);
  const when = [whenText(j, w), ago(j.created_at, w)].filter(Boolean).join(' · ');

  return (
    <View style={s.screen}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <HelpTop pro title={w.newJob}>
          <View style={s.head}>
            <TradeTile trade={j.trade} job={j.title} size={64} />
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={s.title} accessibilityRole="header">
                {j.title}
              </Text>
              <Text style={s.sub}>{[j.customer_first_name, away].filter(Boolean).join(' · ')}</Text>
              {when ? <Text style={s.sub}>{when}</Text> : null}
            </View>
          </View>
        </HelpTop>

        <View style={s.body}>
          {j.asked_you && j.asked_until ? (
            <View style={[s.card, s.askedCard]}>
              <Text style={s.asked}>
                {fill(w.askedYou, { name: j.customer_first_name, time: new Date(j.asked_until).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' }) })}
              </Text>
              {!live ? <Button kind="outline" label={w.passAsked} onPress={pass} busy={busy} /> : null}
            </View>
          ) : null}

          {j.description || j.media.length ? (
            <View style={s.card}>
              <Text style={s.label}>{fill(w.sheSays, { name: j.customer_first_name })}</Text>
              {j.description ? <Text style={s.desc}>“{j.description}”</Text> : null}
              <RemoteMedia items={j.media} voiceLabel={w.playVoice} videoLabel={w.watchVideo} />
            </View>
          ) : null}

          <View style={s.money}>
            <View>
              <Text style={s.moneyLabel}>{w.customerOffers}</Text>
              <Text style={s.moneyBig}>{rupees(j.offered_paisa)}</Text>
            </View>
            {/* The fee is on the work only: parts he says are in the price are kept whole. */}
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.moneyLabel}>{w.youKeep}</Text>
              <Text style={s.keep}>{rupees(keeps)}</Text>
            </View>
          </View>

          {!editing && live ? (
            <View style={s.card}>
              <View style={s.sent} accessibilityRole="text">
                <Icon name="check" size={18} color={colour.white} strokeWidth={2.8} />
                <Text style={s.sentText}>{held && outAt ? fill(w.heldSaved, { time: outAt }) : `Offer sent to ${j.customer_first_name}`}</Text>
              </View>
              <Text style={s.waiting}>
                {held && outAt
                  ? fill(w.heldLine, { price: rupees(held.price_paisa), name: j.customer_first_name, time: outAt, late: pkClock(held.expires_at).replace(':00', '') })
                  : `${rupees(live.price_paisa)} · ${w.waiting} · ${leftLine}`}
              </Text>
            </View>
          ) : (
            <>
              {j.my_offer && !j.my_offer.live && j.my_offer.status === 'pending' ? <Text style={s.expired}>{w.expired}</Text> : null}
              {/* A175: she said No thanks. The job is still here, so he may send another offer. */}
              {j.my_offer?.status === 'declined' ? (
                <View style={[s.card, s.declinedCard]}>
                  <Icon name="refresh" size={20} color={colour.ink} strokeWidth={2.2} />
                  <Text style={[s.fact, { flex: 1 }]}>{fill(w.declinedLine, { name: j.customer_first_name, price: rupees(j.my_offer.price_paisa) })}</Text>
                </View>
              ) : null}
              {outAt ? (
                <View style={[s.card, s.nightCard]}>
                  <Icon name="moon" size={20} color={colour.green} strokeWidth={2.2} />
                  <Text style={[s.fact, { flex: 1 }]}>{fill(w.nightNote, { time: outAt, name: j.customer_first_name })}</Text>
                </View>
              ) : null}
              {more.length ? (
                <View style={[s.card, narrow && { paddingHorizontal: 12 }]}>
                  <Text style={s.label}>Or ask for more:</Text>
                  <View style={s.steps}>
                    {more.map((d) => {
                      const on = price === j.offered_paisa + d;
                      return (
                        <Press key={d} onPress={() => setPrice(on ? j.offered_paisa : j.offered_paisa + d)} sink={0.94} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[s.chip, s.stepChip, on && s.chipOn]}>
                          <Text style={[s.chipText, narrow && { fontSize: 13.5 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                            +{rupees(d)}
                          </Text>
                        </Press>
                      );
                    })}
                  </View>
                  {errors.price ? <Text style={s.error}>{errors.price}</Text> : null}
                </View>
              ) : errors.price ? (
                <Text style={s.error}>{errors.price}</Text>
              ) : null}

              {onFirst && firstCap ? (
                <View style={s.card}>
                  <Text style={s.fact}>{fill(w.firstLimitLine, { cap: rupees(firstCap) })}</Text>
                  <Text style={s.label}>{w.partsInOffer}</Text>
                  <TextInput
                    value={parts}
                    onChangeText={(t) => setParts(t.replace(/[^0-9]/g, '').slice(0, 7))}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor="#8f9aa3"
                    accessibilityLabel={w.partsInOffer}
                    style={[s.input, errors.parts && { borderColor: colour.brick, borderWidth: 2 }]}
                  />
                  {partsPaisa > 0 ? (
                    <Text style={[s.fact, price - partsPaisa > firstCap && { color: colour.brick }]}>{fill(w.yourWork, { price: rupees(Math.max(0, price - partsPaisa)) })}</Text>
                  ) : null}
                  {errors.parts ? <Text style={s.error}>{errors.parts}</Text> : null}
                </View>
              ) : null}

              {/* Only a job from an older copy is "wanted now" and asks how soon. */}
              {j.when_kind === 'now' ? (
                <View style={s.card}>
                  <Text style={s.label}>{w.howSoon}</Text>
                  <View style={s.chips}>
                    {ETAS.map((m) => (
                      <Press key={m} onPress={() => setEta(m)} sink={0.94} accessibilityRole="radio" accessibilityState={{ selected: eta === m }} style={[s.chip, eta === m && s.chipOn]}>
                        <Text style={s.chipText}>
                          {m} {w.minutes}
                        </Text>
                      </Press>
                    ))}
                  </View>
                  {errors.eta ? <Text style={s.error}>{errors.eta}</Text> : null}
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      {/* The answer, where a thumb is. */}
      <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <Notice text={msg} />
        {!editing && live ? (
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Button kind="outline" label={w.change} onPress={() => setEditing(true)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button kind="outline" label={w.withdraw} onPress={withdraw} busy={busy} />
            </View>
          </View>
        ) : (
          <Button
            kind="yellow"
            label={outAt ? fill(w.offerForMorning, { time: outAt, price: rupees(price) }) : price === j.offered_paisa ? fill(w.acceptFor, { price: rupees(price) }) : fill(w.offerFor, { price: rupees(price) })}
            onPress={() => send(price)}
            busy={busy}
          />
        )}
      </View>
      <SystemBars bg={colour.white} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colour.canvas },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.3, color: colour.white },
  sub: { fontFamily: font.bodySemi, fontSize: 14, color: '#cfe3de' },
  body: { paddingHorizontal: 14, paddingTop: 16, gap: 10 },
  card: { gap: 10, padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  askedCard: { borderWidth: 2, borderColor: colour.yellow },
  asked: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: colour.green },
  cardTitle: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  line: { fontFamily: font.body, fontSize: 14.5, lineHeight: 21, color: colour.inkSoft },
  label: { fontFamily: font.display, fontSize: 14, color: colour.steel },
  desc: { fontFamily: font.bodySemi, fontSize: 16, lineHeight: 23, color: colour.ink },
  money: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  moneyLabel: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel },
  moneyBig: { fontFamily: font.display, fontSize: 28, color: colour.ink },
  keep: { fontFamily: font.display, fontSize: 22, color: colour.green },
  steps: { flexDirection: 'row', gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 48, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  stepChip: { flex: 1, minWidth: 0, paddingHorizontal: 4 },
  chipOn: { backgroundColor: colour.yellow },
  chipText: { fontFamily: font.display, fontSize: 15, color: colour.ink },
  fact: { fontFamily: font.bodyMedium, fontSize: 13.5, color: colour.inkSoft },
  nightCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  declinedCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colour.softYellow },
  input: { minHeight: 52, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: colour.rule, backgroundColor: colour.white, fontFamily: font.bodySemi, fontSize: 17, color: colour.ink },
  error: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.brick },
  expired: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.brick, paddingHorizontal: 6 },
  sent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 56, borderRadius: 18, backgroundColor: colour.green },
  sentText: { fontFamily: font.display, fontSize: 16, color: colour.white },
  waiting: { fontFamily: font.bodySemi, fontSize: 14, color: colour.green, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  foot: { gap: 8, paddingHorizontal: 16, paddingTop: 12, backgroundColor: colour.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0px -4px 16px rgba(20, 23, 26, 0.06)' },
});
