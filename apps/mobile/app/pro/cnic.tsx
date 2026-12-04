import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Loading, Notice } from '../../src/components/ui';
import { BigButton, Examples, FormPage, PhotoTile, ResultSign, Ticks, formStyles as fs } from '../../src/pro/Form';
import { useAccount } from '../../src/account';
import { myIdentity, type MyIdentity } from '../../src/identity';
import { type Message } from '../../src/message';
import { detailOf, takePhoto, upload, type Media } from '../../src/post/media';
import { ask } from '../../src/supabase';
import { cardReasonTells } from '@pechkas/shared/src/cards';
import { fill, useProWords } from '../../src/words';
import { colour, font } from '../../src/theme';

const CARD = require('../../assets/apply/card.webp');
const CARD_BAD = [
  { src: require('../../assets/apply/glare.webp'), label: 'Shine' },
  { src: require('../../assets/apply/copy.webp'), label: 'Photocopy' },
  { src: require('../../assets/apply/cut.webp'), label: 'Cut off' },
];

type Shot = 'front' | 'back' | 'face';

/**
 * His CNIC, checked by Pechkas itself (A171, the owner, 4 December 2026:
 * until there is a budget for the identity company). Three photos with
 * Pechkas' own camera: the front of the card, the back, and him holding it
 * beside his face. They go to a private place only the owner's login can
 * open; he cannot take them back. Then this page is where he sees how it
 * stands: with Pechkas, checked, or try again with the reason in plain words.
 */
export default function Cnic() {
  const { w } = useProWords();
  const { session } = useAccount();
  const [id, setId] = useState<MyIdentity | null | undefined>(undefined);
  const [shots, setShots] = useState<Record<Shot, Media | null>>({ front: null, back: null, face: null });
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState<string | Message | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => setId(await myIdentity()), []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace('/pro'));

  async function take(which: Shot) {
    setNotice(null);
    try {
      const m = await takePhoto(true);
      if (m) {
        setShots((s) => ({ ...s, [which]: m }));
        setMissing(false);
      }
    } catch (e) {
      setNotice(`The camera did not open. Try again. (Details: ${detailOf(e)})`);
    }
  }

  async function send() {
    if (!shots.front || !shots.back || !shots.face) {
      setMissing(true);
      return setNotice(w.cnicMissing);
    }
    if (!session) return;
    setBusy(true);
    setNotice(null);
    try {
      // Each picture keeps its place once uploaded, so a second try on bad signal sends nothing twice.
      const paths: Record<Shot, string> = { front: '', back: '', face: '' };
      for (const which of ['front', 'back', 'face'] as Shot[]) {
        const m = shots[which]!;
        const path = await upload(m, session.user.id, 'identity-cards');
        paths[which] = path;
        setShots((s) => ({ ...s, [which]: { ...m, path } }));
      }
      const r = await ask('identity_send_cards', { p_front: paths.front, p_back: paths.back, p_face: paths.face });
      if (!r.ok) {
        // Pictures the database will not take again are taken afresh.
        if (r.field === 'photos') setShots({ front: null, back: null, face: null });
        setNotice(r.why);
      } else {
        setShots({ front: null, back: null, face: null });
      }
      await load();
    } catch (e) {
      setNotice(`The photos did not go through. Try again. (Details: ${detailOf(e)})`);
    } finally {
      setBusy(false);
    }
  }

  if (id === undefined) return <Loading />;

  if (!id || id.mode !== 'hand' || id.state === 'waiting' || id.state === 'checked') {
    const checked = id?.state === 'checked';
    const waiting = id?.mode === 'hand' && id.state === 'waiting';
    return (
      <FormPage onClose={close} title={w.cnicTitle} foot={<BigButton label={w.ok} onPress={close} />}>
        <View style={fs.centre}>
          <ResultSign tone={checked ? 'green' : 'yellow'} icon={checked ? 'check' : 'clock'} />
          <Text style={fs.resultTitle}>{checked ? w.cnicOkTitle : waiting ? w.cnicWaitTitle : w.cnicTitle}</Text>
          <Text style={fs.resultText}>{checked ? w.cnicOkText : waiting ? w.cnicWaitText : id?.mode === 'company' ? w.cnicCompany : w.cnicOff}</Text>
        </View>
      </FormPage>
    );
  }

  const again = id.state === 'again';
  const left = id.sends_left;
  const ready = Boolean(shots.front && shots.back && shots.face) && left > 0;
  const why = again ? (id.reason === 'other' && id.note ? fill(w.cnicSays, { note: id.note }) : cardReasonTells(id.reason)) : null;

  return (
    <FormPage onClose={close} title={w.cnicTitle} foot={<BigButton label={w.cnicSend} onPress={send} busy={busy} pale={!ready} />}>
      {again ? (
        <View style={s.again} accessibilityRole="alert">
          <Text style={s.againTitle}>{w.cnicAgainTitle}</Text>
          <Text style={s.againText}>{why}</Text>
          {id.reason !== 'other' && id.note ? <Text style={s.againText}>{fill(w.cnicSays, { note: id.note })}</Text> : null}
        </View>
      ) : (
        <Text style={s.intro}>{w.cnicIntro}</Text>
      )}
      <Ticks lines={[w.cnicTick1, w.cnicTick2, w.cnicTick3]} />
      <Examples good={CARD} bad={CARD_BAD} height={180} contain />
      <View style={s.tiles}>
        <PhotoTile label={w.cnicFront} uri={shots.front?.uri} onPress={() => take('front')} onRemove={() => setShots((x) => ({ ...x, front: null }))} error={missing && !shots.front} />
        <PhotoTile label={w.cnicBack} uri={shots.back?.uri} onPress={() => take('back')} onRemove={() => setShots((x) => ({ ...x, back: null }))} error={missing && !shots.back} />
        <PhotoTile label={w.cnicHold} uri={shots.face?.uri} onPress={() => take('face')} onRemove={() => setShots((x) => ({ ...x, face: null }))} error={missing && !shots.face} />
      </View>
      <Text style={fs.note}>{w.cnicKeep}</Text>
      <Text style={[fs.note, left === 0 && s.none]}>{left === 0 ? w.cnicNoTries : left === 1 ? w.cnicTry : fill(w.cnicTries, { n: left })}</Text>
      <Notice text={notice} />
    </FormPage>
  );
}

const s = StyleSheet.create({
  intro: { fontFamily: font.bodySemi, fontSize: 15.5, lineHeight: 22, color: colour.ink },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  again: { borderRadius: 16, backgroundColor: colour.softBrick, padding: 14, gap: 6 },
  againTitle: { fontFamily: font.displayBold, fontSize: 16, color: colour.brick },
  againText: { fontFamily: font.bodyMedium, fontSize: 14.5, lineHeight: 21, color: colour.ink },
  none: { color: colour.brick },
});
