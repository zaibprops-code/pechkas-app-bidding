import { useCallback, useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MenuButton } from '../../src/components/Menu';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { Loading, Notice, SystemBars } from '../../src/components/ui';
import { BigButton, formStyles as fs } from '../../src/pro/Form';
import { useAccount } from '../../src/account';
import { myIdentity, openIdentityCheck, type MyIdentity } from '../../src/identity';
import { useSwitchMode } from '../../src/mode';
import { detailOf, takePhoto, upload } from '../../src/post/media';
import { ask, supabase } from '../../src/supabase';
import { done, notSetUp, type Message } from '../../src/message';
import { fill, useProWords, type ProWords } from '../../src/words';
import { colour, font } from '../../src/theme';
import { Work } from '../../src/pro/Work';
import type { MyTrades } from './first-jobs';

/**
 * The technician's home. Approved: his work (src/pro/Work.tsx), after "You
 * are approved" once. Before that: inDrive's driver page with his
 * application on it (A153) — every step from my_trades(), each done one
 * ticked and the next one with its button right there, updating by itself;
 * then Edit my application and Go to customer mode. Nothing on it is a
 * person's decision: the app approves him by its rules.
 */
export default function ProHome() {
  const { ready, session, account, refresh } = useAccount();
  const { w } = useProWords();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<MyTrades | null>(null);
  const [id, setId] = useState<MyIdentity | null>(null);
  const [seen, setSeen] = useState<boolean | null>(null);
  const [going, setGoing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | Message | null>(null);
  const mode = useSwitchMode();
  const approved = account?.pro?.status === 'approved';
  const seenKey = session ? `pechkas-approved-seen:${session.user.id}` : null;
  // "You are approved" is only for a technician who waited for it on this phone: anybody
  // approved before this screen existed, or on another phone, goes straight to his work.
  const waitedKey = session ? `pechkas-applied-here:${session.user.id}` : null;

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data: d } = await supabase.rpc('my_trades');
    if (d) setData(d as MyTrades);
    setId(await myIdentity());
  }, []);

  // Coming back here asks again, so a step done elsewhere (the quiz, the
  // identity company, an approval by rule) shows without signing out and in.
  useFocusEffect(
    useCallback(() => {
      refresh();
      load();
    }, [refresh, load]),
  );
  // While he waits, it updates by itself.
  useEffect(() => {
    if (approved) return;
    const t = setInterval(() => {
      refresh();
      load();
    }, 15000);
    return () => clearInterval(t);
  }, [approved, refresh, load]);
  useEffect(() => {
    if (!seenKey || !waitedKey || !approved) return;
    // Read when the approval arrives, so a wait on this screen has been written down first.
    Promise.all([AsyncStorage.getItem(seenKey), AsyncStorage.getItem(waitedKey)])
      .then(([shown, waited]) => setSeen(Boolean(shown) || !waited))
      .catch(() => setSeen(true));
  }, [seenKey, waitedKey, approved]);
  useEffect(() => {
    if (waitedKey && account?.pro && account.pro.status !== 'approved') AsyncStorage.setItem(waitedKey, '1').catch(() => {});
  }, [waitedKey, account?.pro]);

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  // In customer mode the technician's screens are put away, whoever opens
  // this address — a tapped notification included. The menu switches back.
  if (account?.role === 'customer' && account.pro) return <Redirect href="/" />;
  if (!account?.pro) return <Redirect href="/pro/start" />;
  const pro = account.pro;
  const first = pro.full_name.split(' ')[0];

  if (approved) {
    if (seen === null) return <Loading />;
    if (!seen) {
      // "You are approved", once, the first time he opens the app after it.
      return (
        <View style={[s.page, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 18 }]}>
          <StatusBar style="dark" />
          <View style={fs.centre}>
            <Image source={require('../../assets/apply/approved.webp')} style={s.approvedPic} resizeMode="cover" accessible={false} />
            <Text style={fs.resultTitle}>{fill(w.approvedTitle, { name: first })}</Text>
            <Text style={fs.resultText}>{w.approvedText}</Text>
          </View>
          <View style={{ paddingHorizontal: 16 }}>
            <BigButton
              label={w.goOnline}
              onPress={() => {
                if (seenKey) AsyncStorage.setItem(seenKey, '1').catch(() => {});
                setGoing(true);
                setSeen(true);
              }}
            />
          </View>
          <SystemBars bg={colour.white} />
        </View>
      );
    }
    return <Work firstName={first} startOnline={going} />;
  }

  async function photo() {
    setNotice(null);
    setBusy('photo');
    try {
      const m = await takePhoto(true);
      if (!m) return;
      const path = await upload(m, session!.user.id);
      const r = await ask('set_my_face', { p_path: path });
      setNotice(r.ok ? done(w.photoSaved) : r.why);
      await load();
    } catch (e) {
      setNotice(`That did not work. Try again. (Details: ${detailOf(e)})`);
    } finally {
      setBusy(null);
    }
  }
  async function identity() {
    // A171: Pechkas checks his CNIC itself, on its own page.
    if (id?.mode === 'hand') return router.push('/pro/cnic');
    setBusy('identity');
    const r = await openIdentityCheck();
    setBusy(null);
    setNotice(r.problem ?? done(w.idStarted));
    await load();
  }

  const steps = data ? stepsOf(data, w, id) : [];
  const left = steps.filter((x) => x.state !== 'ok' && x.state !== 'off').length;
  const sub = pro.status === 'rejected' ? w.rejectedText : left === 0 ? w.appAllDone : left === 1 ? w.appOneLeft : w.appWaiting;

  return (
    <View style={s.page}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: insets.bottom + 120, gap: 14 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => { refresh(); load(); }} tintColor={colour.green} />}
      >
        <MenuButton />
        <View style={s.card}>
          <Text style={s.cardTitle} accessibilityRole="header">
            {pro.status === 'rejected' ? w.rejectedTitle : w.appCard}
          </Text>
          <Text style={s.cardSub}>{sub}</Text>
          {pro.status_reason ? <Text style={s.reason}>{pro.status_reason}</Text> : null}
          {pro.status === 'applied' ? (
            <View style={s.rows}>
              {steps.map((st, i) => (
                <View key={st.key} style={[s.row, i === steps.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={[s.dot, st.state === 'ok' ? s.dotOk : st.state === 'wait' ? s.dotWait : st.state === 'off' ? s.dotOff : s.dotTodo]}>
                    {st.state === 'ok' ? <Icon name="check" size={14} color={colour.white} /> : st.state === 'wait' ? <Icon name="clock" size={14} color={colour.onYellow} /> : null}
                  </View>
                  <Text style={[s.rowText, st.state === 'off' && { color: colour.steel }]}>{st.label}</Text>
                  {st.action ? (
                    <Press
                      onPress={() =>
                        st.state === 'off'
                          ? setNotice(
                              st.key === 'identity'
                                ? notSetUp('The identity check', 'Nothing waits on it while it is off. You are told here when it is switched on.', 'no identity company is connected yet (D37.2); the owner switches it on in the Pechkas admin panel.')
                                : notSetUp('The rules quiz', 'Nothing waits on it while it is off. You are told here when it is switched on.', 'the rules quiz is off; the owner switches it on in the Pechkas admin panel once its questions are checked.'),
                            )
                          : st.key === 'photo' ? photo() : st.key === 'identity' ? identity() : st.key === 'number' ? router.push('/pro/check-number') : router.push({ pathname: '/pro/quiz', params: { key: 'rules' } })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`${st.label}: ${st.action}`}
                      sink={0.95}
                      style={[s.doIt, st.state === 'off' && s.doItOff]}
                    >
                      <Text style={s.doItText}>{busy === st.key ? '…' : st.action}</Text>
                    </Press>
                  ) : null}
                </View>
              ))}
              {!data ? <Loading /> : null}
            </View>
          ) : null}
        </View>
        <Notice text={notice} />
        {pro.status === 'applied' || pro.status === 'rejected' ? (
          <Press onPress={() => router.push('/pro/apply')} accessibilityRole="button" style={s.edit}>
            <Text style={s.editText}>{pro.status === 'rejected' ? w.applyAgain : w.editApp}</Text>
          </Press>
        ) : null}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 18 }]}>
        <BigButton grey label={w.toCustomer} busy={mode.busy} onPress={() => mode.go()} />
        {mode.why ? <Text style={s.why}>{mode.why}</Text> : null}
      </View>
      <SystemBars bg={colour.white} />
    </View>
  );
}

