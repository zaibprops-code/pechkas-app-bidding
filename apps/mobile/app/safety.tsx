import { useState } from 'react';
import { router } from 'expo-router';
import { useAccount } from '../src/account';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Notice, Screen } from '../src/components/ui';
import { DuoIcon, type DuoName } from '../src/components/DuoIcon';
import { DuoRow, RowCard } from '../src/components/Rows';
import { EmergencyTiles } from '../src/components/EmergencyTiles';
import { toOffice } from '../src/office';
import { noModeYet, SUPPORT_AFTER_SETUP } from '../src/side';
import { useProWords } from '../src/words';
import { colour, font, shadow } from '../src/theme';

/**
 * Safety, from the menu — and open to people not signed in, and never
 * covered by the office's pause, because it is where somebody in trouble
 * comes. Laid out as Help and Settings are: the four emergency numbers as
 * big tiles, two by two, each one tap from ringing; the Pechkas office as a
 * row; then what Pechkas does to keep a visit safe, each with a two-tone
 * icon. Every line is something the app really does. The numbers come
 * from src/emergency.ts, which the owner confirmed; never type one here.
 * The words are safety advice: change the look, never soften a line.
 */
export default function Safety() {
  const { w } = useProWords();
  const { session, account } = useAccount();
  const [wait, setWait] = useState(0);
  const call = (n: string) => Linking.openURL(`tel:${n}`);

  return (
    <Screen hero={{ title: 'Safety', sub: 'If anyone is in danger, call these first.', back: true }}>
      {wait ? <Notice key={wait} text={SUPPORT_AFTER_SETUP} /> : null}
      <EmergencyTiles label={(k) => w[k]} />

      <RowCard>
        {/* Signed out, there is nobody for the office to answer: the row is for an account. */}
        <DuoRow icon="support" label="Message Support" value="Pechkas Support answers here, in the app" onPress={() => (!session ? router.push('/start') : noModeYet(account) ? setWait((n) => n + 1) : toOffice())} last />
      </RowCard>

      <Text style={s.h2} accessibilityRole="header">
        How Pechkas keeps a visit safe
      </Text>
      <View style={s.card}>
        <Line icon="shield" text="Every technician has his number checked and his photo on record, and you confirm it is him at your door. His first jobs are checked by the customers who book them, and risky work opens to him only after another technician has checked his work." />
        <Line icon="lock" text="A start code proves the right person came. Give it to him at the door, once you have seen him, never on the phone." />
        <Line icon="share" text="You can send his name to your family on WhatsApp the moment he is on his way." />
        <Line icon="chat" text="Pechkas Support can read the chat in the app, so there is a record if anything goes wrong." />
        <Line icon="bell" text="During every job there is an Emergency button. It tells Pechkas Support first, then shows these numbers." last />
      </View>
    </Screen>
  );
}

function Line({ icon, text, last = false }: { icon: DuoName; text: string; last?: boolean }) {
  return (
    <View style={[s.line, !last && s.rule]}>
      <View style={s.soft}>
        <DuoIcon name={icon} size={22} />
      </View>
      <Text style={s.text}>{text}</Text>
    </View>
  );
}

const SHADOW = shadow.card;

const s = StyleSheet.create({
  h2: { fontFamily: font.display, fontSize: 19, color: colour.ink, paddingHorizontal: 4, marginTop: 4, marginBottom: -6 },
  card: { borderRadius: 24, backgroundColor: colour.white, paddingHorizontal: 16, boxShadow: SHADOW },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingVertical: 14 },
  rule: { borderBottomWidth: 1, borderBottomColor: colour.rule },
  soft: { width: 42, height: 42, borderRadius: 14, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, fontFamily: font.body, fontSize: 15, lineHeight: 21, color: colour.inkSoft, paddingTop: 1 },
});
