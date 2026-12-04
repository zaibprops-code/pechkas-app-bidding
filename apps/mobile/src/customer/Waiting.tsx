import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, LayoutAnimation, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { pkClock, rupees } from '@pechkas/shared';
import { MapBox, type Point } from '../components/Map';
import { waitingSpan } from '../components/mapfit';
import { leastLead } from './searchclock';
import { ScrewDot } from '../components/MapMarks';
import { DuoIcon } from '../components/DuoIcon';
import { TradeTile } from './bits';
import { Icon, type IconName } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Button, Notice, SystemBars, useScrollEnd } from '../components/ui';
import { useToast } from '../components/Toast';
import { done } from '../message';
import { useHours } from '../hours';
import { offerChime } from '../sound';
import { ask, supabase } from '../supabase';
import { colour, font, shadow } from '../theme';
import { OfferCard, useOfferActions } from './Choose';
import { Face } from './Face';
import type { Job, Offer } from './JobCard';
import type { JobSearch } from './Search';

/**
 * Waiting for a technician, and choosing one — done the inDrive way (A147,
 * the owner's mock video of 29 November 2026; before it, the approved mocks
 * of 25 November, sheet 2).
 *
 * The map fills the screen behind everything, her home in the middle of its
 * top part with soft waves of colour and the technicians near her as dots
 * (job_search().near: rounded points, never a name); "× Cancel job" on top;
 * "Searching within 9 km" at the foot of the top part. Under it, on its own
 * light band, one line that takes turns: "3 technicians are viewing your
 * job" (who has it open now, `viewing`) and, after the first half minute,
 * "9 technicians have seen your job" (everyone who ever opened it, `seen`),
 * with first letters. Then the white sheet:
 *   * ONE clock: 2:30 to all of Islamabad (`full_at`), its bar emptying; the
 *     heading turns every 4.5 seconds through lines that are all true —
 *     "Searching for a technician · Near you first", "Offering your price ·
 *     6 technicians nearby" (`near_count`, left out at nought), "Waiting for
 *     offers · You choose who comes", "Searching further · Widening the
 *     search". When the clock ends it goes; the bar stays full with a soft
 *     light running along it, and the heading says "Still searching ·
 *     Reaching all of Islamabad" in turn with the others.
 *   * her price with − and + (the database's steps), the usual price, the
 *     raises left, Raise my price, and the automatic choice.
 * With 45 seconds left, "Still looking for a technician?" asks once (Keep
 * searching / Cancel this job). At `nudge_at`, "No offer yet. You don't
 * have to wait here." asks once.
 *
 * When an offer comes, a chime plays, the band and the sheet slide down off
 * the screen, the map darkens, and the offer cards come up over it under
 * "Choose a technician": each rises from below into its place under the
 * ones before, in the order they came; when an offer's time runs out (or
 * she says No thanks) its card slides off to the left and the cards below
 * close up. When none is left, the sheet slides back up and the search goes
 * on — its clock never stopped.
 *
 * Every figure is the database's: reach, counts, letters, prices, raises,
 * an offer's time. Only transform moves; with "remove animations" on,
 * everything is simply in place.
 */

export type Search = JobSearch & {
  near?: { lat: number; lng: number }[];
  near_count?: number;
  near_letters?: string[];
  nudge_at?: string;
  usual_paisa?: number | null;
  raises_left?: number;
  can_raise?: boolean;
  viewing?: number;
  viewing_letters?: string[];
  /** A173: their photos, in the same order as the letters (a path in storage, or null). */
  faces?: (string | null)[];
  viewing_faces?: (string | null)[];
};

const STEPS = [20000, 50000, 100000];

export type Extra = { offer_id: string; eta_seconds: number | null; route_m: number | null; distance_m: number | null };

const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** True when the phone asks for no animations: then everything is simply in place. */
export function useStillness() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((r) => alive && setStill(r));
    return () => {
      alive = false;
    };
  }, []);
  return still;
}

/**
 * One offer as she met it. A technician has one offer on a job, changed in place, so when it comes
 * again (after No thanks, or once it had run out) it has the same id and a new time: to her that is
 * a new offer, with its own card and its own sound.
 */
export const offerKey = (o: Offer) => `${o.id}:${o.created_at ?? ''}`;

/**
 * A176: has this database got offers_seen()? Until the owner has run migration 081 it has not,
 * and the offers are read the older way, where each waits its full time.
 */
let noSeen = false;
type Seen = { ok?: boolean; seconds?: number; now?: string; offers?: Offer[] };

/**
 * The offers on her job, and how far each technician is: `arrived` in the order they came,
 * `offers` nearest first.
 *
 * A176: reading them here is her looking at them. offers_seen() marks every live offer she has
 * not seen yet and gives it its short time from that moment; an offer that came while the app was
 * closed has waited for her till now. `life` is that short time in seconds (null on an older
 * database), and `lead` is how far this phone's clock is ahead of the database's, so the time
 * left is counted by the database's clock.
 */
