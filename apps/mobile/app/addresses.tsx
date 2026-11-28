import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HelpTop } from '../src/components/HelpParts';
import { DuoIcon, type DuoName } from '../src/components/DuoIcon';
import { Press } from '../src/components/Press';
import { useToast } from '../src/components/Toast';
import { SystemBars, useScrollEnd } from '../src/components/ui';
import { done } from '../src/message';
import { forgetPlace, loadPlaces, placeLine, type Place } from '../src/post/places';
import { colour, font, shadow } from '../src/theme';

/**
 * Saved addresses, on a page of their own (the owner's choice: a list you
 * manage is a page, never a sheet). Kept ON THE PHONE ONLY (src/post/places.ts,
 * four at most), so Post a job can fill them in; nothing here goes to Pechkas
 * until a job is posted with it, and signing out forgets them. One card per
 * address — Home, Office, Other, or the last one used — with Forget.
 */

const ICON: Record<string, DuoName> = { Home: 'home', Office: 'briefcase', Other: 'pin' };

export default function Addresses() {
  const end = useScrollEnd(28);
  const toast = useToast();
  const [places, setPlaces] = useState<Place[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      void loadPlaces().then(setPlaces);
    }, []),
  );

  async function forget(p: Place) {
    setPlaces(await forgetPlace(p));
    toast.show(done(`${p.label ?? 'The last address'} is forgotten on this phone.`));
  }

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <HelpTop pro={false}>
          <Text style={s.title} accessibilityRole="header">
            Saved addresses
          </Text>
          <Text style={s.lede}>Kept on this phone only. Signing out forgets them.</Text>
        </HelpTop>

        <View style={s.body}>
          {places === null ? null : places.length ? (
            places.map((p) => (
              <View key={`${p.label}-${p.lat}-${p.lng}`} style={s.card}>
                <View style={s.tile}>
                  <DuoIcon name={ICON[p.label ?? ''] ?? 'clock'} size={24} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={s.label}>{p.label ?? 'Last used'}</Text>
                  <Text style={s.line}>{placeLine(p)}</Text>
                  <Text style={s.sector}>Sector {p.sector}</Text>
                </View>
                <Press onPress={() => void forget(p)} accessibilityRole="button" accessibilityLabel={`Forget ${p.label ?? 'the last used address'}`} sink={0.94} style={s.forget}>
                  <Text style={s.forgetText}>Forget</Text>
                </Press>
              </View>
            ))
          ) : (
            <View style={[s.card, { flexDirection: 'column', alignItems: 'flex-start', gap: 4 }]}>
              <Text style={s.label}>No addresses saved yet</Text>
              <Text style={s.line}>They appear here once you post a job.</Text>
            </View>
          )}

          <View style={s.how}>
            <DuoIcon name="pin" size={22} />
            <Text style={s.howText}>To save an address, choose Home, Office or Other on the Where step when you post a job.</Text>
          </View>
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.6, color: colour.ink, marginTop: 10 },
  lede: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 19, color: colour.onYellow, marginTop: 4 },
  body: { paddingHorizontal: 14, paddingTop: 16, gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  tile: { width: 48, height: 48, borderRadius: 16, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.display, fontSize: 16.5, color: colour.ink },
  line: { fontFamily: font.body, fontSize: 14, lineHeight: 19, color: colour.inkSoft },
  sector: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel },
  forget: { minHeight: 44, minWidth: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colour.softBrick, alignItems: 'center', justifyContent: 'center' },
  forgetText: { fontFamily: font.display, fontSize: 14, color: colour.brick },
  how: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, backgroundColor: colour.greenSoft, marginTop: 4 },
  howText: { flex: 1, fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.ink },
});
