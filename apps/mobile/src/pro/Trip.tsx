import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pkClock, rupees } from '@pechkas/shared';
import { workArt } from '@pechkas/shared/src/work';
import { MapBox, ISLAMABAD, fixNow } from '../components/Map';
import { MenuButton } from '../components/Menu';
import { DuoIcon, type DuoName } from '../components/DuoIcon';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Notice, SystemBars } from '../components/ui';
import { useToast } from '../components/Toast';
import { JobReports } from '../components/Reports';
import { pictureOf, WorkArt } from '../components/WorkArt';
import { RemoteMedia } from '../post/RemoteMedia';
import { ask } from '../supabase';
import { toOffice } from '../office';
import { done } from '../message';
import { fill, proError, type ProWords } from '../words';
import { colour, font, shadow } from '../theme';
import { BigButton } from './Form';
import { Box, Link } from './JobPages';
import type { ActiveJob } from './OnTheJob';

/**
 * A job he has been chosen for, the inDrive way (A154, the owner's approved
 * mocks of 30 November 2026, from inDrive's driver on a trip). The map fills
 * the screen with her pin; over it ONE sheet:
 *   - one line saying where the job stands (green, yellow while he waits for
 *     her, brick when she says it is not finished);
 *   - the job and its picture; her first name, address and the money;
 *   - round buttons: Call, Chat, Map (until he is there), Report;
 *   - ONE big yellow button for the next step: I am on my way → I have arrived
 *     → Enter the start code → Work finished; what waits on her is said in its place;
 *   - the rarer ways as quiet links under it: I'm running late (a quick choice
 *     from below), I can't come (a page);
 *   - then what she sent, his reports, Emergency in soft red, and Jobs near you.
 * Every form is a page of its own (src/pro/JobPages.tsx). Every tap is the same
 * database call as before; the database decides every step.
 */

const LATE_STEPS = [15, 30, 45, 60, 90, 120];

