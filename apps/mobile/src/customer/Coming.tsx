import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pkClock, rupees, showMobile } from '@pechkas/shared';
import { workArt } from '@pechkas/shared/src/work';
import { MapBox, type Point } from '../components/Map';
import { DuoIcon } from '../components/DuoIcon';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Hero, Notice, SystemBars, useScrollEnd } from '../components/ui';
import { pictureOf, WorkArt } from '../components/WorkArt';
import { ask, supabase } from '../supabase';
import { colour, font, shadow } from '../theme';
import { Face } from './Face';
import { DoorCard } from './FirstJobs';
import { doorStep } from './doorstep';
import { JobCard, type Job } from './JobCard';
import { decode } from './Live';
import { NewPriceCard } from './AfterStart';

/**
 * Once she has chosen him, until he says the work is finished: the inDrive way (A151),
 * and since A179 (the owner, 4 December 2026: "we have all the things on the screen …
 * the screens does not change based on the action", then the mock video he approved)
 * ONE THING PER STEP. The map fills the screen: her home; while he is on his way and
 * his app is open, his disc and Google's road (job_live()); at her door, his disc at
 * her home.
 *
 * Over it, one short sheet that holds only what this step needs, and changes when the
 * step does:
 *   - a green strip (approved by Pechkas rules and his jobs done), ONE headline where
 *     he has got to, and the job's picture;
 *   - chosen and on his way: nothing more (a late or running-late card only when it
 *     applies), and the green "Tell your family who is coming" on the map;
 *   - at the door, one after the other: **I'm coming to the door** (customer_coming():
 *     he is told once) or "I am at the door already"; then only his photo to check
 *     (DoorCard, D37); then only her start code, large;
 *   - while he works: his new price when he asks for one, else one line saying what
 *     she pays him after the work;
 *   - always: three round buttons (him, Call, Chat), the **Job details** row, and
 *     Emergency in soft red.
 * Everything else (the job and its address, the start code before he arrives, his
 * JazzCash or Easypaisa number, telling the family, a report, finding another
 * technician and cancelling) is the Job details page (DetailsView, `view=details`).
 *
 * The movement, transform only: the sheet glides to the height its step needs, and
 * what the step shows rises into place (Swap). Nothing moves with "remove animations".
 * Every action is the same database call as before.
 */

type Live = { live: boolean; lat?: number; lng?: number; distance_m?: number; eta_seconds?: number | null; route_m?: number | null; polyline?: string | null };
type Info = { offer_id: string | null; jobs_done: number; rating: number | null; coming_at: string | null; arrived_at?: string | null; pay: { method: 'jazzcash' | 'easypaisa'; number: string; name: string } | null };

/** Jobs where she said she is at the door already, on this phone. */
const AT_DOOR = new Set<string>();

