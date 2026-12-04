import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { pakistaniMobile, explainAuthError } from '@pechkas/shared';
import { Loading, Notice } from '../../src/components/ui';
import { Press } from '../../src/components/Press';
import { Icon } from '../../src/components/Icon';
import { PhoneBox } from '../../src/components/PhoneBox';
import { ScrewSpinner } from '../../src/components/ScrewSpinner';
import { Sheet, SheetOption } from '../../src/components/Sheet';
import { TradeTile } from '../../src/customer/bits';
import { BigButton, Examples, FormInput, FormPage, FormSelect, PartNav, PhotoTile, ResultSign, Ticks, formStyles as fs } from '../../src/pro/Form';
import { useAccount } from '../../src/account';
import { onTechnicianForm } from '../../src/side';
import { myIdentity, openIdentityCheck } from '../../src/identity';
import { notSetUp, type Message } from '../../src/message';
import { openLegal } from '../../src/legal';
import { detailOf, takePhoto, upload, type Media } from '../../src/post/media';
import { useSignedUrls } from '../../src/post/RemoteMedia';
import { ask, supabase } from '../../src/supabase';
import { fill, proError, useProWords, type ProWords } from '../../src/words';
import { colour, font } from '../../src/theme';

type Lists = { trades: { slug: string; name: string }[] };
type Step = 'work' | 'loading' | 'p1' | 'photoGuide' | 'p2' | 'p3' | 'idGuide' | 'thanks';

const GOOD = require('../../assets/apply/good.webp');
const FACE_BAD = [
  { src: require('../../assets/apply/glasses.webp'), label: 'Dark glasses' },
  { src: require('../../assets/apply/dark.webp'), label: 'Too dark' },
  { src: require('../../assets/apply/group.webp'), label: 'Other people' },
];
const CARD = require('../../assets/apply/card.webp');
const CARD_BAD = [
  { src: require('../../assets/apply/glare.webp'), label: 'Shine' },
  { src: require('../../assets/apply/copy.webp'), label: 'Photocopy' },
  { src: require('../../assets/apply/cut.webp'), label: 'Cut off' },
];
const MAX_TRADES = 6;

/**
 * A technician's application, the inDrive way (A153, the owner's choice of
 * 30 November 2026 from his recording of inDrive's driver sign-up). The order
 * is the owner's: his work first, then one page per part — 1 Personal
 * information (his photo, taken on Pechkas' own camera after a guide page,
 * and his full name: the one place his name is asked), 2 Your work (kind of
 * work, years, a code from the technician who told him), 3 Your identity
 * (only while the identity check is switched on) — then Thank you. No
 * sectors: jobs reach him by distance. Each part is complete before Next
 * turns yellow; a tap on a pale Next marks what is missing in red, as on
 * inDrive. The application is saved on part 2's Next, so the identity check
 * (which needs one on record) can start, and nothing is lost if he stops.
 * Every refusal is the database's own, beside its box. No CNIC number, no
 * picture of the card ever reaches Pechkas: the identity company takes them.
 */
