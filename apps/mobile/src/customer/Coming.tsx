import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pkClock, showMobile } from '@pechkas/shared';
import { workArt } from '@pechkas/shared/src/work';
import { MapBox, type Point } from '../components/Map';
import { DuoIcon } from '../components/DuoIcon';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Notice, SystemBars } from '../components/ui';
import { pictureOf, WorkArt } from '../components/WorkArt';
import { ask, supabase } from '../supabase';
import { colour, font, shadow } from '../theme';
import { Face } from './Face';
import { DoorCard } from './FirstJobs';
import { JobCard, type Job } from './JobCard';
import { decode } from './Live';
import { NewPriceCard } from './AfterStart';

/**
 * Once she has chosen him, until he starts the work — the inDrive way (A151, the
 * owner's two screen recordings of inDrive and the mock video he approved). The map
 * fills the screen: her home; while he is on his way and his app is open, his disc
 * and Google's road (job_live()); at her door, his disc at her home.
 *
 * Over it, one sheet. It opens tall the first time with everything on it, then
 * settles low so the map shows him coming; pulled up, it is all there again:
 *   - a green strip: approved by Pechkas rules and his jobs done;
 *   - ONE headline where he has got to ("Asad is due by 3:40pm", "Asad is arriving
 *     in ~4 min", "Asad has arrived · waiting at your door 2:14"), his trade and
 *     years or Google's minutes, the start code in a grey box like a number plate
 *     (what she checks at the door), and the job's picture;
 *   - at the door: **I'm coming to the door** (customer_coming(): he is told once),
 *     his photo to check when he has one (DoorCard, D37), and "Check it is him first";
 *   - round buttons: him (his profile), Call, Chat, Safety;
 *   - a note for him (the chat), how to pay him (his own JazzCash or Easypaisa number,
 *     from coming_info(), pressed and held to copy), Tell your family;
 *   - then the job card's own parts as before (JobCard coming): the job, a report,
 *     Emergency in soft red, a safety report, and Cancel at the very foot.
 * Every action is the same database call as before.
 */

type Live = { live: boolean; lat?: number; lng?: number; distance_m?: number; eta_seconds?: number | null; route_m?: number | null; polyline?: string | null };
type Info = { offer_id: string | null; jobs_done: number; rating: number | null; coming_at: string | null; arrived_at?: string | null; pay: { method: 'jazzcash' | 'easypaisa'; number: string; name: string } | null };