export function useOffers(job: Job, tick: number) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [far, setFar] = useState<Record<string, Extra>>({});
  const [ready, setReady] = useState(false);
  const [life, setLife] = useState<number | null>(null);
  const lead = useRef<number | null>(null);
  useEffect(() => {
    if (!job.live_offers) {
      setOffers([]);
      setReady(true);
      return;
    }
    let gone = false;
    (async () => {
      if (!supabase) return;
      let list: Offer[] | null = null;
      if (!noSeen) {
        const { data, error } = await supabase.rpc('offers_seen', { p_job: job.id });
        const r = data as Seen | null;
        if (!error && r?.ok && Array.isArray(r.offers)) {
          list = r.offers;
          if (typeof r.seconds === 'number' && r.seconds > 0) setLife(r.seconds);
          const ahead = r.now ? Date.now() - new Date(r.now).getTime() : NaN;
          // The answer took a moment to arrive, so every reading is a little too big: keep the least.
          if (Number.isFinite(ahead)) lead.current = lead.current === null ? ahead : Math.min(lead.current, ahead);
        } else if (error && (error.code === 'PGRST202' || error.code === '42883')) {
          noSeen = true;
        }
      }
      if (list === null) list = ((await supabase.rpc('job_offers', { p_job: job.id })).data as Offer[]) ?? [];
      if (gone) return;
      setOffers(list);
      setReady(true);
    })();
    supabase?.rpc('offer_extras', { p_job: job.id }).then(({ data, error }) => {
      if (gone) return;
      if (error || !Array.isArray(data)) return setFar({});
      setFar(Object.fromEntries((data as Extra[]).map((x) => [x.offer_id, x])));
    });
    return () => {
      gone = true;
    };
  }, [job.id, job.live_offers, tick]);
  const rank = (id: string) => far[id]?.eta_seconds ?? (far[id]?.distance_m ?? 1e9) / 10;
  const when = (o: Offer) => new Date(o.created_at ?? o.expires_at).getTime();
  return {
    offers: [...offers].sort((a, b) => rank(a.id) - rank(b.id)),
    arrived: [...offers].sort((a, b) => when(a) - when(b)),
    far,
    setOffers,
    ready,
    life,
    lead: lead.current,
  };
}

/** Words that change slide up out of their line and the new ones up into it (transform only). */
function Turn({ k, height, children }: { k: string; height: number; children: ReactNode }) {
  const still = useStillness();
  const last = useRef<{ k: string; node: ReactNode }>({ k, node: children });
  const [prev, setPrev] = useState<ReactNode | null>(null);
  const y = useRef(new Animated.Value(1)).current;
  // Runs after every render; it starts a turn only when the key has changed, so it never loops.
  useEffect(() => {
    const before = last.current;
    last.current = { k, node: children };
    if (before.k === k || still) return;
    setPrev(before.node);
    y.setValue(0);
    Animated.timing(y, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => setPrev(null));
  });
  return (
    <View style={{ height, overflow: 'hidden' }}>
      {prev ? (
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, -height] }) }] }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {prev}
        </Animated.View>
      ) : null}
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: [{ translateY: prev ? y.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) : 0 }] }}>
        {children}
      </Animated.View>
    </View>
  );
}