export default function Apply() {
  const { ready, session, account, refresh } = useAccount();
  const { w } = useProWords();
  const editing = Boolean(account?.pro);
  const [step, setStep] = useState<Step>(editing ? 'p1' : 'work');
  const [workReturn, setWorkReturn] = useState<Step | null>(null);
  const [lists, setLists] = useState<Lists | null>(null);
  const [trades, setTrades] = useState<string[]>(account?.pro?.trades ?? []);
  const [years, setYears] = useState<number | null>(account?.pro?.years ?? null);
  const [fullName, setFullName] = useState(account?.pro?.full_name ?? '');
  const [photo, setPhoto] = useState<Media | null>(null);
  const [facePath, setFacePath] = useState<string | null>(null);
  const hasFace = Boolean(facePath);
  const faceUrls = useSignedUrls(facePath ? [{ kind: 'photo', path: facePath, seconds: null }] : []);
  const [typedPhone, setTypedPhone] = useState(account?.phone && !account.phone_checked ? account.phone.replace(/^92/, '') : '');
  const [refCode, setRefCode] = useState('');
  const [refSaved, setRefSaved] = useState('');
  const [identityOn, setIdentityOn] = useState(false);
  // A171: 'hand' while Pechkas checks his CNIC itself, from photos taken on its own page.
  const [byHand, setByHand] = useState(false);
  const [idPending, setIdPending] = useState(false);
  const [yearsOpen, setYearsOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | Message | null>(null);
  const [busy, setBusy] = useState(false);
  const awaitingPhone = useRef(false);
  // Help opened from this form shows the technician's answers, also before the account has a mode.
  useEffect(onTechnicianForm, []);

  useEffect(() => {
    supabase?.rpc('app_lists').then(({ data }) => setLists((data as Lists) ?? null));
    supabase?.rpc('identity_service_on').then(({ data }) => setIdentityOn(Boolean(data)));
    // Editing: the code he gave before, and whether his photo is already saved.
    supabase?.rpc('my_launch').then(({ data }) => {
      const code = (data as { referred_by_code?: string | null } | null)?.referred_by_code;
      if (code) {
        setRefCode(code);
        setRefSaved(code);
      }
    });
    if (account?.pro) {
      supabase?.rpc('my_trades').then(({ data }) => {
        const d = data as { face?: { path: string } | null; identity_pending?: boolean } | null;
        setFacePath(d?.face?.path ?? null);
        setIdPending(Boolean(d?.identity_pending));
      });
    }
    // Only once, on opening: later refreshes must not overwrite what he is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back from checking his number by SMS (an email account): on to part 2.
  useFocusEffect(
    useCallback(() => {
      if (!awaitingPhone.current) return;
      refresh().then(() => undefined);
    }, [refresh]),
  );
  // Which way his identity is checked, and (back from the CNIC page) whether his photos are with Pechkas.
  useFocusEffect(
    useCallback(() => {
      myIdentity().then((id) => {
        if (!id) return;
        setByHand(id.mode === 'hand');
        if (id.mode === 'hand') setIdPending(id.state === 'waiting' || id.state === 'checked');
      });
    }, []),
  );
  useEffect(() => {
    if (awaitingPhone.current && account?.phone_checked) {
      awaitingPhone.current = false;
      setStep('p2');
    }
  }, [account?.phone_checked]);

  // The identity part is always shown (the owner's rule): while the check is off, Start says why.
  const parts = 3;
  const close = useCallback(() => {
    if (account?.role) router.replace('/pro');
    else router.replace('/choose');
  }, [account?.role]);

  const back = useCallback(() => {
    setErrors({});
    setNotice(null);
    if (step === 'work') {
      if (workReturn) {
        setStep(workReturn);
        setWorkReturn(null);
      } else close();
    } else if (step === 'p1') {
      if (editing) close();
      else setStep('work');
    } else if (step === 'photoGuide') setStep('p1');
    else if (step === 'p2') setStep('p1');
    else if (step === 'p3') setStep('p2');
    else if (step === 'idGuide') setStep('p3');
    else if (step === 'thanks') router.replace('/pro');
    return true;
  }, [step, workReturn, editing, close]);

  // The phone's own Back goes one step back, as the round button does. Only
  // while this form is the screen in front: it stays underneath the camera,
  // Help, the code screen and the CNIC page, and listening from there it took
  // their Back presses: the camera stayed open while the form stepped back
  // behind it, and the third press put "How will you use Pechkas?" in the
  // camera's place (the owner's phone, 4 December 2026).
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', back);
      return () => sub.remove();
    }, [back]),
  );

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  if (account?.role === 'customer' && account.pro) return <Redirect href="/" />;
  if (account?.pro && (account.pro.status === 'approved' || account.pro.status === 'suspended')) return <Redirect href="/pro" />;

  const needsPhone = !account?.phone_checked;
  const help = () => router.push('/help');

  // ── The steps ───────────────────────────────────────────────────────────
  function toggle(slug: string) {
    setErrors((e) => ({ ...e, trades: '' }));
    setTrades((t) => (t.includes(slug) ? t.filter((x) => x !== slug) : t.length >= MAX_TRADES ? t : [...t, slug]));
  }

  function workNext() {
    if (trades.length === 0) return setErrors({ trades: w.fillIn });
    if (workReturn) {
      setStep(workReturn);
      setWorkReturn(null);
      return;
    }
    setStep('loading');
    setTimeout(() => setStep('p1'), 700);
  }

  async function shoot() {
    setNotice(null);
    try {
      const m = await takePhoto(true);
      if (m) {
        setPhoto(m);
        setErrors((e) => ({ ...e, photo: '' }));
        setStep('p1');
      }
    } catch (e) {
      setNotice(`The camera did not open. Try again. (Details: ${detailOf(e)})`);
    }
  }

  async function p1Next() {
    const bad: Record<string, string> = {};
    if (!photo && !hasFace) bad.photo = w.photoMissing;
    if (fullName.trim().length < 3 || !fullName.trim().includes(' ')) bad.full_name = fullName.trim() ? w.nameShort : w.fillIn;
    const phone = needsPhone ? pakistaniMobile(typedPhone) : null;
    if (needsPhone && !phone) bad.phone = typedPhone.trim() ? w.phoneWrong : w.fillIn;
    setErrors(bad);
    if (Object.keys(bad).length) return;
    if (needsPhone && phone && supabase) {
      // Checked by SMS once, here, on the code screen: then on to part 2.
      setBusy(true);
      const { error } = await supabase.auth.updateUser({ phone });
      setBusy(false);
      if (error) return setNotice(explainAuthError(error.message, error.status));
      awaitingPhone.current = true;
      router.push({ pathname: '/verify', params: { phone, change: '1', next: 'apply' } });
      return;
    }
    setStep('p2');
  }

  async function save() {
    const bad: Record<string, string> = {};
    if (trades.length === 0) bad.trades = w.fillIn;
    if (years === null) bad.years = w.fillIn;
    setErrors(bad);
    if (Object.keys(bad).length) return;
    setNotice(null);
    setBusy(true);
    try {
      // A new technician becomes one here: his first name is the first word of his full name.
      if (!account?.role) {
        const r = await ask('start_as', { p_role: 'pro', p_first_name: fullName.trim().split(/\s+/)[0] });
        if (!r.ok) throw new Refused(r.why, r.field ?? null, 'p1');
      }
      const r = await ask('apply_as_pro', { p_full_name: fullName.trim(), p_trades: trades, p_years: years, p_sectors: [], p_about: account?.pro?.about ?? null });
      if (!r.ok) throw new Refused(r.why, r.field ?? null, r.field === 'full_name' ? 'p1' : 'p2');
      if (photo && session) {
        const path = await upload(photo, session.user.id);
        const f = await ask('set_my_face', { p_path: path });
        if (!f.ok) throw new Refused(f.why, 'photo', 'p1');
        setPhoto({ ...photo, path });
        setFacePath(path);
      }
      if (refCode.trim() !== refSaved) {
        const c = await ask('set_referrer', { p_code: refCode.trim() });
        if (!c.ok) throw new Refused(c.why, 'ref', 'p2');
        setRefSaved(refCode.trim());
      }
      await refresh();
      if (editing) router.replace('/pro');
      else setStep('p3');
    } catch (e) {
      if (e instanceof Refused) {
        setStep(e.step);
        // His referral code's refusal is said in full: proError()'s "code" is the start code.
        setErrors({ [e.field ?? 'form']: e.field && e.field !== 'ref' ? proError(w, e.field, e.message) : e.message });
        if (!e.field) setNotice(e.message);
      } else setNotice(`That did not go through. Try again. (Details: ${detailOf(e)})`);
    } finally {
      setBusy(false);
    }
  }

  async function startCheck() {
    if (byHand) return router.push('/pro/cnic');
    if (!identityOn) {
      return setNotice(
        notSetUp('The identity check', 'You can send your application without it. You are told here when it is switched on.', 'no identity company is connected yet (D37.2); the owner switches it on in the Pechkas admin panel.'),
      );
    }
    setBusy(true);
    const r = await openIdentityCheck();
    setBusy(false);
    if (r.problem) return setNotice(r.problem);
    setIdPending(true);
    setStep('p3');
  }

  // ── The pages ───────────────────────────────────────────────────────────
  if (step === 'work') {
    return (
      <FormPage
        onClose={close}
        title={w.chooseWork}
        foot={<BigButton label={trades.length ? fill(w.nextChosen, { n: trades.length }) : w.next} onPress={workNext} />}
      >
        <Text style={fs.sub}>{w.chooseWorkHint}</Text>
        {errors.trades ? <Text style={s.bad}>{errors.trades}</Text> : null}
        <View style={s.list}>
          {(lists?.trades ?? []).map((t) => {
            const on = trades.includes(t.slug);
            return (
              <Press key={t.slug} onPress={() => toggle(t.slug)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t.name} sink={0.98} style={s.row}>
                <TradeTile trade={t.slug} size={48} />
                <Text style={s.rowText}>{t.name}</Text>
                <View style={[s.check, on && s.checkOn]}>{on ? <Icon name="check" size={15} color={colour.white} /> : null}</View>
              </Press>
            );
          })}
          {!lists ? <Loading /> : null}
        </View>
      </FormPage>
    );
  }

  if (step === 'loading') {
    return (
      <FormPage onClose={close}>
        <View style={fs.centre}>
          <ScrewSpinner size={56} label={w.formReady} />
          <Text style={fs.resultText}>{w.formReady}</Text>
        </View>
      </FormPage>
    );
  }

  if (step === 'photoGuide') {
    return (
      <FormPage onClose={close} onBack={back} title={w.photoTile} foot={<BigButton label={w.takePicture} onPress={shoot} />}>
        <Ticks lines={[w.guidePhoto1, w.guidePhoto2]} />
        <Examples good={GOOD} bad={FACE_BAD} height={300} />
        <Notice text={notice} />
      </FormPage>
    );
  }

  if (step === 'p1') {
    const filled = Boolean(photo || hasFace) && fullName.trim().length >= 3 && fullName.trim().includes(' ') && (!needsPhone || Boolean(pakistaniMobile(typedPhone)));
    return (
      <FormPage onClose={close} onHelp={help} title={w.part1} foot={<PartNav n={1} of={parts} onBack={back} onNext={p1Next} ready={filled} busy={busy} />}>
        <View style={{ flexDirection: 'row' }}>
          <PhotoTile
            label={w.photoTile}
            uri={photo?.uri ?? (facePath ? faceUrls[facePath] ?? null : null)}
            onPress={() => setStep('photoGuide')}
            onRemove={photo ? () => setPhoto(null) : undefined}
            error={Boolean(errors.photo)}
          />
        </View>
        {errors.photo ? <Text style={s.bad}>{errors.photo}</Text> : null}
        <FormInput label={w.fullNameBox} value={fullName} onChangeText={(v) => { setFullName(v); setErrors((e) => ({ ...e, full_name: '' })); }} autoCapitalize="words" autoComplete="name" textContentType="name" error={errors.full_name} maxLength={80} />
        {needsPhone ? (
          <View style={{ gap: 6 }}>
            <PhoneBox value={typedPhone} onChangeText={(v) => { setTypedPhone(v); setErrors((e) => ({ ...e, phone: '' })); }} error={errors.phone || null} />
            <Text style={fs.note}>{w.emailPhone}</Text>
          </View>
        ) : null}
        <Text style={fs.note}>{w.firstOnly}</Text>
        <Notice text={notice} />
      </FormPage>
    );
  }

  if (step === 'p2') {
    const names = Object.fromEntries((lists?.trades ?? []).map((t) => [t.slug, t.name]));
    return (
      <FormPage onClose={close} onHelp={help} title={w.part2} foot={<PartNav n={2} of={parts} onBack={back} onNext={save} ready={trades.length > 0 && years !== null} busy={busy} label={editing ? w.sendShort : w.next} />}>
        <FormSelect label={w.kindOfWork} value={trades.map((t) => names[t] ?? t).join(', ')} onPress={() => { setWorkReturn('p2'); setStep('work'); }} error={errors.trades} />
        <FormSelect label={w.yearsBox} value={years === null ? null : yearsText(years, w)} onPress={() => setYearsOpen(true)} error={errors.years} />
        <FormSelect label={w.codeBox} value={refCode || null} onPress={() => setCodeOpen(true)} optional error={errors.ref} />
        <Press onPress={() => openLegal('technician-agreement')} accessibilityRole="link" style={s.agree}>
          <Text style={fs.note}>
            {w.agreeLine} <Text style={s.agreeLink}>{w.agreeLink}</Text>.
          </Text>
        </Press>
        <Notice text={notice} />
        {yearsOpen ? (
          <Sheet title={w.yearsBox} onClose={() => setYearsOpen(false)}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 31].map((y) => (
              <SheetOption key={y} label={yearsText(y, w)} on={years === y} onPress={() => { setYears(y); setErrors((e) => ({ ...e, years: '' })); setYearsOpen(false); }} />
            ))}
          </Sheet>
        ) : null}
        {codeOpen ? (
          <Sheet title={w.codeBox} onClose={() => setCodeOpen(false)}>
            <View style={{ gap: 12 }}>
              <FormInput label={w.codeBox} value={refCode} onChangeText={(v) => setRefCode(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={20} autoFocus />
              <Text style={fs.note}>{w.referCodeHint}</Text>
              <BigButton label={w.ok} onPress={() => setCodeOpen(false)} />
            </View>
          </Sheet>
        ) : null}
      </FormPage>
    );
  }

  if (step === 'p3') {
    return (
      <FormPage onClose={close} onHelp={help} title={w.part3} foot={<PartNav n={3} of={3} onBack={back} onNext={() => (idPending ? setStep('thanks') : byHand ? router.push('/pro/cnic') : setStep('idGuide'))} ready={idPending} />}>
        <View style={{ flexDirection: 'row' }}>
          <PhotoTile
            wide
            label={w.idTile}
            uri={idPending ? CARD : null}
            onPress={() => !idPending && (byHand ? router.push('/pro/cnic') : setStep('idGuide'))}
            overlay={
              idPending ? (
                <View style={s.pending}>
                  <Icon name="clock" size={18} color={colour.onYellow} />
                  <Text style={s.pendingText}>{w.beingChecked}</Text>
                </View>
              ) : undefined
            }
          />
        </View>
        <Text style={fs.note}>{byHand ? w.cnicNote : w.idNote}</Text>
        {!idPending ? (
          <Press onPress={() => setStep('thanks')} accessibilityRole="button" style={s.later}>
            <Text style={s.laterText}>{w.idLater}</Text>
          </Press>
        ) : null}
        <Notice text={notice} />
      </FormPage>
    );
  }

  if (step === 'idGuide') {
    return (
      <FormPage onClose={close} onBack={back} title={w.idTile} foot={<BigButton label={w.startCheck} onPress={startCheck} busy={busy} />}>
        <Ticks lines={[w.idGuide1, w.idGuide2]} />
        <Examples good={CARD} bad={CARD_BAD} height={210} contain />
        <Text style={fs.note}>{w.idGuideNote}</Text>
        <Notice text={notice} />
      </FormPage>
    );
  }

  // Thank you: the last page, as on inDrive, but no office hours — the app approves him by its rules.
  return (
    <FormPage onClose={() => router.replace('/pro')} foot={<BigButton label={w.ok} onPress={() => router.replace('/pro')} />}>
      <View style={fs.centre}>
        <ResultSign tone="yellow" icon="check" />
        <Text style={fs.resultTitle}>{w.thanksTitle}</Text>
        <Text style={fs.resultText}>{w.thanksText}</Text>
      </View>
    </FormPage>
  );
}

