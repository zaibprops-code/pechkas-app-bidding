import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees } from '@pechkas/shared';
import { Press } from '../components/Press';
import { Notice, SystemBars, useScrollEnd } from '../components/ui';
import { useToast } from '../components/Toast';
import { done } from '../message';
import { ask } from '../supabase';
import { colour, font, glow, shadow } from '../theme';
import { DuoIcon } from '../components/DuoIcon';
import { Face } from './Face';
import { CancelSheet, offerKey, useOffers, useStillness, type Extra } from './Waiting';
import type { Job, Offer } from './JobCard';
import { leftText, leftWords, usedOf } from './offertime';

export { leftText, usedOf };

/**
 * Choose a technician (A147, the owner's mock video of 29 November 2026,
 * done the inDrive way). The offer cards normally come up over her map, on
 * the waiting screen itself (`OffersOver` in Waiting.tsx); this page shows
 * the same cards for a notification or a link that opens
 * `/job/<id>?view=choose`.
 *
 * One card per offer, in the order they came: the price and his minutes
 * big, his initial, name, rating (or New) and jobs, his trade and years,
 * and No thanks / Choose Bilal side by side. On Choose, a darker yellow
 * grows from the right edge towards the left as the offer runs out; when it
 * reaches the left, the offer is over. An offer waits minutes, not seconds
 * as a ride app's does, so that growth alone is too slow to see (the owner,
 * 4 December 2026: "i also saw no animation in this thing"): the time left
 * is counted under the name, second by second, and a soft light runs along
 * the button. A tap on his name opens his profile.
 * Anything the database says about one offer that she must know — parts in
 * his price, a photo she checks at the door, a checked first job — sits
 * under his line, only when it is there.
 *
 * Choosing and declining are the same database calls as before.
 */

/** Choose and No thanks, the same calls wherever the cards are drawn. */
export function useOfferActions(job: Job, onChanged: () => void, drop: (id: string) => void) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  async function choose(o: Offer) {
    setBusy(o.id);
    setMsg(null);
    const r = await ask('choose_offer', { p_offer: o.id });
    setBusy(null);
    if (!r.ok) return setMsg(r.why);
    toast.show(done(`${o.pro_first_name} gets your address and number, and you get his.`, `${o.pro_first_name} is coming`));
    onChanged();
    router.replace({ pathname: '/job/[id]', params: { id: job.id } });
  }
  async function decline(o: Offer) {
    setBusy(o.id);
    setMsg(null);
    const r = await ask<{ again?: boolean }>('decline_offer', { p_offer: o.id });
    setBusy(null);
    if (!r.ok) return setMsg(r.why);
    drop(o.id);
    // A175: he may send another offer, until she has said no to him a few times on this job.
    toast.show(done(r.again === false ? `${o.pro_first_name} is told, and cannot offer on this job again.` : `${o.pro_first_name} is told. He may send you another offer.`, 'Offer declined'));
    onChanged();
  }
  return { busy, msg, choose, decline };
}

/**
 * Choose, with the offer's time on it. The darker yellow is the time used:
 * it glides from the right edge towards the left for the whole of the time
 * left, on the phone's own thread, not in steps. The time left is counted
 * under his name, and a soft light crosses the button every few seconds.
 * Only transform moves; with "remove animations" the light is gone and the
 * darker part is simply where it should be.
 */
function ChooseButton({ o, now, life, busy, onPress }: { o: Offer; now: number; life?: number | null; busy: string | null; onPress: () => void }) {
  const still = useStillness();
  const left = Math.max(0, new Date(o.expires_at).getTime() - now);
  // `now` is the database's time (the phone's clock, corrected): the glide starts from it.
  const at = useRef(now);
  at.current = now;
  const run = useRef(new Animated.Value(usedOf(o, now, life))).current;
  const light = useRef(new Animated.Value(0)).current;
  const [wide, setWide] = useState(0);
  useEffect(() => {
    const ends = new Date(o.expires_at).getTime();
    run.setValue(usedOf(o, at.current, life));
    if (still || ends <= at.current) return;
    const glide = Animated.timing(run, { toValue: 1, duration: ends - at.current, easing: Easing.linear, useNativeDriver: true });
    glide.start();
    return () => glide.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o.expires_at, o.created_at, life, still, run]);
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1500),
        Animated.timing(light, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(light, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, light]);
  const mine = busy === o.id;
  return (
    <Press
      onPress={busy ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={`Choose ${o.pro_first_name}, ${leftWords(left)} left on this offer`}
      accessibilityState={{ busy: mine }}
      sink={0.96}
      style={[s.btn, s.yes]}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
        <Animated.View style={[s.yesRun, { transform: [{ scaleX: still ? usedOf(o, now, life) : run }] }]} />
        {!still && wide ? <Animated.View style={[s.yesLight, { transform: [{ translateX: light.interpolate({ inputRange: [0, 1], outputRange: [-LIGHT, wide] }) }] }]} /> : null}
      </View>
      <Text style={s.yesText} numberOfLines={1}>
        {mine ? 'Choosing…' : `Choose ${o.pro_first_name}`}
      </Text>
      {mine ? null : <Text style={s.yesLeft}>{leftText(left)} left</Text>}
    </Press>
  );
}
const LIGHT = 54;

