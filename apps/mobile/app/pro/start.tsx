import { Image, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { Loading, SystemBars } from '../../src/components/ui';
import { BigButton } from '../../src/pro/Form';
import { useAccount } from '../../src/account';
import { useProWords } from '../../src/words';
import { colour, font } from '../../src/theme';

/**
 * Before the application: inDrive's "Get income with us" (A153). What
 * Pechkas offers a technician in three true lines, one row that starts the
 * application, and the way back to customer mode. Reached from "I am a
 * technician" (an account with no mode yet) and from switching to technician
 * mode without an application on record.
 */
export default function ProStart() {
  const { ready, session, account } = useAccount();
  const { w } = useProWords();
  const insets = useSafeAreaInsets();
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  if (account?.pro) return <Redirect href="/pro" />;

  const toCustomer = () => (account?.role ? router.replace('/') : router.replace({ pathname: '/welcome', params: { as: 'customer' } }));
  const back = () => (router.canGoBack() ? router.back() : account?.role ? router.replace('/') : router.replace('/choose'));

  return (
    <View style={[s.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18 }]}>
      <StatusBar style="dark" />
      <Press onPress={back} accessibilityRole="button" accessibilityLabel="Back" sink={0.9} style={s.back}>
        <Icon name="arrowLeft" size={24} color={colour.ink} />
      </Press>
      <View style={s.body}>
        <View style={s.card}>
          <Text style={s.title} accessibilityRole="header">
            {w.startTitle}
          </Text>
          <Line icon="pin" text={w.startNear} />
          <Line icon="wallet" text={w.startPrice} />
          <Line icon="check" text={w.startFree} />
        </View>
        <Press onPress={() => router.push('/pro/apply')} accessibilityRole="button" accessibilityLabel={w.startRow} sink={0.98} style={s.row}>
          <Image source={require('../../assets/choose/technician.webp')} style={s.picture} resizeMode="cover" accessible={false} />
          <Text style={s.rowText}>{w.startRow}</Text>
          <Icon name="chevronRight" size={20} color={colour.steel} />
        </Press>
      </View>
      <View style={{ paddingHorizontal: 16 }}>
        <BigButton grey label={w.toCustomer} onPress={toCustomer} />
      </View>
      <SystemBars bg={colour.white} />
    </View>
  );
}

function Line({ icon, text }: { icon: 'pin' | 'wallet' | 'check'; text: string }) {
  return (
    <View style={s.line}>
      <Icon name={icon} size={20} color={colour.ink} />
      <Text style={s.lineText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colour.white },
  back: { width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 10, gap: 12 },
  card: { borderRadius: 20, backgroundColor: colour.softYellow, padding: 18, gap: 10 },
  title: { fontFamily: font.display, fontSize: 22, color: colour.ink, marginBottom: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lineText: { flex: 1, fontFamily: font.bodySemi, fontSize: 15, color: colour.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colour.canvas },
  picture: { width: 72, height: 56, borderRadius: 12 },
  rowText: { flex: 1, fontFamily: font.displayBold, fontSize: 17, color: colour.ink },
});