/** The whole waiting screen. */
export function WaitingView({ job, search, trade, tick, onChanged, notify, askNotify }: {
  job: Job;
  search: Search;
  trade: string;
  tick: number;
  onChanged: () => void;
  notify: string | null;
  askNotify: () => void;
}) {
  const insets = useSafeAreaInsets();
  const end = useScrollEnd(24);
  const { height } = useWindowDimensions();
  const toast = useToast();
  const still = useStillness();
  // The phone's clock, and how far it is ahead of the database's (searchclock.ts): every time on
  // this screen is the database's, so a phone whose clock is wrong still opens at 2:30 on her street.
  const [clock, setClock] = useState(Date.now());
  const lead = useRef<number | null>(null);
  lead.current = leastLead(lead.current, search);
  const { arrived, far, setOffers, ready, life, lead: offersLead } = useOffers(job, tick);
  // Two readings of the same thing (the search's answer, the offers' answer): the smaller is nearer the truth.
  const ahead = lead.current === null ? offersLead : offersLead === null ? lead.current : Math.min(lead.current, offersLead);
  const now = clock - (ahead ?? 0);
  const [step, setStep] = useState(0); // 0: no raise; 1–3: +200, +500, +1,000
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [stillAsk, setStillAsk] = useState<'none' | 'shown' | 'done'>('none');
  const [nobody, setNobody] = useState<'none' | 'shown' | 'done'>('none');

  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Posted at night, it goes out when jobs start in the morning (A149): until then the screen says
  // so and nothing searches. The hours are the office's (A168), read from the database.
  const hours = useHours();
  const outAt = search.goes_out_at ? new Date(search.goes_out_at).getTime() : 0;
  const night = outAt > now;
  const outText = search.goes_out_at ? pkClock(search.goes_out_at).replace(':00', '') : '';
  const start = new Date(search.announced_at).getTime();
  const fullAt = new Date(search.full_at).getTime();
  const nudgeAt = search.nudge_at ? new Date(search.nudge_at).getTime() : fullAt + 12 * 60000;
  const wide = search.full || now >= fullAt;
  const left = wide ? 0 : Math.max(0, Math.ceil((fullAt - now) / 1000));
  const bar = wide ? 1 : Math.max(0, Math.min(1, (fullAt - now) / Math.max(1, fullAt - start)));
  const liveOffers = arrived.filter((o) => new Date(o.expires_at).getTime() > now);
  const live = liveOffers.length > 0;

  // A chime for each offer that arrives while she is here — never for the ones already waiting when she opened it.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!ready) return;
    const ids = arrived.map(offerKey);
    if (known.current === null) {
      known.current = new Set(ids);
      return;
    }
    const fresh = ids.filter((id) => !known.current?.has(id));
    fresh.forEach((id) => known.current?.add(id));
    if (fresh.length) offerChime();
  }, [ready, arrived]);

  // The offers cover the search while there are any; the sheet waits for the last card to slide away.
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (live) return setOver(true);
    const t = setTimeout(() => setOver(false), 380);
    return () => clearTimeout(t);
  }, [live]);
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return slide.setValue(over ? 1 : 0);
    Animated.timing(slide, { toValue: over ? 1 : 0, duration: 440, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [over, still, slide]);

  // The two questions, each asked once, only while nobody has offered: "Still looking?" with 45 seconds
  // left (or on opening before `nudge_at`), "No offer yet" at `nudge_at`. Opened later than both, only the second.
  useEffect(() => {
    if (live || night) return;
    const past = now >= nudgeAt || Boolean(job.nudged);
    if (stillAsk === 'none') setStillAsk((wide || left <= 45) && !past ? 'shown' : past ? 'done' : 'none');
    else if (past && stillAsk === 'done' && nobody === 'none') setNobody('shown');
  }, [live, night, wide, left, now, nudgeAt, stillAsk, nobody, job.nudged]);

  // The sweep along the full bar once the clock has ended: transform only.
  const sweep = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!wide || still) return;
    const loop = Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [wide, still, sweep]);

  const price = search.price_paisa;
  const add = step ? STEPS[step - 1] : 0;
  const canRaise = search.can_raise !== false && (search.raises_left ?? 0) > 0;

  async function raise() {
    if (!add) return;
    setBusy(true);
    setMsg(null);
    const r = await ask('raise_price', { p_job: job.id, p_add: add });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    setStep(0);
    toast.show(done(`Technicians are told about your new price, ${rupees(price + add)}.`, 'Price raised'));
    onChanged();
  }
  async function auto(on: boolean) {
    setBusy(true);
    setMsg(null);
    const r = await ask('set_auto_choose', { p_job: job.id, p_on: on });
    setBusy(false);
    if (!r.ok) setMsg(r.why);
    onChanged();
  }

  const at: Point | null = typeof job.lat === 'number' && typeof job.lng === 'number' ? { latitude: job.lat, longitude: job.lng } : null;
  const km = Math.max(1, Math.round(search.reach_m / 1000));
  const mapH = Math.round(Math.min(520, Math.max(300, height * 0.44)));
  // Her own street first, as close as a ride app's first view, drawing back evenly until all of
  // Islamabad shows as the search reaches everyone (waitingSpan). At night it stays on her street.
  // The map itself fills the screen (under the sheet, and behind the offers), so it is taller in the
  // same proportion and its middle is moved south: her home stays in the middle of the top part.
  const zoomTop = waitingSpan(night ? 0 : wide ? 1 : (now - start) / Math.max(1, fullAt - start));
  const zoom = (zoomTop * height) / mapH;
  const home = at ?? { latitude: 33.6844, longitude: 73.0479 };
  const centre = { latitude: home.latitude - (zoom * (height / 2 - mapH / 2)) / height, longitude: home.longitude };
  const nearCount = search.near_count ?? 0;

  // The heading turns every 4.5 seconds; every line is true.
  const lines: [string, IconName, string][] = (
    wide
      ? [
          ['Still searching', 'search', 'Reaching all of Islamabad'],
          nearCount ? ['Offering your price', 'briefcase', `${nearCount} ${nearCount === 1 ? 'technician' : 'technicians'} available`] : null,
          ['Waiting for offers', 'check', 'Technicians can see your job'],
        ]
      : [
          ['Searching for a technician', 'pin', 'Near you first'],
          nearCount ? ['Offering your price', 'briefcase', `${nearCount} ${nearCount === 1 ? 'technician' : 'technicians'} nearby`] : null,
          ['Waiting for offers', 'check', 'You choose who comes'],
          ['Searching further', 'locate', 'Widening the search'],
        ]
  ).filter(Boolean) as [string, IconName, string][];
  const turn = Math.floor(Math.max(0, now - start) / 4500);
  const [title, icon, sub] = lines[turn % lines.length];

  // The line over the sheet: who is viewing her job now, and — after the first half minute, 5 seconds in
  // every 11 — how many have seen it so far.
  const viewing = search.viewing ?? 0;
  const seen = search.seen ?? 0;
  const secs = Math.floor(Math.max(0, now - start) / 1000);
  const showSeen = seen > 0 && seen > viewing && secs > 30 && secs % 11 < 5;
  const look = showSeen
    ? { key: `seen${seen}`, text: `${seen} ${seen === 1 ? 'technician has' : 'technicians have'} seen your job`, letters: search.letters ?? [], faces: search.faces ?? [], total: seen }
    : viewing
      ? { key: `now${viewing}`, text: `${viewing} ${viewing === 1 ? 'technician is' : 'technicians are'} viewing your job`, letters: search.viewing_letters ?? [], faces: search.viewing_faces ?? [], total: viewing }
      : { key: wide ? 'told' : 'sending', text: wide ? 'Technicians across Islamabad are told' : 'Sending your job to technicians near you', letters: [] as string[], faces: [] as (string | null)[], total: 0 };
  const shownLetters = look.letters.slice(0, 4);
  const more = look.total - shownLetters.length;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style={over ? 'light' : 'dark'} />
      {/* The map fills the screen behind everything. */}
      <MapBox center={centre} zoom={zoom} glide={1000} dots={(search.near ?? []).map((n) => ({ latitude: n.lat, longitude: n.lng }))} style={StyleSheet.absoluteFill} />
      <View style={[s.top, { height: mapH }]} pointerEvents="none">
        {night ? null : <Waves />}
        <View style={s.centre}>
          <ScrewDot />
        </View>
      </View>

      {/* The band and the sheet: they slide down off the screen while the offers are up. */}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) }] }]} pointerEvents={over ? 'none' : 'box-none'}>
        <ScrollView contentContainerStyle={{ paddingTop: mapH, flexGrow: 1 }} bounces={false} style={{ backgroundColor: 'transparent' }}>
          <View style={s.chipRow} pointerEvents="none">
            <View style={s.chip}>
              <Icon name={night ? 'moon' : 'search'} size={16} color={night ? colour.green : colour.ink} strokeWidth={2.2} />
              <Text style={s.chipText}>{night ? `Goes out at ${outText}` : search.full ? 'Searching all of Islamabad' : `Searching within ${km} km`}</Text>
            </View>
          </View>
          <View style={s.lookRow}>
            <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
              <Turn k={night ? 'night' : look.key} height={20}>
                <Text style={s.lookText} numberOfLines={1}>
                  {night ? 'First in line when technicians start' : look.text}
                </Text>
              </Turn>
            </View>
            {shownLetters.length && !night ? (
              <View style={s.letters} accessible={false}>
                {/* A173: who is looking, by his photo. Never a letter (A174). */}
                {shownLetters.map((_, i) => (
                  <View key={look.faces[i] ?? `none${i}`} style={i > 0 ? { marginLeft: -10 } : null}>
                    <Face path={look.faces[i] ?? null} name="" size={36} ring={colour.canvas} />
                  </View>
                ))}
                {more > 0 ? (
                  <View style={[s.more, { marginLeft: -10 }]}>
                    <Text style={s.moreText}>+{more}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          <View style={[s.sheet, { flexGrow: 1, paddingBottom: 16 + end }]}>
            <View style={s.handle} />
            {night ? (
              <>
                <View style={s.head}>
                  <View style={s.moonTile}>
                    <Icon name="moon" size={22} color={colour.green} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.title} numberOfLines={1} adjustsFontSizeToFit>{`Your job goes out at ${outText}`}</Text>
                    <Text style={s.sub} numberOfLines={1}>{`Technicians work ${hours.opensText} to ${hours.closesText}`}</Text>
                  </View>
                </View>
                <Text style={s.nightNote}>You don't have to wait here. We tell you the moment the first offer comes.</Text>
              </>
            ) : (
            <>
            <View style={s.head}>
              <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
                <Turn k={title} height={50}>
                  <Text style={s.title} numberOfLines={1}>
                    {title}
                  </Text>
                  <View style={s.subRow}>
                    <Icon name={icon} size={14} color={colour.steel} strokeWidth={2.2} />
                    <Text style={s.sub} numberOfLines={1}>
                      {sub}
                    </Text>
                  </View>
                </Turn>
              </View>
              {wide ? null : (
                <Text style={s.clock} accessibilityLabel={`${Math.floor(left / 60)} minutes ${left % 60} seconds until every technician in Islamabad is reached`}>
                  {clockOf(left)}
                </Text>
              )}
            </View>
            <View style={s.track} accessible={false}>
              <View style={[s.fill, { transform: [{ scaleX: bar }] }]} />
              {wide && !still ? <Animated.View style={[s.sweep, { transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-90, 420] }) }] }]} /> : null}
            </View>
            </>
            )}

            {search.can_raise !== false ? (
              <>
                <View style={s.stepper}>
                  <Press
                    onPress={step ? () => setStep(step - 1) : undefined}
                    accessibilityRole="button"
                    accessibilityLabel="Lower the raise"
                    accessibilityState={{ disabled: !step }}
                    sink={0.9}
                    style={[s.minus, !step && s.off]}
                  >
                    <Text style={[s.stepSign, !step && { color: '#c9cdd0' }]}>−</Text>
                  </Press>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={s.price} accessibilityLiveRegion="polite">{rupees(price + add)}</Text>
                    {/* A line only when it means something: the price she is raising from, or that every raise is used. */}
                    {add ? <Text style={s.was}>was {rupees(price)}</Text> : !canRaise && (search.raises_left ?? 0) === 0 ? <Text style={s.was}>You have used all your raises</Text> : null}
                  </View>
                  <Press
                    onPress={canRaise && step < STEPS.length ? () => setStep(step + 1) : undefined}
                    accessibilityRole="button"
                    accessibilityLabel={step < STEPS.length ? `Raise by ${rupees(STEPS[step])}` : 'Highest raise'}
                    accessibilityState={{ disabled: !canRaise || step >= STEPS.length }}
                    sink={0.9}
                    style={[s.plus, (!canRaise || step >= STEPS.length) && s.plusOff]}
                  >
                    <Text style={s.stepSign}>+</Text>
                  </Press>
                </View>
                {/* The button appears once she has tapped + (DESIGN.md section 1): nothing to press before there is a raise. */}
                {add ? (
                  <Press onPress={busy ? undefined : raise} accessibilityRole="button" accessibilityState={{ busy }} sink={0.97} style={[s.raise, s.raiseOn]}>
                    <Text style={[s.raiseText, { color: colour.white }]}>{`Raise to ${rupees(price + add)}`}</Text>
                  </Press>
                ) : null}
              </>
            ) : null}

            <Press
              onPress={busy ? undefined : () => auto(!search.auto_choose)}
              accessibilityRole="switch"
              accessibilityState={{ checked: search.auto_choose, busy }}
              accessibilityLabel={`Automatically choose the first technician who accepts ${rupees(price)}`}
              sink={0.98}
              style={s.auto}
            >
              <View style={s.autoTile}>
                <Icon name="bolt" size={20} color={colour.ink} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.autoTitle}>Choose automatically</Text>
                <Text style={s.autoText}>The first technician who accepts {rupees(price).replace(' ', '\u00a0')}</Text>
              </View>
              {/* Colours snap; only the knob moves, by transform. */}
              <View style={[s.switch, search.auto_choose && s.switchOn]}>
                <View style={[s.knob, { transform: [{ translateX: search.auto_choose ? 20 : 0 }] }]} />
              </View>
            </Press>
            {job.preferred ? <Text style={s.note}>Sent to {job.preferred.first_name} first, until his time runs out; then to everyone.</Text> : null}
            <Notice text={msg} inline />
          </View>
        </ScrollView>
      </Animated.View>

      {/* The offers, over the darkened map. The dark layer snaps, as a sheet's does. */}
      {over ? (
        <>
          <View style={[StyleSheet.absoluteFill, s.dim]} pointerEvents="none" />
          <OffersOver job={job} trade={trade} offers={liveOffers} far={far} now={now} life={life} top={insets.top + 64} end={end} onChanged={onChanged} drop={(id) => setOffers((list) => list.filter((x) => x.id !== id))} />
        </>
      ) : null}

      <Press onPress={() => setCancelling(true)} accessibilityRole="button" accessibilityLabel="Cancel job" sink={0.95} style={[s.cancelPill, { top: insets.top + 10 }]}>
        <Text style={s.cancelPillText}>×  Cancel job</Text>
      </Press>
      <SystemBars bg={over ? 'transparent' : colour.white} top={false} />

      {stillAsk === 'shown' && !live && !cancelling ? (
        <Sheet bare onClose={() => setStillAsk('done')}>
          <Ask
            icon="search"
            title="Still looking for a technician?"
            text="Your job is still open. Keep searching and we reach technicians across Islamabad."
            main="Keep searching"
            onMain={() => setStillAsk('done')}
            second="Cancel this job"
            secondKind="soft"
            onSecond={() => {
              setStillAsk('done');
              setCancelling(true);
            }}
          />
        </Sheet>
      ) : null}
      {nobody === 'shown' && !live && !cancelling ? (
        <Sheet bare onClose={() => setNobody('done')}>
          <Ask
            icon="bell"
            title="No offer yet. You don’t have to wait here."
            text={`Your job stays open until ${hours.closesText}. Close the app if you like — we tell you the moment a technician offers.`}
            main="OK, tell me when one offers"
            mainInk
            onMain={() => {
              setNobody('done');
              if (notify === 'ask') askNotify();
            }}
            second={canRaise ? 'Raise my price' : null}
            onSecond={() => {
              setNobody('done');
              setStep(1);
            }}
            onCancel={() => {
              setNobody('done');
              setCancelling(true);
            }}
          />
        </Sheet>
      ) : null}
      {cancelling ? <CancelSheet job={job} onClose={() => setCancelling(false)} onDone={onChanged} /> : null}
    </View>
  );
}