/** One offer: the price and minutes big, who he is, then No thanks and Choose. */
export function OfferCard({ o, far, trade, now, life, busy, onChoose, onDecline }: {
  o: Offer;
  far?: Extra;
  trade: string;
  /** The database's time: the phone's clock, corrected. */
  now: number;
  /** A176: the seconds an offer has once it is on her screen (null on an older database). */
  life?: number | null;
  busy: string | null;
  onChoose: () => void;
  onDecline: () => void;
}) {
  const narrow = useWindowDimensions().width < 360;
  const min = far?.eta_seconds !== null && far?.eta_seconds !== undefined ? Math.max(1, Math.round(far.eta_seconds / 60)) : null;
  const km = far ? far.route_m ?? far.distance_m : null;
  const away = min !== null ? `${min} min` : km !== null && km !== undefined ? (km < 1000 ? '< 1 km' : `${Math.round(km / 1000)} km`) : null;
  return (
    <View style={s.card}>
      <View style={s.priceRow}>
        <Text style={s.price}>{rupees(o.price_paisa)}</Text>
        {away ? <Text style={s.away}>{away}</Text> : null}
      </View>
      <Press onPress={() => router.push({ pathname: '/technician/[offer]', params: { offer: o.id, price: String(o.price_paisa), ends: o.expires_at, ahead: String(Math.round(Date.now() - now)) } })} accessibilityRole="button" accessibilityLabel={`See ${o.pro_first_name}'s profile`} sink={0.98} style={s.who}>
        <Face path={o.photo} name={o.pro_first_name} size={40} />
        <View style={{ flex: 1 }}>
          <View style={s.nameRow}>
            <Text style={s.name}>{o.pro_first_name}</Text>
            {o.rating !== null && o.rating !== undefined ? (
              <Text style={s.rating}>
                <Text style={{ color: colour.yellow }}>★</Text> {Number(o.rating).toFixed(1)}
              </Text>
            ) : (
              <View style={s.newTag}>
                <Text style={s.newText}>New</Text>
              </View>
            )}
            {o.jobs_done ? <Text style={s.jobs}>{o.jobs_done} {o.jobs_done === 1 ? 'job' : 'jobs'}</Text> : null}
          </View>
          <Text style={s.meta}>
            {trade} · {o.years} {o.years === 1 ? 'year' : 'years'} in the trade
          </Text>
        </View>
      </Press>
      {o.parts_paisa ? <Text style={s.extra}>Includes {rupees(o.parts_paisa)} of parts, with a shop receipt.</Text> : null}
      {o.photo ? <Text style={s.extra}>You check it is him, from his photo, at your door.</Text> : null}
      {o.checked_visit ? <Text style={s.extra}>His first job of this kind: another Pechkas technician comes too and checks the work, at no cost to you.</Text> : null}
      <View style={[s.buttons, narrow && { flexDirection: 'column' }]}>
        <Press onPress={busy ? undefined : onDecline} accessibilityRole="button" accessibilityLabel={`No thanks to ${o.pro_first_name}`} sink={0.96} style={[s.btn, s.no]}>
          <Text style={s.noText}>No thanks</Text>
        </Press>
        <ChooseButton o={o} now={now} life={life} busy={busy} onPress={onChoose} />
      </View>
    </View>
  );
}