export function ComingView({ job, trade, tick, onChanged, problem }: { job: Job; trade: string; tick: number; onChanged: () => void; problem: string | null }) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const pro = job.pro!;
  const [live, setLive] = useState<Live | null>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [peek, setPeek] = useState(190);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);
  // Pulled all the way up, the sheet would run under the clock and the back button: a white bar covers it then.
  const [under, setUnder] = useState(false);

  const load = useCallback(() => {
    supabase?.rpc('coming_info', { p_job: job.id }).then(({ data, error }) => setInfo(error ? null : ((data as Info) ?? null)));
    if (job.stage !== 'on_way') return setLive(null);
    supabase?.rpc('job_live', { p_job: job.id }).then(({ data, error }) => setLive(error ? null : ((data as Live) ?? null)));
  }, [job.id, job.stage]);
  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 10000);
      return () => clearInterval(t);
    }, [load]),
  );
  useEffect(load, [load, tick]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const arrived = job.stage === 'arrived';
  const top = Math.max(insets.top + 76, height - peek);
  const asked = job.change ? job.change.id : null;
  // The sheet takes the height its step needs, and glides there: drawn at its new place, it starts
  // from where it stood (transform only). Nothing moves with "remove animations" on.
  const glide = useRef(new Animated.Value(0)).current;
  const stood = useRef<number | null>(null);
  // While it glides down to a shorter step, white under it: the map must not show below the sheet.
  const [sinking, setSinking] = useState(false);
  useLayoutEffect(() => {
    if (peek === 190) return;
    const from = stood.current;
    stood.current = top;
    if (from === null || Math.abs(from - top) < 6) return;
    glide.setValue(from - top);
    if (from < top) setSinking(true);
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => {
        if (still) {
          glide.setValue(0);
          return setSinking(false);
        }
        Animated.spring(glide, { toValue: 0, friction: 10, tension: 62, useNativeDriver: true }).start(() => setSinking(false));
      });
  }, [top, peek, glide]);

  const home: Point | null = typeof job.lat === 'number' && typeof job.lng === 'number' ? { latitude: job.lat, longitude: job.lng } : null;
  const him: Point | null = live?.live && live.lat !== undefined && live.lng !== undefined ? { latitude: live.lat, longitude: live.lng } : null;
  const center = him && home ? { latitude: (him.latitude + home.latitude) / 2, longitude: (him.longitude + home.longitude) / 2 } : home ?? { latitude: 33.6844, longitude: 73.0479 };
  const zoom = him && home ? Math.max(0.012, Math.abs(him.latitude - home.latitude) * 3, Math.abs(him.longitude - home.longitude) * 3) : 0.012;

  const min = live?.eta_seconds !== null && live?.eta_seconds !== undefined ? Math.max(1, Math.round(live.eta_seconds / 60)) : null;
  const km = live ? ((live.route_m ?? live.distance_m ?? 0) / 1000).toFixed(1) : null;
  const due = job.due_at && (job.when_from === null || job.when_from === undefined) ? pkClock(job.due_at) : null;
  const waited = arrived && info?.arrived_at ? Math.max(0, Math.floor((now - new Date(info.arrived_at).getTime()) / 1000)) : 0;
  const clock = `${Math.floor(waited / 60)}:${String(waited % 60).padStart(2, '0')}`;

  const working = job.stage === 'working';
  const title = working
    ? `${pro.first_name} is working on it`
    : arrived
    ? `${pro.first_name} has arrived`
    : min !== null
      ? `${pro.first_name} is arriving in ~${min} min`
      : due
        ? `${pro.first_name} is due by ${due}`
        : job.stage === 'on_way'
          ? `${pro.first_name} is on his way`
          : `${pro.first_name} is your technician`;
  const sub = working
    ? `${trade} technician · ${pro.years} ${pro.years === 1 ? 'year' : 'years'}`
    : arrived
    ? info?.arrived_at ? `Waiting at your door · ${clock}` : 'Waiting at your door'
    : min !== null
      ? `${km} km by road · from Google Maps`
      : job.stage === 'on_way'
        ? 'His minutes appear here while his app is open'
        : `${trade} technician · ${pro.years} ${pro.years === 1 ? 'year' : 'years'}`;
  // The code waits for her to confirm his photo at the door (D37), exactly as before.
  const code = job.start_code && !working && !job.code_locked && !(job.face_needed && arrived) ? job.start_code : null;
  const done = info?.jobs_done ?? 0;
  const coming = Boolean(info?.coming_at);
  // At the door, one thing at a time: come to the door, check it is him, then the code.
  const [there, setThere] = useState(AT_DOOR.has(job.id));
  const asking = job.not_home?.status === 'asking' || job.not_home?.status === 'coming';
  const step = doorStep({ arrived, locked: job.code_locked, coming: coming || there, asked: asking, faceNeeded: Boolean(job.face_needed), hasCode: Boolean(job.start_code) });
  const early = job.stage === 'chosen' || job.stage === 'on_way';

  const family = encodeURIComponent(
    `Pechkas is sending ${pro.first_name} for job ${job.ref} (${job.title}) at ${job.house}, ${job.street}, ${job.sector}.${pro.phone ? ` His number: ${showMobile(pro.phone)}.` : ''}`,
  );
  const toFamily = () => Linking.openURL(`https://wa.me/?text=${family}`);
  const toChat = () => router.push({ pathname: '/chat/[job]', params: { job: job.id } });

  async function comingNow() {
    setBusy(true);
    setMsg(null);
    const r = await ask<{ coming_at: string }>('customer_coming', { p_job: job.id });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    load();
  }

  const circle = 76;
  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <MapBox
        center={center}
        zoom={zoom}
        home={arrived ? null : home}
        other={arrived && home ? { point: home } : him ? { point: him } : null}
        path={!arrived && live?.polyline ? decode(live.polyline) : null}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        ref={scroll}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ paddingTop: top - 104 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const covered = top - e.nativeEvent.contentOffset.y < insets.top + 66;
          if (covered !== under) setUnder(covered);
        }}
      >
        <Animated.View style={{ transform: [{ translateY: glide }] }} pointerEvents="box-none">
        {/* On the map, just above the sheet: Safety, and telling the family who is coming. */}
        <View style={s.pills} pointerEvents="box-none">
          <Press onPress={() => router.push('/safety')} accessibilityRole="button" accessibilityLabel="Safety" sink={0.96} style={s.safety}>
            <DuoIcon name="shield" size={20} />
            <Text style={s.safetyText}>Safety</Text>
          </Press>
          {early ? (
            <Press onPress={toFamily} accessibilityRole="button" accessibilityLabel="Tell your family who is coming" sink={0.97} style={s.family}>
              <DuoIcon name="shield" size={20} ink={colour.white} />
              <Text style={s.familyText} numberOfLines={1}>
                Tell your family who is coming
              </Text>
              <Icon name="chevronRight" size={18} color={colour.white} strokeWidth={2.4} />
            </Press>
          ) : null}
        </View>

        <View style={[s.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View onLayout={(e) => setPeek(Math.round(e.nativeEvent.layout.height + insets.bottom + 20))}>
            {/* One line saying where things stand: yellow while a new price waits on her (A155). */}
            {job.change ? (
              <View style={[s.strip, s.stripYellow]}>
                <DuoIcon name="clock" size={18} />
                <Text style={[s.stripText, { color: colour.onYellow }]} numberOfLines={2}>
                  {pro.first_name} asks for a new price · nothing changes unless you say yes
                </Text>
              </View>
            ) : working && job.arrival_verified ? (
              <View style={s.strip}>
                <DuoIcon name="shield" size={18} />
                <Text style={s.stripText} numberOfLines={1}>
                  Arrival checked at your address · working now
                </Text>
              </View>
            ) : (
              <View style={s.strip}>
                <DuoIcon name="shield" size={18} />
                <Text style={s.stripText} numberOfLines={1}>
                  Approved by Pechkas rules · {done ? `${done} ${done === 1 ? 'job' : 'jobs'} done` : 'new on Pechkas'}
                </Text>
              </View>
            )}
            <View style={s.handle} />
            <View style={s.head}>
              <Swap k={job.stage ?? 'chosen'} style={{ flex: 1, minWidth: 0 }}>
                <Text style={[s.title, width < 360 && { fontSize: 19 }]} accessibilityLiveRegion="polite" numberOfLines={2}>
                  {title}
                </Text>
                <Text style={s.sub}>{sub}</Text>
              </Swap>
              <View style={[s.ring, { width: circle, height: circle, borderRadius: circle / 2 }]}>
                <WorkArt art={workArt(job.trade, job.title)} source={pictureOf(job.trade, job.title)} size={Math.round(circle * 0.62)} picture={circle - 6} />
              </View>
            </View>

            {/* A new price he asks for, large, before anything else (A155). */}
            {job.change ? <NewPriceCard job={job} onChanged={onChanged} /> : null}

            {/* Only what cannot wait: he is late, he cannot get in, a locked code. */}
            <Notice text={problem} />
            <View style={{ gap: 12 }}>
              <JobCard job={job} trade={trade} tick={tick} onChanged={onChanged} coming part="now" />
            </View>

            <Swap k={`${job.stage}:${step}`}>
            {/* At the door, one thing at a time. */}
            {step === 'come' ? (
              <View style={{ gap: 4, marginTop: 12 }}>
                <Press onPress={busy ? undefined : comingNow} accessibilityRole="button" accessibilityState={{ busy }} sink={0.97} style={s.big}>
                  <Text style={s.bigText}>I'm coming to the door</Text>
                </Press>
                <Press
                  onPress={() => {
                    AT_DOOR.add(job.id);
                    setThere(true);
                  }}
                  accessibilityRole="button"
                  sink={0.98}
                  style={s.link}
                >
                  <Text style={s.linkText}>I am at the door already</Text>
                </Press>
              </View>
            ) : null}
            {step === 'face' ? (
              <View style={{ marginTop: 12 }}>
                <DoorCard jobId={job.id} name={pro.first_name} photo={job.pro_photo ?? null} onChanged={onChanged} quiet />
              </View>
            ) : null}
            {step === 'code' && code ? (
              <View style={s.codeBox} accessibilityLabel={`Your start code ${code.split('').join(' ')}. Give it to ${pro.first_name} now.`}>
                <Text style={s.codeLabel}>Give {pro.first_name} your start code</Text>
                <Text style={s.code}>{code.split('').join(' ')}</Text>
                <Text style={s.codeText}>He types it to start the work. Never read it out on the phone.</Text>
              </View>
            ) : null}
            </Swap>
            <Notice text={msg} />

            <Swap k={working ? 'working' : 'before'}>
            {/* While he works: the one thing to know. */}
            {working && job.agreed_paisa && !job.change ? (
              <View style={s.payLine}>
                <DuoIcon name="wallet" size={22} />
                <Text style={s.payLineText}>
                  Pay {pro.first_name} after the work: {rupees(job.agreed_paisa)}
                </Text>
              </View>
            ) : null}
            </Swap>

            {/* Him, and every way to reach him. */}
            <View style={s.acts}>
              <Round
                label={pro.first_name}
                full={`${pro.first_name}'s profile`}
                onPress={info?.offer_id ? () => router.push({ pathname: '/technician/[offer]', params: { offer: info.offer_id!, chosen: '1' } }) : undefined}
                face={{ path: job.pro_photo ?? null, name: pro.first_name }}
                badge={info?.rating ? `★ ${info.rating}` : 'New'}
              />
              {pro.phone ? <Round label="Call" full={`Call ${pro.first_name}`} icon="phone" onPress={() => Linking.openURL(`tel:+${pro.phone!.replace(/^\+/, '')}`)} /> : null}
              <Round label="Chat" full={`Message ${pro.first_name}`} icon="chat" onPress={toChat} />
            </View>

            {/* Everything else about the job is one tap away, on its own page. */}
            <Press onPress={() => router.push({ pathname: '/job/[id]', params: { id: job.id, view: 'details' } })} accessibilityRole="button" sink={0.98} style={s.row}>
              <DuoIcon name="doc" size={22} />
              <View style={{ flex: 1 }}>
                <Text style={s.rowText}>Job details</Text>
                <Text style={s.rowSub} numberOfLines={1}>
                  {early || arrived ? 'Address, payment, report, cancel' : 'Address, payment, report a problem'}
                </Text>
              </View>
              <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
            </Press>
            <Press onPress={() => router.push({ pathname: '/emergency/[job]', params: { job: job.id } })} accessibilityRole="button" accessibilityLabel="Emergency" sink={0.97} style={s.emergency}>
              <DuoIcon name="phone" size={20} ink={colour.brick} accent={colour.brickTint} />
              <Text style={s.emergencyText}>Emergency</Text>
            </Press>
          </View>
        </View>
        {sinking ? <View style={s.under} pointerEvents="none" /> : null}
        </Animated.View>
      </ScrollView>
      {under ? <View style={[s.bar, { height: insets.top + 66 }]} pointerEvents="none" /> : null}
      <Press
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        sink={0.92}
        style={[s.back, { top: insets.top + 10 }]}
      >
        <Icon name="arrowLeft" size={22} color={colour.ink} strokeWidth={2.4} />
      </Press>
      <SystemBars bg={colour.white} top={false} />
    </View>
  );
}