/** The offer cards over the map: each rises from below into its place; one whose time is up slides off to the left. */
function OffersOver({ job, trade, offers, far, now, life, top, end, onChanged, drop }: {
  job: Job;
  trade: string;
  offers: Offer[];
  far: Record<string, Extra>;
  now: number;
  life: number | null;
  top: number;
  end: number;
  onChanged: () => void;
  drop: (id: string) => void;
}) {
  const { busy, msg, choose, decline } = useOfferActions(job, onChanged, drop);
  const [items, setItems] = useState<{ o: Offer; leaving: boolean }[]>(() => offers.map((o) => ({ o, leaving: false })));
  // Its time or price can change while it is on screen (he changed it, or she has just been shown it).
  const ids = offers.map((o) => `${offerKey(o)}:${o.expires_at}:${o.price_paisa}`).join(',');
  useEffect(() => {
    setItems((list) => {
      const next = list.map((it) => {
        const fresh = offers.find((o) => offerKey(o) === offerKey(it.o));
        return fresh ? { o: fresh, leaving: false } : { ...it, leaving: true };
      });
      for (const o of offers) if (!next.some((it) => offerKey(it.o) === offerKey(o))) next.push({ o, leaving: false });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
  const gone = (key: string) => {
    LayoutAnimation.configureNext({ duration: 260, update: { type: LayoutAnimation.Types.easeInEaseOut } });
    setItems((list) => list.filter((it) => offerKey(it.o) !== key));
  };
  return (
    <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 12, paddingBottom: end, gap: 12 }}>
      <View style={{ gap: 2, marginBottom: 4, paddingHorizontal: 4 }}>
        <Text style={s.overTitle} accessibilityRole="header">
          Choose a technician
        </Text>
        <View style={s.subRow}>
          <Icon name="clock" size={14} color={colour.white} strokeWidth={2.2} />
          <Text style={s.overSub}>Each offer waits a short time</Text>
        </View>
      </View>
      {items.map(({ o, leaving }) => (
        <Arrive key={offerKey(o)} leaving={leaving} onGone={() => gone(offerKey(o))}>
          <OfferCard o={o} far={far[o.id]} trade={trade} now={now} life={life} busy={busy} onChoose={() => choose(o)} onDecline={() => decline(o)} />
        </Arrive>
      ))}
      <Notice text={msg} inline />
    </ScrollView>
  );
}

/** One card's way in (up from below the screen) and out (off to the left). Transform only. */
function Arrive({ leaving, onGone, children }: { leaving: boolean; onGone: () => void; children: ReactNode }) {
  const { height, width } = useWindowDimensions();
  const still = useStillness();
  const y = useRef(new Animated.Value(height)).current;
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(y, { toValue: 0, duration: 460, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [y]);
  useEffect(() => {
    if (still) y.setValue(0);
  }, [still, y]);
  useEffect(() => {
    if (!leaving) return;
    if (still) return onGone();
    Animated.timing(x, { toValue: -width, duration: 340, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => onGone());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);
  return <Animated.View style={{ transform: [{ translateX: x }, { translateY: y }] }}>{children}</Animated.View>;
}

/** Soft waves of colour from her home: carry no words, move by transform only, stand still with "remove animations". */
function Waves() {
  const waves = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const still = useStillness();
  useEffect(() => {
    if (still) return;
    const loops = waves.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 1400),
          Animated.timing(v, { toValue: 1, duration: 4200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [waves, still]);
  const W = 640;
  return (
    <View style={s.centre} pointerEvents="none">
      <Svg width={260} height={260} style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colour.yellow} stopOpacity={0.28} />
            <Stop offset="1" stopColor={colour.yellow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={130} cy={130} r={130} fill="url(#glow)" />
      </Svg>
      {still
        ? null
        : waves.map((v, i) => (
            <Animated.View key={i} style={{ position: 'absolute', width: W, height: W, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.06, 1] }) }] }}>
              <Svg width={W} height={W}>
                <Defs>
                  <RadialGradient id={`w${i}`} cx="50%" cy="50%" r="50%">
                    <Stop offset="0.38" stopColor={colour.yellow} stopOpacity={0} />
                    <Stop offset="0.6" stopColor={colour.yellow} stopOpacity={0.18} />
                    <Stop offset="0.72" stopColor={colour.yellow} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Circle cx={W / 2} cy={W / 2} r={W / 2} fill={`url(#w${i})`} />
              </Svg>
            </Animated.View>
          ))}
    </View>
  );
}

/** "Still looking?" and "No offer yet": one question, one main answer, the rest under it. */
function Ask({ icon, title, text, main, mainInk = false, onMain, second, secondKind = 'outline', onSecond, onCancel }: {
  icon: 'search' | 'bell';
  title: string;
  text: string;
  main: string;
  mainInk?: boolean;
  onMain: () => void;
  second: string | null;
  secondKind?: 'outline' | 'soft';
  onSecond: () => void;
  onCancel?: () => void;
}) {
  return (
    <View style={{ gap: 12, paddingBottom: 6 }}>
      <View style={s.askHead}>
        <View style={s.askTile}>
          <DuoIcon name={icon} size={26} />
        </View>
        <Text style={s.askTitle}>{title}</Text>
      </View>
      <Text style={s.askText}>{text}</Text>
      <Button kind={mainInk ? 'ink' : 'yellow'} label={main} onPress={onMain} />
      {second ? <Button kind={secondKind} label={second} onPress={onSecond} /> : null}
      {onCancel ? (
        <Press onPress={onCancel} accessibilityRole="button" style={s.cancelLink}>
          <Text style={s.cancelLinkText}>Cancel this job</Text>
        </Press>
      ) : null}
    </View>
  );
}


const WHY: { label: string; code: string; words?: string }[] = [
  { label: 'I fixed it myself', code: 'fixed_myself' },
  { label: 'I found someone else', code: 'someone_else' },
  { label: 'It is taking too long', code: 'other', words: 'It took too long' },
  { label: 'The price is too high', code: 'other', words: 'Price too high' },
  { label: 'Something else', code: 'other' },
];

/** Cancelling a job nobody has been chosen for: why, in one tap. Nothing is charged. */
export function CancelSheet({ job, onClose, onDone }: { job: Job; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  // A short phone (320 x 640) must still show both buttons without scrolling.
  const short = useWindowDimensions().height < 720;
  const [why, setWhy] = useState<number | null>(null);
  // "Something else" opens a box for her own words (the database keeps up to 200 letters).
  const [own, setOwn] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function cancel() {
    setBusy(true);
    setMsg(null);
    const w = why === null ? null : WHY[why];
    const words = w && !w.words && w.code === 'other' ? own.trim() || null : w?.words ?? null;
    const r = await ask('cancel_job', { p_job: job.id, p_reason: words, p_code: w?.code ?? null });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    toast.show(done('Nothing was charged.', 'Your job is cancelled'));
    onClose();
    onDone();
  }
  return (
    <Sheet bare onClose={onClose}>
      <View style={{ gap: short ? 12 : 16, paddingBottom: 6 }}>
        <View style={s.cxHead}>
          <TradeTile trade={job.trade} job={job.title} size={short ? 48 : 56} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.cxTitle}>Cancel this job?</Text>
            <Text style={s.cxJob} numberOfLines={2}>{short ? job.title : `${job.title} · ${job.ref}`}</Text>
          </View>
        </View>
        <View style={{ gap: short ? 6 : 8 }}>
          <Text style={s.cxLabel}>Tell us why</Text>
          <View style={s.cxList} accessibilityRole="radiogroup">
            {WHY.map((w, i) => (
              <Press key={w.label} onPress={() => setWhy(why === i ? null : i)} accessibilityRole="radio" accessibilityState={{ selected: why === i }} accessibilityLabel={w.label} sink={0.98} style={[s.cxRow, short && { minHeight: 46 }, i > 0 && s.cxRule, why === i && s.cxRowOn]}>
                <Text style={s.cxRowText}>{w.label}</Text>
                <View style={[s.cxRadio, why === i && s.cxRadioOn]}>{why === i ? <View style={s.cxDot} /> : null}</View>
              </Press>
            ))}
            {why !== null && WHY[why].code === 'other' && !WHY[why].words ? (
              <View style={s.cxOwnWrap}>
                <TextInput
                  value={own}
                  onChangeText={setOwn}
                  placeholder="What happened? (optional)"
                  placeholderTextColor={colour.steel}
                  maxLength={200}
                  multiline
                  accessibilityLabel="What happened? (optional)"
                  style={[s.cxOwn, short && { minHeight: 46, paddingVertical: 8 }]}
                />
              </View>
            ) : null}
          </View>
        </View>
        <View style={{ gap: short ? 8 : 10 }}>
          <Button kind="danger" label="Confirm" onPress={cancel} busy={busy} />
          <Button kind="soft" label="Keep looking" onPress={onClose} />
        </View>
        <Notice text={msg} inline />
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  cxHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cxTitle: { fontFamily: font.display, fontSize: 21, lineHeight: 26, color: colour.ink },
  cxJob: { fontFamily: font.body, fontSize: 14, lineHeight: 19, color: colour.steel },
  cxLabel: { fontFamily: font.bodySemi, fontSize: 14, color: colour.steel },
  cxList: { borderRadius: 18, borderWidth: 1, borderColor: colour.rule, overflow: 'hidden', backgroundColor: colour.white },
  cxRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 16 },
  cxRule: { borderTopWidth: 1, borderTopColor: colour.rule },
  cxRowOn: { backgroundColor: colour.softYellow },
  cxRowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: colour.ink },
  cxRadio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colour.rule, alignItems: 'center', justifyContent: 'center' },
  cxRadioOn: { borderColor: colour.ink },
  cxDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colour.ink },
  cxOwnWrap: { paddingHorizontal: 12, paddingBottom: 12, backgroundColor: colour.softYellow },
  cxOwn: { minHeight: 64, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: colour.rule, backgroundColor: colour.white, fontFamily: font.body, fontSize: 15, lineHeight: 20, color: colour.ink, textAlignVertical: 'top' },
  top: { position: 'absolute', left: 0, right: 0, top: 0 },
  centre: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  // The chip sits on the map, at the foot of its top part (it scrolls with the sheet).
  chipRow: { height: 50, marginTop: -50, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: colour.white, boxShadow: '0px 2px 8px rgba(20, 23, 26, 0.14)' },
  chipText: { fontFamily: font.display, fontSize: 13, color: colour.ink },
  cancelPill: { position: 'absolute', left: 14, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colour.white, justifyContent: 'center', boxShadow: '0px 2px 8px rgba(20, 23, 26, 0.14)' },
  cancelPillText: { fontFamily: font.display, fontSize: 14, color: colour.ink },
  // The line over the sheet sits on its own light band, which runs on under the sheet's round corners.
  lookRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, backgroundColor: colour.canvas },
  lookText: { flex: 1, fontFamily: font.bodySemi, fontSize: 14, lineHeight: 19, color: colour.ink },
  letters: { flexDirection: 'row', alignItems: 'center' },
  more: { minWidth: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: colour.canvas, backgroundColor: colour.white, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: font.display, fontSize: 12, color: colour.ink },
  sheet: { marginTop: -28, gap: 14, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colour.white, boxShadow: shadow.card, minHeight: 360 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colour.rule },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: font.display, fontSize: 21, color: colour.ink },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sub: { fontFamily: font.body, fontSize: 13, color: colour.steel },
  clock: { fontFamily: font.display, fontSize: 22, color: colour.ink, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, backgroundColor: colour.rule, overflow: 'hidden' },
  fill: { width: '100%', height: '100%', backgroundColor: colour.ink, transformOrigin: 'left' },
  sweep: { position: 'absolute', top: 0, bottom: 0, width: 90, backgroundColor: 'rgba(255, 255, 255, 0.5)' },
  dim: { backgroundColor: 'rgba(20, 23, 26, 0.62)' },
  overTitle: { fontFamily: font.display, fontSize: 24, letterSpacing: -0.4, color: colour.white },
  overSub: { fontFamily: font.body, fontSize: 13.5, color: colour.white },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 22, backgroundColor: colour.canvas },
  minus: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: colour.rule, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  off: { borderColor: colour.rule },
  plus: { width: 52, height: 52, borderRadius: 26, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  plusOff: { backgroundColor: colour.tile },
  stepSign: { fontFamily: font.display, fontSize: 24, color: colour.ink },
  price: { fontFamily: font.display, fontSize: 28, letterSpacing: -0.4, color: colour.ink },
  was: { fontFamily: font.body, fontSize: 12.5, color: colour.steel },
  usualRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  usual: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: colour.canvas },
  usualText: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink },
  raisesLeft: { fontFamily: font.body, fontSize: 13, color: colour.steel },
  raise: { minHeight: 54, borderRadius: 18, backgroundColor: colour.tile, alignItems: 'center', justifyContent: 'center' },
  raiseOn: { backgroundColor: colour.ink },
  raiseText: { fontFamily: font.display, fontSize: 16, color: colour.steel },
  auto: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, padding: 10, borderRadius: 18, backgroundColor: colour.canvas },
  autoTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  autoTitle: { fontFamily: font.displayBold, fontSize: 14.5, color: colour.ink },
  autoText: { fontFamily: font.body, fontSize: 12.5, lineHeight: 17, color: colour.steel },
  switch: { width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: '#c9cdd0' },
  switchOn: { backgroundColor: colour.green },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: colour.white },
  note: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.steel },
  moonTile: { width: 48, height: 48, borderRadius: 16, backgroundColor: colour.greenSoft, alignItems: 'center', justifyContent: 'center' },
  nightNote: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.ink, backgroundColor: colour.canvas, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
  banner: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, backgroundColor: colour.white, boxShadow: '0px 6px 20px rgba(20, 23, 26, 0.18)' },
  bannerDisc: { width: 44, height: 44, borderRadius: 22, backgroundColor: colour.ink, alignItems: 'center', justifyContent: 'center' },
  bannerDiscText: { fontFamily: font.display, fontSize: 17, color: colour.yellow },
  bannerTitle: { fontFamily: font.display, fontSize: 15, lineHeight: 20, color: colour.ink },
  bannerSub: { fontFamily: font.body, fontSize: 13, color: colour.steel },
  see: { minHeight: 44, minWidth: 64, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  seeText: { fontFamily: font.display, fontSize: 15, color: colour.ink },
  askHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  askTile: { width: 52, height: 52, borderRadius: 16, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  askTitle: { flex: 1, fontFamily: font.display, fontSize: 21, lineHeight: 26, color: colour.ink },
  askText: { flex: 1, fontFamily: font.body, fontSize: 15, lineHeight: 21, color: colour.steel },
  cancelLink: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  cancelLinkText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.brick },
  whys: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  why: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colour.canvas, justifyContent: 'center' },
  whyOn: { backgroundColor: colour.ink },
  whyText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
});
