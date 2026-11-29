import { Image, Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Press } from '../components/Press';
import { EMERGENCY_NUMBERS } from '../emergency';
import { colour, font, shadow } from '../theme';
import { useProWords } from '../words';

/**
 * Posted from 9pm to 7am, a job goes out at 7am (A149). Somebody posting at night
 * may have water pouring or sparks, so the price step shows what to do now, in
 * pictures a person who cannot read still understands (a hand closing the main
 * water valve, a hand switching off the main switch), and the two numbers that
 * help at night. The numbers come only from src/emergency.ts, which the owner
 * confirmed; a tap rings them.
 */
const PICTURES = [
  { image: require('../../assets/night/night-valve.webp'), text: 'Close the main water valve' },
  { image: require('../../assets/night/night-switch.webp'), text: 'Switch off the main switch' },
];
const NUMBERS = EMERGENCY_NUMBERS.filter((e) => e.key === 'emRescue' || e.key === 'emFire');

export function NightCard() {
  const narrow = useWindowDimensions().width < 360;
  const { w } = useProWords();
  return (
    <View style={s.card}>
      <Text style={s.head}>Water or power emergency now?</Text>
      <View style={s.row}>
        {PICTURES.map((p) => (
          <View key={p.text} style={s.tile} accessible accessibilityLabel={p.text}>
            <Image source={p.image} style={{ width: narrow ? 72 : 84, height: narrow ? 72 : 84 }} resizeMode="contain" />
            <Text style={s.tileText}>{p.text}</Text>
          </View>
        ))}
      </View>
      <View style={s.row}>
        {NUMBERS.map((e) => (
          <Press
            key={e.key}
            onPress={() => Linking.openURL(`tel:${e.number}`)}
            accessibilityRole="button"
            accessibilityLabel={`Call ${w[e.key]}, ${e.number.split('').join(' ')}`}
            sink={0.96}
            style={s.call}
          >
            <Text style={s.number}>{e.number}</Text>
            <Text style={s.service} numberOfLines={1}>
              {w[e.key]}
            </Text>
          </Press>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colour.white, borderRadius: 22, padding: 14, gap: 10, boxShadow: shadow.card },
  head: { fontFamily: font.displayBold, fontSize: 16, lineHeight: 21, color: colour.brick },
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 16, backgroundColor: colour.canvas },
  tileText: { fontFamily: font.bodySemi, fontSize: 13, lineHeight: 17, color: colour.ink, textAlign: 'center' },
  call: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, backgroundColor: colour.softBrick },
  number: { fontFamily: font.display, fontSize: 22, lineHeight: 28, color: colour.brick },
  service: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 19, color: colour.brick, flexShrink: 1 },
});
