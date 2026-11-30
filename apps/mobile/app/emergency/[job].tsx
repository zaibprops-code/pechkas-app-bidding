import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SystemBars } from '../../src/components/ui';
import { Press } from '../../src/components/Press';
import { DuoIcon } from '../../src/components/DuoIcon';
import { BigButton } from '../../src/pro/Form';
import { Icon } from '../../src/components/Icon';
import { ScrewSpinner } from '../../src/components/ScrewSpinner';
import { EmergencyTiles } from '../../src/components/EmergencyTiles';
import { DuoRow, RowCard } from '../../src/components/Rows';
import { useAccount } from '../../src/account';
import { toOffice } from '../../src/office';
import { ask } from '../../src/supabase';
import { useProWords } from '../../src/words';
import { colour, font } from '../../src/theme';

/**
 * The emergency button. Opening this screen IS pressing it: Pechkas is told
 * first, at once, and where the phone is follows a moment later if the phone
 * will say. Meanwhile the numbers that actually send help are the biggest
 * things on the screen. A press by mistake is one tap to take back, and the
 * office is told that too.
 */

const CUSTOMER = {
  emTitle: 'Emergency',
  emSending: 'Telling Pechkas…',
  emSent: 'Pechkas has been told. Pechkas Support answers you here, in the app.',
  emNotSent: 'Pechkas could not be told. Call the numbers below yourself.',
  emCallFirst: 'If anyone is in danger, call these first:',
  emPolice: 'Police',
  emRescue: 'Rescue',
  emFire: 'Fire brigade',
  emEdhi: 'Edhi ambulance',
  emOffice: 'Pechkas Support',
  emMistake: 'Pressed by mistake',
  emMistakeDone: 'Pechkas Support has been told it was a mistake.',
  back: 'Back',
};

export default function Emergency() {
  const { job } = useLocalSearchParams<{ job: string }>();
  const { account } = useAccount();
  const pro = account?.role === 'pro';
  const { w: proWords } = useProWords();
  const w = pro ? proWords : CUSTOMER;
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<'sending' | 'sent' | 'failed'>('sending');
  const [why, setWhy] = useState<string | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [mistake, setMistake] = useState(false);
  const pressed = useRef(false);

  useEffect(() => {
    // Once, however often this screen draws itself.
    if (pressed.current || !job) return;
    pressed.current = true;
    (async () => {
      const r = await ask<{ id: string }>('emergency', { p_job: job });
      if (!r.ok) {
        setState('failed');
        setWhy(r.why);
        return;
      }
      setId(r.id);
      setState('sent');
      // Where the phone is: only after Pechkas has already been told, and
      // never holding anything up. No permission, no fix — still told.
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted) return;
        const here = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        await ask('emergency_where', { p_id: r.id, p_lat: here.coords.latitude, p_lng: here.coords.longitude });
      } catch {
        // The alert has gone; the place is a bonus.
      }
    })();
  }, [job]);

  async function takeBack() {
    if (!id) return;
    const r = await ask('emergency_mistake', { p_id: id });
    if (r.ok) setMistake(true);
  }

  const status = state === 'sending' ? w.emSending : state === 'sent' ? w.emSent : w.emNotSent;

  const tone = mistake || state === 'sent' ? 'ok' : state === 'failed' ? 'bad' : 'wait';

  const leave = () => (router.canGoBack() ? router.back() : router.replace(pro ? '/pro' : '/jobs'));
  // Red at the top while it is an emergency; calm once it was taken back (A155, the approved mocks).
  const red = !mistake;

  return (
    <View style={{ flex: 1, backgroundColor: colour.white }}>
      <StatusBar style={red ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[s.top, { paddingTop: insets.top + 14 }, !red && s.topCalm]}>
          <View style={s.head}>
            <DuoIcon name="shield" size={30} ink={red ? colour.white : colour.brick} accent={red ? colour.brickTint : colour.softBrick} />
            <Text style={[s.title, !red && { color: colour.ink }]} accessibilityRole="header">
              {w.emTitle}
            </Text>
          </View>
          {/* Whether Pechkas has been told, said first and plainly. */}
          <View style={[s.status, red ? s.statusOnRed : s.statusOk, tone === 'bad' && s.statusBad]} accessibilityRole="alert">
            <View style={[s.statusIcon, tone === 'ok' ? (red ? s.statusIconWhite : s.statusIconOk) : tone === 'bad' ? s.statusIconBad : null]}>
              {tone === 'wait' ? (
                <ScrewSpinner size={24} label={w.emSending} />
              ) : (
                <Icon name={tone === 'ok' ? 'check' : 'alert'} size={20} color={tone === 'ok' && red ? colour.green : colour.white} strokeWidth={2.8} />
              )}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[s.statusText, red ? { color: colour.white } : { color: colour.green }, tone === 'bad' && { color: colour.brick }]}>{mistake ? w.emMistakeDone : status}</Text>
              {state === 'failed' && why ? <Text style={s.why}>{why}</Text> : null}
            </View>
          </View>
        </View>

        <View style={s.body}>
          <Text style={s.lead} accessibilityRole="header">
            {w.emCallFirst.replace(/:$/, '')}
          </Text>
          <EmergencyTiles label={(k) => w[k]} />
          {mistake ? null : (
            <RowCard>
              <DuoRow icon="support" label="Write to Pechkas Support" value="It answers here, in the app" onPress={() => toOffice(job)} last />
            </RowCard>
          )}
        </View>
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        {state === 'sent' && !mistake ? <BigButton grey label={w.emMistake} onPress={takeBack} /> : null}
        {mistake ? <BigButton label={pro ? 'Back to my work' : 'Back to my job'} onPress={leave} /> : (
          <Press onPress={leave} accessibilityRole="button" sink={0.95} style={s.backLink}>
            <Text style={s.backText}>{w.back}</Text>
          </Press>
        )}
      </View>
      <SystemBars bg={red ? colour.brick : colour.white} bottom={false} />
      <SystemBars bg={colour.white} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 18, paddingBottom: 18, gap: 14, backgroundColor: colour.brick },
  topCalm: { backgroundColor: colour.canvas },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: font.display, fontSize: 27, color: colour.white },
  status: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18 },
  statusOnRed: { backgroundColor: 'rgba(255,255,255,0.14)' },
  statusOk: { backgroundColor: colour.greenSoft },
  statusBad: { backgroundColor: colour.softBrick },
  statusIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  statusIconWhite: { backgroundColor: colour.white },
  statusIconOk: { backgroundColor: colour.green },
  statusIconBad: { backgroundColor: colour.brick },
  statusText: { fontFamily: font.bodySemi, fontSize: 14.5, lineHeight: 20 },
  why: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.brick },
  body: { paddingHorizontal: 16, paddingTop: 18, gap: 14 },
  lead: { fontFamily: font.display, fontSize: 18, lineHeight: 24, color: colour.ink, paddingHorizontal: 2 },
  foot: { paddingHorizontal: 16, paddingTop: 10, gap: 4, backgroundColor: colour.white },
  backLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.ink, textDecorationLine: 'underline' },
});