/**
 * Everything about the job that is not the step she is on: what and where, the
 * start code, how to pay him, telling the family, a report, and cancelling.
 * Its own page (A142: a lot to read is a page), opened from the sheet's Job details row.
 */
export function DetailsView({ job, trade, tick, onChanged, problem }: { job: Job; trade: string; tick: number; onChanged: () => void; problem: string | null }) {
  const end = useScrollEnd();
  const pro = job.pro!;
  const [info, setInfo] = useState<Info | null>(null);
  useEffect(() => {
    supabase?.rpc('coming_info', { p_job: job.id }).then(({ data, error }) => setInfo(error ? null : ((data as Info) ?? null)));
  }, [job.id, tick]);
  const early = job.stage === 'chosen' || job.stage === 'on_way';
  const code = job.start_code && job.stage !== 'working' && !job.code_locked && !(job.face_needed && job.stage === 'arrived') ? job.start_code : null;
  const family = encodeURIComponent(
    `Pechkas is sending ${pro.first_name} for job ${job.ref} (${job.title}) at ${job.house}, ${job.street}, ${job.sector}.${pro.phone ? ` His number: ${showMobile(pro.phone)}.` : ''}`,
  );
  const extra = (
    <>
      {code ? (
        <View style={d.card}>
          <Text style={d.title}>Your start code</Text>
          <Text style={d.code} accessibilityLabel={`Start code ${code.split('').join(' ')}`}>
            {code.split('').join(' ')}
          </Text>
          <Text style={d.text}>Give it to {pro.first_name} at your door, once you have checked it is him. Never read it out on the phone.</Text>
        </View>
      ) : null}
      {job.agreed_paisa ? (
        <View style={d.card}>
          <Text style={d.title}>
            Pay {pro.first_name} after the work: {rupees(job.agreed_paisa)}
          </Text>
          <Text style={d.text}>The price you agreed. Pay him directly, once you have checked the work.</Text>
          {info?.pay ? (
            <View style={d.payRow}>
              <DuoIcon name="wallet" size={24} />
              <View style={{ flex: 1 }}>
                <Text selectable style={s.payNumber}>
                  {showMobile(info.pay.number)}
                </Text>
                <Text style={s.payName}>
                  {info.pay.method === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} · {info.pay.name}
                </Text>
                <Text style={s.payHint}>Press and hold the number to copy it.</Text>
              </View>
            </View>
          ) : (
            <Text style={d.text}>Ask {pro.first_name} how he takes payment: cash, JazzCash or Easypaisa.</Text>
          )}
        </View>
      ) : null}
      {early ? (
        <Press onPress={() => Linking.openURL(`https://wa.me/?text=${family}`)} accessibilityRole="button" sink={0.98} style={[d.card, d.line]}>
          <DuoIcon name="share" size={22} />
          <Text style={s.rowText}>Tell your family who is coming</Text>
          <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
        </Press>
      ) : null}
    </>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <Hero title="Job details" back={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={{ paddingHorizontal: 14, gap: 14 }}>
          <Notice text={problem} />
          <JobCard job={job} trade={trade} tick={tick} onChanged={onChanged} coming part="more" extra={extra} />
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} />
    </View>
  );
}