export function ChooseView({ job, trade, tick, onChanged }: { job: Job; trade: string; tick: number; onChanged: () => void }) {
  const insets = useSafeAreaInsets();
  const end = useScrollEnd(24);
  const { arrived: offers, far, setOffers, life, lead } = useOffers(job, tick);
  const { busy, msg, choose, decline } = useOfferActions(job, onChanged, (id) => setOffers((list) => list.filter((x) => x.id !== id)));
  const [cancelling, setCancelling] = useState(false);
  // The database's time: the phone's clock, less how far it is ahead (A176).
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const now = clock - (lead ?? 0);
  const live = offers.filter((o) => new Date(o.expires_at).getTime() > now);

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 10, paddingHorizontal: 14, paddingBottom: end, gap: 12 }}>
        <Press onPress={() => setCancelling(true)} accessibilityRole="button" accessibilityLabel="Cancel job" sink={0.95} style={s.cancel}>
          <Text style={s.cancelText}>×  Cancel job</Text>
        </Press>
        <View style={{ gap: 2, marginBottom: 4 }}>
          <Text style={s.title} accessibilityRole="header">
            Choose a technician
          </Text>
          <View style={s.subRow}>
            <DuoIcon name="clock" size={16} />
            <Text style={s.sub}>Each offer waits a short time</Text>
          </View>
        </View>

        {live.length === 0 ? (
          <View style={s.card}>
            <Text style={s.empty}>No offer is waiting right now. Your job is still open, and you are told the moment one comes.</Text>
            <Press onPress={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/job/[id]', params: { id: job.id } }))} accessibilityRole="button" style={s.back}>
              <Text style={s.backText}>Back to the search</Text>
            </Press>
          </View>
        ) : null}

        {live.map((o) => (
          <OfferCard key={offerKey(o)} o={o} far={far[o.id]} trade={trade} now={now} life={life} busy={busy} onChoose={() => choose(o)} onDecline={() => decline(o)} />
        ))}
        <Notice text={msg} />
      </ScrollView>
      <SystemBars bg={colour.canvas} />
      {cancelling ? <CancelSheet job={job} onClose={() => setCancelling(false)} onDone={() => { onChanged(); router.replace({ pathname: '/job/[id]', params: { id: job.id } }); }} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  cancel: { alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colour.softBrick, justifyContent: 'center' },
  cancelText: { fontFamily: font.display, fontSize: 14, color: colour.brick },
  title: { fontFamily: font.display, fontSize: 24, letterSpacing: -0.4, color: colour.ink },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sub: { fontFamily: font.body, fontSize: 13.5, color: colour.steel },
  card: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  price: { fontFamily: font.display, fontSize: 24, letterSpacing: -0.4, color: colour.ink },
  away: { fontFamily: font.display, fontSize: 20, color: colour.steel },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontFamily: font.display, fontSize: 16, color: colour.ink },
  rating: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  jobs: { fontFamily: font.body, fontSize: 13, color: colour.steel },
  newTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: colour.greenSoft },
  newText: { fontFamily: font.bodySemi, fontSize: 12, color: colour.greenDark },
  meta: { fontFamily: font.body, fontSize: 13, color: colour.steel },
  extra: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.inkSoft },
  buttons: { flexDirection: 'row', gap: 10 },
  btn: { minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, overflow: 'hidden' },
  no: { flex: 0.85, backgroundColor: colour.canvas },
  noText: { fontFamily: font.display, fontSize: 15, color: colour.ink },
  yes: { flex: 1.25, backgroundColor: colour.yellow },
  // The time used on the offer: a darker yellow from the right edge, growing towards the left (A147, as inDrive).
  yesRun: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '100%', backgroundColor: glow.yellow[3], transformOrigin: 'right' },
  // The soft light that crosses Choose every few seconds: the offer is live, and its time is running.
  yesLight: { position: 'absolute', left: 0, top: 0, bottom: 0, width: LIGHT, backgroundColor: 'rgba(255, 255, 255, 0.42)' },
  yesText: { fontFamily: font.display, fontSize: 15, lineHeight: 19, color: colour.ink },
  yesLeft: { fontFamily: font.bodySemi, fontSize: 12, lineHeight: 15, color: colour.onYellow, fontVariant: ['tabular-nums'] },
  empty: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: colour.inkSoft },
  back: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  backText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.green, textDecorationLine: 'underline' },
});