export function TripView({
  jobs,
  w,
  tradeName,
  nearCount,
  onList,
  onChanged,
}: {
  jobs: ActiveJob[];
  w: ProWords;
  tradeName: (slug: string) => string;
  /** Jobs near him while he is online; null offline. */
  nearCount: number | null;
  onList: () => void;
  onChanged: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const toast = useToast();
  const [pick, setPick] = useState(jobs[0].id);
  const j = jobs.find((x) => x.id === pick) ?? jobs[0];
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [late, setLate] = useState(false);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [reply, setReply] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const name = j.customer_first_name;
  const trade = tradeName(j.trade);
  const near = j.stage === 'chosen' || j.stage === 'on_way';
  const mapH = Math.round(height * (near ? 0.46 : j.stage === 'arrived' ? 0.4 : 0.3));
  const pin = j.lat !== null && j.lng !== null ? { latitude: j.lat, longitude: j.lng } : null;
  const mapUrl = pin
    ? `https://www.google.com/maps/search/?api=1&query=${pin.latitude},${pin.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${j.house} ${j.street} ${j.sector} Islamabad`)}`;

  async function run(fn: string, args: Record<string, unknown>, after?: () => void) {
    setBusy(true);
    setMsg(null);
    const r = await ask(fn, args);
    setBusy(false);
    if (!r.ok) {
      setMsg(proError(w, r.field, r.why));
      onChanged();
      return;
    }
    after?.();
    onChanged();
  }

  async function sendLate() {
    if (minutes === null) return;
    const eta = new Date(Date.now() + minutes * 60000).toISOString();
    setBusy(true);
    const r = await ask('pro_running_late', { p_job: j.id, p_eta: eta });
    setBusy(false);
    setLate(false);
    setMinutes(null);
    if (!r.ok) setMsg(r.why);
    else toast.show(done(fill(w.lateSent, { name, time: pkClock(eta) })));
    onChanged();
  }

  // Where the job stands, in one line.
  const notFinished = j.stage === 'working' && j.last_check && j.dispute_outcome !== 'return';
  const strip: { tone: 'green' | 'yellow' | 'brick'; icon: DuoName; text: string } = j.change
    ? { tone: 'yellow', icon: 'clock', text: fill(w.tripWaiting, { name, price: rupees(j.change.price_paisa), was: rupees(j.change.from_paisa) }) }
    : near && j.eta_at
      ? { tone: 'yellow', icon: 'clock', text: fill(w.tripLateNow, { time: pkClock(j.eta_at) }) }
      : j.stage === 'chosen'
        ? { tone: 'green', icon: 'shield', text: [fill(w.tripChosen, { name }), j.due_at ? fill(w.tripDue, { time: pkClock(j.due_at) }) : null].filter(Boolean).join(' · ') }
        : j.stage === 'on_way'
          ? { tone: 'green', icon: 'pin', text: fill(w.tripOnWay, { name }) }
          : j.stage === 'arrived'
            ? { tone: 'green', icon: 'home', text: fill(w.tripArrived, { name }) }
            : notFinished
              ? { tone: 'brick', icon: 'flag', text: fill(w.tripNotFinished, { name, reason: j.last_check!.reason }) }
              : j.stage === 'checking'
                ? { tone: 'yellow', icon: 'clock', text: fill(w.tripChecking, { name }) }
                : j.stage === 'disputed'
                  ? { tone: 'brick', icon: 'flag', text: w.tripDisputed }
                  : { tone: 'green', icon: 'clock', text: w.tripWorking };

  const canWithdraw = j.withdraw_kind_now !== undefined && j.withdraw_kind_now !== null;
  const latest = j.eta_latest ? new Date(j.eta_latest).getTime() : now + 3 * 3600000;
  const steps = LATE_STEPS.filter((m) => now + m * 60000 <= latest);
  const circle = 64;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <MapBox
        center={pin ?? ISLAMABAD}
        zoom={0.012}
        other={pin ? { point: pin, letter: name.charAt(0).toUpperCase() } : null}
        style={[StyleSheet.absoluteFill, { bottom: undefined, height: mapH + 40 }]}
      />
      <ScrollView style={StyleSheet.absoluteFill} contentContainerStyle={{ paddingTop: mapH, flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View style={[s.sheet, { paddingBottom: insets.bottom + 20, minHeight: height - mapH }]}>
          <View style={s.handle} />
          <View style={[s.strip, strip.tone === 'yellow' ? s.stripYellow : strip.tone === 'brick' ? s.stripBrick : null]}>
            <DuoIcon name={strip.icon} size={18} />
            <Text style={[s.stripText, strip.tone === 'yellow' ? { color: colour.onYellow } : strip.tone === 'brick' ? { color: colour.brick } : null]} numberOfLines={2}>
              {strip.text}
            </Text>
          </View>

          <View style={s.head}>
            <View style={[s.ring, { width: circle, height: circle, borderRadius: circle / 2 }]}>
              <WorkArt art={workArt(j.trade, j.title)} source={pictureOf(j.trade, j.title)} size={Math.round(circle * 0.62)} picture={circle - 6} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[s.title, width < 360 && { fontSize: 19 }]} accessibilityRole="header" numberOfLines={2}>
                {j.title}
              </Text>
              <Text style={s.sub} numberOfLines={1}>
                {trade} · {j.ref}
                {j.work_hours ? ` · ${j.work_hours} h` : ''}
              </Text>
            </View>
          </View>

          <View style={s.who}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>{name.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.whoName}>{name}</Text>
              <Text style={s.whoAddr}>
                {j.house}, {j.street}, {j.sector.replace('-', '‑')}
              </Text>
              {j.landmark ? <Text style={s.whoMore}>{w.landmark}: {j.landmark}</Text> : null}
              {j.gate_note ? <Text style={s.whoMore}>{w.gate}: {j.gate_note}</Text> : null}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.moneyLabel}>{w.agreed}</Text>
              <Text style={s.money}>{rupees(j.agreed_paisa)}</Text>
              {!j.paid_by_pechkas ? <Text style={s.keep}>{w.youKeep} {rupees(j.keeps_paisa)}</Text> : null}
            </View>
          </View>

          <View style={s.rounds}>
            {j.customer_phone ? <Round icon="phone" label={w.actCall} full={w.callCustomer} onPress={() => Linking.openURL(`tel:+${j.customer_phone!.replace(/^\+/, '')}`)} /> : null}
            <Round icon="chat" label={w.actMessage} full={w.message} onPress={() => router.push({ pathname: '/chat/[job]', params: { job: j.id } })} />
            {near ? <Round icon="pin" label={w.actMap} full={w.openMap} onPress={() => Linking.openURL(mapUrl)} /> : null}
            <Round icon="flag" label={w.actReport} full={w.reportProblem} onPress={() => router.push({ pathname: '/pro/report/[id]', params: { id: j.id } })} />
          </View>

          {j.late && near ? <Box tone="brick" text={w.lateBanner} /> : null}
          {j.paid_by_pechkas ? <Box tone="yellow" text={`${w.guaranteeRepair}. ${w.guaranteeRepairNote}`} /> : null}
          {j.first_job || j.check ? (
            <Text style={s.note}>
              {[j.first_job ? w.firstJobTag : null, j.check ? (j.check.status === 'asked' ? w.checkerWaiting : fill(w.checkerComing, { name: j.check.checker ?? '' })) : null].filter(Boolean).join(' · ')}
            </Text>
          ) : null}

          {/* The next step: one big button, or what waits on her. */}
          <View style={s.act}>
            {j.stage === 'chosen' ? <BigButton label={w.onWay} busy={busy} onPress={() => run('tech_step', { p_job: j.id, p_from: 'chosen' })} /> : null}
            {j.stage === 'on_way' ? (
              <>
                <BigButton
                  label={w.arrived}
                  busy={busy}
                  onPress={async () => {
                    setBusy(true);
                    // One fresh reading, sent with the tap; the database judges it. A failed check never stops him.
                    const loc = await fixNow();
                    await run('tech_step', { p_job: j.id, p_from: 'on_way', p_loc: loc });
                  }}
                />
                <Text style={[s.note, { textAlign: 'center' }]}>{w.tripArrivedNote}</Text>
              </>
            ) : null}
            {j.stage === 'arrived' ? (
              j.code_locked ? (
                <>
                  <Box tone="brick" text={w.codeLocked} />
                  <BigButton label={w.callOffice} onPress={() => toOffice(j.id)} />
                </>
              ) : (
                <>
                  {j.face_needed ? <Box tone="yellow" text={w.faceWait} /> : null}
                  <BigButton label={w.tripEnterCode} onPress={() => router.push({ pathname: '/pro/door/[id]', params: { id: j.id } })} />
                </>
              )
            ) : null}

            {j.stage === 'working' && j.change ? (
              <>
                {j.change.over_first_limit ? <Box tone="yellow" text={w.overFirstLimitWaiting} /> : null}
                {j.change.office_decides ? (
                  <Text style={s.note}>{fill(w.officeDecides, { fee: rupees(j.visit_fee_paisa) })}</Text>
                ) : j.change.pro_says_no_at ? (
                  <Text style={s.note}>{w.saidNoDone}</Text>
                ) : (
                  <>
                    <Text style={s.note}>{w.saidNoNote}</Text>
                    {/* He cannot stop the job himself: her "no" is hers to give. */}
                    <BigButton grey label={w.saidNo} busy={busy} onPress={() => run('pro_reports_no', { p_job: j.id })} />
                  </>
                )}
                <Link label={w.tripTakeBack} onPress={() => run('withdraw_change', { p_job: j.id })} />
              </>
            ) : null}

            {j.stage === 'working' && !j.change ? (
              <>
                {notFinished ? (
                  <>
                    {j.last_check!.note ? <Box tone="brick" text={`“${j.last_check!.note}”`} /> : null}
                    {j.last_check!.photo ? <RemoteMedia items={[{ kind: 'photo', path: j.last_check!.photo, seconds: null }]} voiceLabel={w.playVoice} videoLabel={w.watchVideo} /> : null}
                    <Text style={s.note}>
                      {w.notFinishedNote} {(j.not_finished ?? 0) >= 1 ? fill(w.notFinishedTwice, { name }) : ''}
                    </Text>
                    {j.last_check!.pro_reply ? (
                      <Text style={s.note}>{fill(w.replySent, { reply: j.last_check!.pro_reply })}</Text>
                    ) : j.last_check!.can_reply ? (
                      <>
                        <TextInput
                          value={reply}
                          onChangeText={setReply}
                          maxLength={200}
                          placeholder={fill(w.replyLabel, { name })}
                          placeholderTextColor={colour.steel}
                          accessibilityLabel={fill(w.replyLabel, { name })}
                          style={s.input}
                        />
                        <BigButton grey label={w.replySend} busy={busy} onPress={() => run('reply_check', { p_job: j.id, p_text: reply }, () => setReply(''))} />
                      </>
                    ) : null}
                  </>
                ) : null}
                {j.dispute_outcome === 'return' && j.dispute_note ? <Box tone="yellow" text={`${w.decidedTitle}: “${j.dispute_note}” ${w.decidedReturn}`} /> : null}
                {!j.code_locked ? <BigButton grey label={w.newPrice} onPress={() => router.push({ pathname: '/pro/new-price/[id]', params: { id: j.id } })} /> : null}
                <BigButton label={w.finish} onPress={() => router.push({ pathname: '/pro/finish/[id]', params: { id: j.id } })} />
              </>
            ) : null}

            {j.stage === 'checking' ? (
              <>
                <View style={s.collect}>
                  <Text style={s.collectLabel}>{j.paid_by_pechkas ? w.tripPaidByPechkas : fill(w.tripCollectOnce, { name })}</Text>
                  <Text style={s.collectBig}>{rupees(j.agreed_paisa)}</Text>
                </View>
                <Text style={s.note}>
                  {fill(j.work_hours ? w.checkingNoteDone : w.checkingNote, {
                    name,
                    time: j.check_due ? new Date(j.check_due).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' }).replace(' am', 'am').replace(' pm', 'pm') : '',
                  })}
                </Text>
              </>
            ) : null}

            {j.stage === 'disputed' ? (
              <>
                <Text style={s.note}>{fill(w.disputedNote, { name })}</Text>
                <BigButton grey label={w.callOffice} onPress={() => toOffice(j.id)} />
              </>
            ) : null}

            {/* Running late, or cannot come (D11): only until his arrival counts; the database says when. */}
            {canWithdraw ? (
              <View style={s.links}>
                {(j.etas_left ?? 0) > 0 && steps.length ? <Link label={j.eta_at ? w.tripChangeTime : w.lateButton} onPress={() => setLate(true)} /> : null}
                <Link label={w.cantButton} onPress={() => router.push({ pathname: '/pro/cant-come/[id]', params: { id: j.id } })} />
              </View>
            ) : null}
          </View>
          <Notice text={msg} />

          {j.media.length ? (
            <View style={{ marginTop: 14 }}>
              <RemoteMedia items={j.media} voiceLabel={w.playVoice} videoLabel={w.watchVideo} />
            </View>
          ) : null}

          {/* What he told Support about this job, and its answers. */}
          <JobReports job={j.id} />

          {/* Emergency: soft red and lower down, never one round button among four. */}
          <Press onPress={() => router.push({ pathname: '/emergency/[job]', params: { job: j.id } })} accessibilityRole="button" sink={0.98} style={s.row}>
            <View style={[s.rowTile, { backgroundColor: colour.softBrick }]}>
              <DuoIcon name="shield" size={22} />
            </View>
            <Text style={[s.rowText, { color: colour.brick }]}>{w.emergency}</Text>
            <Icon name="chevronRight" size={18} color={colour.brick} strokeWidth={2.2} />
          </Press>
          {nearCount !== null ? (
            <Press onPress={onList} accessibilityRole="button" sink={0.98} style={s.row}>
              <View style={s.rowTile}>
                <DuoIcon name="jobs" size={22} />
              </View>
              <Text style={s.rowText}>{w.tripJobsNear}</Text>
              {nearCount > 0 ? (
                <View style={s.count}>
                  <Text style={s.countText}>{nearCount}</Text>
                </View>
              ) : null}
              <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
            </Press>
          ) : null}
        </View>
      </ScrollView>

      {/* On the map: the menu, the job's number (one chip per job when he has more than one), Safety. */}
      <View style={[s.chips, { top: insets.top + 8 }]} pointerEvents="box-none">
        <MenuButton />
        <View style={s.chipsRight} pointerEvents="box-none">
          {jobs.map((x) => (
            <Press
              key={x.id}
              onPress={() => setPick(x.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: x.id === j.id }}
              accessibilityLabel={`${tradeName(x.trade)} ${x.ref}`}
              sink={0.95}
              style={[s.chip, jobs.length > 1 && x.id === j.id && s.chipOn]}
            >
              <Text style={s.chipText}>{x.ref.replace('-', '‑')}</Text>
            </Press>
          ))}
          <Press onPress={() => router.push('/safety')} accessibilityRole="button" accessibilityLabel="Safety" sink={0.95} style={s.chip}>
            <DuoIcon name="shield" size={18} />
            <Text style={[s.chipText, { color: colour.brick }]}>Safety</Text>
          </Press>
        </View>
      </View>
      <SystemBars bg={colour.white} top={false} />

      {late ? (
        <Sheet onClose={() => setLate(false)} bare>
          <View style={{ gap: 12 }}>
            <Text style={s.sheetTitle}>{w.lateTitle}</Text>
            <Text style={s.note}>{fill((j.etas_left ?? 0) === 1 ? w.lateLeft : w.lateLeftMany, { n: j.etas_left ?? 0 })}</Text>
            <View style={s.times}>
              {steps.map((m) => (
                <Press
                  key={m}
                  onPress={() => setMinutes(minutes === m ? null : m)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: minutes === m }}
                  sink={0.96}
                  style={[s.time, minutes === m && s.timeOn]}
                >
                  <Text style={[s.timeText, minutes === m && { color: colour.white }]}>
                    {fill(w.lateIn, { n: m })} · {pkClock(new Date(now + m * 60000).toISOString())}
                  </Text>
                </Press>
              ))}
            </View>
            <Box tone="yellow" text={fill(w.lateNote, { name })} />
            <BigButton label={fill(w.lateSend, { name })} pale={minutes === null} busy={busy} onPress={sendLate} />
          </View>
        </Sheet>
      ) : null}
    </View>
  );
}

function Round({ icon, label, full, onPress }: { icon: DuoName; label: string; full: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={full} sink={0.94} style={s.round}>
      <View style={s.disc}>
        <DuoIcon name={icon} size={24} />
      </View>
      <Text style={s.roundText} numberOfLines={1}>
        {label}
      </Text>
    </Press>
  );
}

const s = StyleSheet.create({
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: colour.white, boxShadow: shadow.card, paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colour.rule },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: colour.greenSoft },
  stripYellow: { backgroundColor: colour.softYellow },
  stripBrick: { backgroundColor: colour.softBrick },
  stripText: { flex: 1, fontFamily: font.bodySemi, fontSize: 13.5, lineHeight: 18, color: colour.green },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ring: { backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  title: { fontFamily: font.display, fontSize: 21, lineHeight: 26, letterSpacing: -0.3, color: colour.ink },
  sub: { fontFamily: font.bodyMedium, fontSize: 13.5, color: colour.steel, marginTop: 2 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colour.canvas },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  whoName: { fontFamily: font.displayBold, fontSize: 15.5, color: colour.ink },
  whoAddr: { fontFamily: font.bodyMedium, fontSize: 13, lineHeight: 18, color: colour.steel },
  whoMore: { fontFamily: font.body, fontSize: 12.5, lineHeight: 17, color: colour.steel },
  moneyLabel: { fontFamily: font.bodyMedium, fontSize: 11.5, color: colour.steel },
  money: { fontFamily: font.display, fontSize: 17, color: colour.ink },
  keep: { fontFamily: font.bodySemi, fontSize: 11.5, color: colour.green },
  rounds: { flexDirection: 'row', justifyContent: 'space-around' },
  round: { alignItems: 'center', gap: 5, minWidth: 64 },
  disc: { width: 54, height: 54, borderRadius: 27, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  roundText: { fontFamily: font.bodySemi, fontSize: 12.5, color: colour.ink },
  act: { gap: 10 },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 22 },
  note: { fontFamily: font.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colour.steel },
  input: { minHeight: 52, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colour.canvas, color: colour.ink, fontFamily: font.bodyMedium, fontSize: 15.5 },
  collect: { alignItems: 'center', padding: 14, borderRadius: 16, backgroundColor: colour.softYellow },
  collectLabel: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.onYellow },
  collectBig: { fontFamily: font.display, fontSize: 30, color: colour.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  rowTile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15.5, color: colour.ink },
  count: { minWidth: 26, height: 26, paddingHorizontal: 8, borderRadius: 13, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  countText: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink },
  chips: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  chipsRight: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, flexShrink: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colour.white, boxShadow: '0px 3px 12px rgba(20, 23, 26, 0.16)' },
  chipOn: { backgroundColor: colour.yellow },
  chipText: { fontFamily: font.displayBold, fontSize: 13.5, color: colour.ink },
  sheetTitle: { fontFamily: font.display, fontSize: 21, lineHeight: 27, color: colour.ink },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  time: { flexGrow: 1, flexBasis: '45%', minHeight: 48, borderRadius: 14, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  timeOn: { backgroundColor: colour.ink },
  timeText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
});