const d = StyleSheet.create({
  card: { gap: 6, padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  title: { fontFamily: font.display, fontSize: 16.5, color: colour.ink },
  text: { fontFamily: font.body, fontSize: 13.5, lineHeight: 19, color: colour.steel },
  code: { fontFamily: font.mono, fontSize: 34, letterSpacing: 6, color: colour.ink },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, padding: 12, borderRadius: 14, backgroundColor: colour.canvas },
});

/** What a step shows rises into place when the step changes (transform only; in place with "remove animations"). */
function Swap({ k, style, children }: { k: string; style?: object; children: ReactNode }) {
  const v = useRef(new Animated.Value(1)).current;
  const last = useRef(k);
  useLayoutEffect(() => {
    if (last.current === k) return;
    last.current = k;
    v.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => (still ? v.setValue(1) : Animated.spring(v, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }).start()));
  }, [k, v]);
  return (
    <Animated.View style={[style, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** One round button: a yellow disc with its icon, or his photo with his rating. */
function Round({ label, full, icon, face, badge, onPress }: { label: string; full: string; icon?: 'phone' | 'chat' | 'shield'; face?: { path: string | null; name: string }; badge?: string; onPress?: () => void }) {
  const inner = (
    <>
      <View style={[s.disc, face ? s.discFace : null]}>
        {face ? <Face path={face.path} name={face.name} size={52} /> : icon === 'shield' ? <DuoIcon name="shield" size={24} /> : <DuoIcon name={icon === 'phone' ? 'phone' : 'chat'} size={24} />}
        {badge ? (
          <View style={s.badge}>
            <Text style={s.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={s.actText} numberOfLines={1}>
        {label}
      </Text>
    </>
  );
  return onPress ? (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={full} sink={0.94} style={s.act}>
      {inner}
    </Press>
  ) : (
    <View style={s.act} accessible accessibilityLabel={full}>
      {inner}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: colour.white, boxShadow: '0px 1px 0px rgba(20, 23, 26, 0.08)' },
  back: { position: 'absolute', left: 14, width: 46, height: 46, borderRadius: 23, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 2px 8px rgba(20, 23, 26, 0.14)' },
  pills: { height: 104, paddingHorizontal: 14, paddingBottom: 10, justifyContent: 'flex-end', gap: 8 },
  safety: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 13, borderRadius: 20, backgroundColor: colour.white, boxShadow: '0px 2px 10px rgba(20, 23, 26, 0.16)' },
  safetyText: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.ink },
  family: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colour.green, boxShadow: '0px 2px 10px rgba(20, 23, 26, 0.16)' },
  familyText: { flex: 1, fontFamily: font.bodySemi, fontSize: 14, color: colour.white },
  under: { position: 'absolute', left: 0, right: 0, top: '100%', height: 700, backgroundColor: colour.white },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden', backgroundColor: colour.white, boxShadow: shadow.card, paddingHorizontal: 14 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: -14, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: colour.greenSoft },
  stripText: { flex: 1, fontFamily: font.bodySemi, fontSize: 13.5, color: colour.green },
  stripYellow: { backgroundColor: colour.softYellow },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colour.rule, marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8, paddingBottom: 6 },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.3, color: colour.ink },
  sub: { fontFamily: font.body, fontSize: 14, color: colour.steel, marginTop: 2 },
  ring: { backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0px 2px 8px rgba(20, 23, 26, 0.12)' },
  big: { minHeight: 54, borderRadius: 16, backgroundColor: colour.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  bigText: { fontFamily: font.display, fontSize: 17, color: colour.white },
  acts: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 16, paddingBottom: 6 },
  act: { alignItems: 'center', gap: 6, minWidth: 64 },
  disc: { width: 52, height: 52, borderRadius: 26, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  discFace: { backgroundColor: colour.tile },
  badge: { position: 'absolute', right: -10, top: -6, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 9, backgroundColor: colour.white, boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.2)' },
  badgeText: { fontFamily: font.bodySemi, fontSize: 10.5, color: colour.ink },
  actText: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink },
  payNumber: { fontFamily: font.display, fontSize: 17, letterSpacing: 0.5, color: colour.ink },
  payName: { fontFamily: font.body, fontSize: 12.5, color: colour.steel },
  payHint: { fontFamily: font.body, fontSize: 12, color: colour.steel, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, marginTop: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colour.canvas },
  rowSub: { fontFamily: font.body, fontSize: 12.5, color: colour.steel, marginTop: 1 },
  emergency: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 52, marginTop: 10, borderRadius: 14, backgroundColor: colour.softBrick },
  emergencyText: { fontFamily: font.display, fontSize: 15.5, color: colour.brick },
  link: { minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: font.bodySemi, fontSize: 14.5, color: colour.ink, textDecorationLine: 'underline' },
  codeBox: { gap: 4, marginTop: 12, padding: 18, borderRadius: 20, backgroundColor: colour.ink, alignItems: 'center' },
  codeLabel: { fontFamily: font.bodySemi, fontSize: 15, color: colour.paper },
  code: { fontFamily: font.mono, fontSize: 46, letterSpacing: 8, color: colour.yellow },
  codeText: { fontFamily: font.body, fontSize: 13.5, lineHeight: 19, color: colour.paper, textAlign: 'center' },
  payLine: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, marginTop: 12, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colour.softYellow },
  payLineText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: colour.ink },
  rowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: colour.ink },
});