type StepRow = { key: 'sent' | 'photo' | 'number' | 'identity' | 'quiz'; label: string; state: 'ok' | 'wait' | 'todo' | 'off'; action?: string };

/** His steps, from my_trades(): only those that apply now (the quiz and the identity check only while switched on). */
function stepsOf(d: MyTrades, w: ProWords, id: MyIdentity | null): StepRow[] {
  const out: StepRow[] = [{ key: 'sent', label: w.rowSent, state: 'ok' }];
  out.push(d.face ? { key: 'photo', label: w.rowPhoto, state: 'ok' } : { key: 'photo', label: w.rowPhotoTodo, state: 'todo', action: w.doIt });
  out.push(d.phone_checked ? { key: 'number', label: w.rowNumber, state: 'ok' } : { key: 'number', label: w.rowNumberTodo, state: 'todo', action: w.doIt });
  // Every step is shown, switched on or not (the owner's rule): an off one says so and why.
  if (!d.identity_service) out.push({ key: 'identity', label: w.rowIdOff, state: 'off', action: w.whyOff });
  if (d.identity_service && id?.mode === 'hand' && d.identity.kind !== 'verified') {
    // A171: his CNIC photos, looked at by Pechkas itself.
    if (d.identity.kind === 'hand') out.push({ key: 'identity', label: w.rowCnicOk, state: 'ok' });
    else if (id.state === 'waiting') out.push({ key: 'identity', label: w.rowCnicWait, state: 'wait' });
    else out.push({ key: 'identity', label: id.state === 'again' ? w.rowCnicAgain : w.rowCnicTodo, state: 'todo', action: w.doIt });
  } else if (d.identity_service) {
    if (d.identity.kind === 'hand') out.push({ key: 'identity', label: w.rowCnicOk, state: 'ok' });
    else if (d.identity.kind === 'verified') out.push({ key: 'identity', label: w.rowIdOk, state: 'ok' });
    else if (d.identity_pending) out.push({ key: 'identity', label: w.rowIdWait, state: 'wait' });
    else out.push({ key: 'identity', label: w.rowIdTodo, state: 'todo', action: w.doIt });
  }
  if (!d.rules_quiz.on) out.push({ key: 'quiz', label: w.rowQuizOff, state: 'off', action: w.whyOff });
  if (d.rules_quiz.on) {
    const later = d.rules_quiz.again_from && new Date(d.rules_quiz.again_from) > new Date();
    if (d.rules_quiz.passed) out.push({ key: 'quiz', label: w.rowQuizOk, state: 'ok' });
    else if (later) out.push({ key: 'quiz', label: fill(w.rowQuizLater, { date: new Date(d.rules_quiz.again_from!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }) }), state: 'wait' });
    else out.push({ key: 'quiz', label: w.rowQuizTodo, state: 'todo', action: w.takeQuizShort });
  }
  return out;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colour.white },
  approvedPic: { width: 320, height: 186, borderRadius: 22 },
  card: { borderRadius: 20, backgroundColor: colour.canvas, padding: 16, gap: 6 },
  cardTitle: { fontFamily: font.display, fontSize: 21, color: colour.ink },
  cardSub: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.steel },
  reason: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 22, color: colour.greenDark },
  rows: { marginTop: 8, borderRadius: 14, backgroundColor: colour.white, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colour.rule },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  dotOk: { backgroundColor: colour.green },
  dotWait: { backgroundColor: colour.softYellow, borderWidth: 2, borderColor: colour.yellow },
  dotTodo: { borderWidth: 2, borderColor: colour.steel },
  dotOff: { borderWidth: 2, borderColor: colour.rule, borderStyle: 'dashed' },
  rowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: colour.ink },
  doIt: { minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  doItOff: { backgroundColor: colour.canvas },
  doItText: { fontFamily: font.displayBold, fontSize: 14, color: colour.ink },
  edit: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  editText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.ink, textDecorationLine: 'underline' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 10, backgroundColor: colour.white, gap: 6 },
  why: { fontFamily: font.bodyMedium, fontSize: 13.5, color: colour.brick, textAlign: 'center' },
});
