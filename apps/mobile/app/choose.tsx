import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { showMobile } from '@pechkas/shared';
import { AuthScreen } from '../src/components/AuthScreen';
import { Icon } from '../src/components/Icon';
import { Press } from '../src/components/Press';
import { useAccount } from '../src/account';
import type { Mode } from '../src/mode';
import { colour, font } from '../src/theme';

/**
 * The first question after signing in for the first time: how will you use
 * Pechkas? On the sign-in screens' white page (AuthScreen, no picture card),
 * straight after the code — there is no separate "signed in" screen.
 *
 * A145 (the owner, 29 November 2026, after finding the old page confusing:
 * the same house and toolbox drawn twice, small cards, a tick and then a
 * pale button). Two big cards, one under the other, each in its side's
 * colour with a 3D picture that says which is which to somebody who cannot
 * read (the owner's rule: nearly half of the people Pechkas serves cannot):
 * a woman pointing at her overflowing sink, on yellow; a repairman with his
 * toolbox and spanner, on green (assets/choose, never the welcome pages'
 * pictures). The words people use and a round arrow. One tap goes on; a
 * slip is put right on the next screen, which repeats the choice with
 * Change. No back button: going back to the code makes no sense once it has
 * worked. Either side can switch from the menu later (src/mode.ts,
 * public.switch_mode), and the screen says so. Which account this is, and
 * Not you? Sign out, are at the foot.
 */
export default function Choose() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { account, signOut } = useAccount();

  // Already chosen: this screen has nothing to ask.
  if (account?.role) {
    if (account.needs_phone) return <Redirect href="/welcome" />;
    return <Redirect href={account.role === 'pro' ? '/pro' : '/'} />;
  }

  // A technician gives his name once, in the application (A153); a customer gives her first name here.
  const go = (as: Mode) => (as === 'pro' ? router.push('/pro/start') : router.push({ pathname: '/welcome', params: { as, next: next ?? '' } }));
  const who = account?.phone ? showMobile(account.phone) : account?.email ?? null;

  return (
    <AuthScreen
      title="How will you use Pechkas?"
      sub="Pick one. You can switch any time from the menu."
      back={false}
      footer={
        <View style={s.foot}>
          {who ? (
            <Text style={s.who} numberOfLines={1}>
              Signed in as {who}
            </Text>
          ) : null}
          <Press
            onPress={async () => {
              await signOut();
              router.replace('/start');
            }}
            accessibilityRole="button"
            accessibilityLabel="Not you? Sign out"
            sink={0.94}
            style={s.out}
          >
            <Text style={s.outText}>Not you? Sign out</Text>
          </Press>
        </View>
      }
    >
      <Card side="customer" label="I need a repair" line="Post a job and choose who comes." onPress={() => go('customer')} />
      <Card side="pro" label="I am a technician" line="Find jobs near you and make offers." onPress={() => go('pro')} />
    </AuthScreen>
  );
}

const LOOK = {
  customer: { picture: require('../assets/choose/customer.webp'), bg: colour.yellow, title: colour.ink, line: 'rgba(20,23,26,0.72)', disc: colour.ink, arrow: colour.white },
  pro: { picture: require('../assets/choose/technician.webp'), bg: colour.green, title: colour.white, line: 'rgba(255,255,255,0.78)', disc: colour.yellow, arrow: colour.ink },
} as const;

function Card({ side, label, line, onPress }: { side: Mode; label: string; line: string; onPress: () => void }) {
  const look = LOOK[side];
  // On a small phone the words and the arrow shrink a little to keep the left half.
  const narrow = useWindowDimensions().width < 360;
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}. ${line}`} sink={0.97} style={[s.card, { backgroundColor: look.bg }, narrow && s.cardNarrow]}>
      <Image source={look.picture} style={s.picture} resizeMode="cover" accessibilityIgnoresInvertColors />
      <View style={s.words}>
        <Text style={[s.label, { color: look.title }, narrow && s.labelNarrow]}>{label}</Text>
        <Text style={[s.line, { color: look.line }, narrow && s.lineNarrow]}>{line}</Text>
      </View>
      <View style={[s.disc, { backgroundColor: look.disc }]}>
        <Icon name="arrowRight" size={20} color={look.arrow} strokeWidth={2.4} />
      </View>
    </Press>
  );
}

const s = StyleSheet.create({
  // The card has the picture's own shape (both pictures are 1720 x 864), so nobody's head is cut off.
  card: { aspectRatio: 1720 / 864, borderRadius: 26, overflow: 'hidden', padding: 18, justifyContent: 'space-between' },
  // A small phone's card is a little taller than the picture, so the words and the arrow fit.
  cardNarrow: { padding: 14, aspectRatio: undefined, minHeight: 172 },
  // The picture's empty left half carries the words.
  picture: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  words: { width: '46%' },
  label: { fontFamily: font.display, fontSize: 21, lineHeight: 26 },
  labelNarrow: { fontSize: 18, lineHeight: 23 },
  line: { fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 19, marginTop: 4 },
  lineNarrow: { fontSize: 13.5, lineHeight: 18 },
  disc: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 4 },
  who: { fontFamily: font.bodyMedium, fontSize: 14, color: colour.steel, fontVariant: ['tabular-nums'] },
  out: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  outText: { fontFamily: font.display, fontSize: 14, color: colour.ink, textDecorationLine: 'underline' },
});
