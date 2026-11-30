import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { MenuButton } from '../components/Menu';
import { Press } from '../components/Press';
import { Glow } from '../components/YellowTop';
import { colour, font, glow } from '../theme';

/**
 * The technician's own lit green top (A155), as My account has it: the menu
 * or a back button, one big white title, one line under it, and whatever the
 * page puts at its foot (a progress bar). The customer's pages have the
 * yellow top; this is the same shape in the technician's colour.
 */
export function GreenTop({ title, sub, menu = false, children }: { title: string; sub?: string; menu?: boolean; children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View style={[s.top, { paddingTop: insets.top + 8 }]} onLayout={(e) => setSize({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}>
      <StatusBar style="light" />
      {size.w ? <Glow width={size.w} height={size.h} stops={glow.green} id="green-top" /> : null}
      <View style={s.bar}>
        {menu ? (
          <MenuButton />
        ) : (
          <Press onPress={() => (router.canGoBack() ? router.back() : router.replace('/pro'))} accessibilityRole="button" accessibilityLabel="Back" sink={0.9} style={s.back}>
            <Icon name="arrowLeft" size={22} color={colour.ink} strokeWidth={2.2} />
          </Press>
        )}
      </View>
      <Text style={s.title} accessibilityRole="header">
        {title}
      </Text>
      {sub ? <Text style={s.sub}>{sub}</Text> : null}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 18, paddingBottom: 20, backgroundColor: colour.green, overflow: 'hidden' },
  bar: { flexDirection: 'row', marginLeft: -2, marginBottom: 14 },
  back: { width: 46, height: 46, borderRadius: 23, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 27, lineHeight: 33, color: colour.white },
  sub: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: colour.white, opacity: 0.85, marginTop: 4 },
});