class Refused extends Error {
  constructor(message: string, public field: string | null, public step: Step) {
    super(message);
  }
}

function yearsText(y: number, w: ProWords) {
  if (y === 0) return w.yearsLess;
  if (y === 1) return w.yearsOne;
  if (y > 30) return w.yearsMore;
  return fill(w.yearsN, { n: y });
}

const s = StyleSheet.create({
  list: { marginHorizontal: -16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colour.rule },
  rowText: { flex: 1, fontFamily: font.bodySemi, fontSize: 16, color: colour.ink },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colour.steel, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colour.ink, borderColor: colour.ink },
  bad: { fontFamily: font.bodyMedium, fontSize: 13, color: colour.brick, paddingHorizontal: 4, marginTop: -6 },
  agree: { minHeight: 44, justifyContent: 'center' },
  agreeLink: { fontFamily: font.bodySemi, color: colour.ink, textDecorationLine: 'underline' },
  pending: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, backgroundColor: colour.softYellow, opacity: 0.94 },
  pendingText: { fontFamily: font.displayBold, fontSize: 14.5, color: colour.onYellow },
  later: { minHeight: 44, justifyContent: 'center' },
  laterText: { fontFamily: font.bodySemi, fontSize: 14.5, color: colour.ink, textDecorationLine: 'underline' },
});