/** Jobs whose sheet has opened tall once on this phone: afterwards it opens where it settles. */
const OPENED = new Set<string>();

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
  const top = Math.max(120, height - peek);
  // The first time, the sheet opens tall with everything on it, then settles low (as inDrive's does).
  // At the door it opens tall again: what she does now is in it.
  // A new price to answer (A155) opens it tall too, and it stays up: she has to answer it.
  const asked = job.change ? job.change.id : null;
  useEffect(() => {
    const key = asked ? `${job.id}:change:${asked}` : `${job.id}:${arrived ? 'door' : job.stage === 'working' ? 'working' : 'on'}`;
    if (OPENED.has(key) || peek === 190) return;
    OPENED.add(key);
    const tall = Math.max(0, top - Math.round(height * (asked ? 0.12 : 0.3)));
    const t1 = setTimeout(() => scroll.current?.scrollTo({ y: tall, animated: true }), 250);
    const t2 = arrived || asked ? null : setTimeout(() => scroll.current?.scrollTo({ y: 0, animated: true }), 4200);
    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [job.id, job.stage, arrived, asked, peek, top, height]);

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
    ? `${trade} technician · ${pro.years} ${pro.years === 1 ? 'year' : 'years'}${job.agreed_paisa ? ` · Agreed Rs ${(job.agreed_paisa / 100).toLocaleString('en-PK')}` : ''}`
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
        {/* On the map, just above the sheet: Safety, and telling the family who is coming. */}
        <View style={s.pills} pointerEvents="box-none">
          <Press onPress={() => router.push('/safety')} accessibilityRole="button" accessibilityLabel="Safety" sink={0.96} style={s.safety}>
            <DuoIcon name="shield" size={20} />
            <Text style={s.safetyText}>Safety</Text>
          </Press>
          <Press onPress={toFamily} accessibilityRole="button" accessibilityLabel="Tell your family who is coming" sink={0.97} style={s.family}>
            <DuoIcon name="shield" size={20} ink={colour.white} />
            <Text style={s.familyText} numberOfLines={1}>
              Tell your family who is coming
            </Text>
            <Icon name="chevronRight" size={18} color={colour.white} strokeWidth={2.4} />
          </Press>
        </View>

        <View style={[s.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View onLayout={(e) => setPeek(Math.round(e.nativeEvent.layout.height + insets.bottom + 6))}>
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
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[s.title, width < 360 && { fontSize: 19 }]} accessibilityLiveRegion="polite" numberOfLines={2}>
                  {title}
                </Text>
                <Text style={s.sub}>{sub}</Text>
                {code ? (
                  <View style={s.plate} accessibilityLabel={`Your start code ${code.split('').join(' ')}. Give it only when he is at your door.`}>
                    <Text style={s.plateCode}>{code.split('').join(' ')}</Text>
                    <Text style={s.plateLabel}>Your start code</Text>
                  </View>
                ) : null}
              </View>
              <View style={[s.ring, { width: circle, height: circle, borderRadius: circle / 2 }]}>
                <WorkArt art={workArt(job.trade, job.title)} source={pictureOf(job.trade, job.title)} size={Math.round(circle * 0.62)} picture={circle - 6} />
              </View>
            </View>
          </View>

          {/* A new price he asks for, large, before anything else (A155). */}
          {job.change ? <NewPriceCard job={job} onChanged={onChanged} /> : null}

          {/* At the door: what to do now. */}
          {arrived ? (
            <View style={{ gap: 10, marginTop: 14 }}>
              {coming ? (
                <View style={[s.big, s.bigDone]} accessibilityLiveRegion="polite">
                  <Icon name="check" size={20} color={colour.white} strokeWidth={2.8} />
                  <Text style={s.bigText}>{pro.first_name} is told you are coming</Text>
                </View>
              ) : (
                <Press onPress={busy ? undefined : comingNow} accessibilityRole="button" accessibilityState={{ busy }} sink={0.97} style={s.big}>
                  <Text style={s.bigText}>I'm coming to the door</Text>
                </Press>
              )}
              {/* D37: is the man at her door the man in the photo? Every technician has a photo (A174), so
                  every customer meets this: it sits here, where she is looking, and the code waits for it. */}
              {job.face_needed ? <DoorCard jobId={job.id} name={pro.first_name} photo={job.pro_photo ?? null} onChanged={onChanged} /> : null}
              {code ? (
                <View style={s.box}>
                  <Text style={s.boxTitle}>Check it is him first</Text>
                  <Text style={s.boxText}>
                    Then give him your start code, {code}. It proves he is the person Pechkas sent. Never read it out on the phone.
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
          <Notice text={msg} />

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
            <Round label="Safety" full="Safety" icon="shield" onPress={() => router.push('/safety')} />
          </View>

          <Press onPress={toChat} accessibilityRole="button" sink={0.98} style={s.note}>
            <DuoIcon name="chat" size={22} />
            <Text style={s.noteText}>Any note for {pro.first_name}? (gate, landmark)</Text>
            <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
          </Press>

          {/* How to pay him: his own account, after the work. Pechkas holds no money. */}
          {job.agreed_paisa ? (
            <View style={s.box}>
              <Text style={s.boxTitle}>
                Pay {pro.first_name} after the work: Rs {(job.agreed_paisa / 100).toLocaleString('en-PK')}
              </Text>
              <Text style={s.boxText}>The price you agreed. Pay him directly, once you have checked the work.</Text>
              {info?.pay ? (
                <View style={s.payRow}>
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
                <Text style={[s.boxText, { marginTop: 6 }]}>Ask {pro.first_name} how he takes payment: cash, JazzCash or Easypaisa.</Text>
              )}
            </View>
          ) : null}

          <Press onPress={toFamily} accessibilityRole="button" sink={0.98} style={s.row}>
            <DuoIcon name="share" size={22} />
            <Text style={s.rowText}>Tell your family who is coming</Text>
            <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
          </Press>

          {/* Then everything else about the job, as before: the job, a report, Emergency, Cancel. */}
          <Notice text={problem} />
          <View style={{ gap: 14, marginTop: 8 }}>
            <JobCard job={job} trade={trade} tick={tick} onChanged={onChanged} coming />
          </View>
        </View>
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
  sheet: { minHeight: 600, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden', backgroundColor: colour.white, boxShadow: shadow.card, paddingHorizontal: 14 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: -14, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: colour.greenSoft },
  stripText: { flex: 1, fontFamily: font.bodySemi, fontSize: 13.5, color: colour.green },
  stripYellow: { backgroundColor: colour.softYellow },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colour.rule, marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8, paddingBottom: 6 },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.3, color: colour.ink },
  sub: { fontFamily: font.body, fontSize: 14, color: colour.steel, marginTop: 2 },
  plate: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: colour.tile },
  plateCode: { fontFamily: font.display, fontSize: 15, letterSpacing: 3, color: colour.ink },
  plateLabel: { fontFamily: font.bodySemi, fontSize: 11.5, color: colour.steel },
  ring: { backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0px 2px 8px rgba(20, 23, 26, 0.12)' },
  big: { minHeight: 54, borderRadius: 16, backgroundColor: colour.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  bigDone: { backgroundColor: colour.green },
  bigText: { fontFamily: font.display, fontSize: 17, color: colour.white },
  box: { marginTop: 10, padding: 14, borderRadius: 18, backgroundColor: colour.canvas },
  boxTitle: { fontFamily: font.display, fontSize: 16, color: colour.ink },
  boxText: { fontFamily: font.body, fontSize: 13.5, lineHeight: 19, color: colour.steel, marginTop: 3 },
  acts: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 16, paddingBottom: 6 },
  act: { alignItems: 'center', gap: 6, minWidth: 64 },
  disc: { width: 52, height: 52, borderRadius: 26, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  discFace: { backgroundColor: colour.tile },
  badge: { position: 'absolute', right: -10, top: -6, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 9, backgroundColor: colour.white, boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.2)' },
  badgeText: { fontFamily: font.bodySemi, fontSize: 10.5, color: colour.ink },
  actText: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink },
  note: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, marginTop: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colour.canvas },
  noteText: { flex: 1, fontFamily: font.bodySemi, fontSize: 14.5, color: colour.ink },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: colour.white },
  payNumber: { fontFamily: font.display, fontSize: 17, letterSpacing: 0.5, color: colour.ink },
  payName: { fontFamily: font.body, fontSize: 12.5, color: colour.steel },
  payHint: { fontFamily: font.body, fontSize: 12, color: colour.steel, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 2 },
  rowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: colour.ink },
});
