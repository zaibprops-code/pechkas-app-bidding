import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WORK_THINGS } from '@pechkas/shared/src/work';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { Rise, useRises } from '../../src/components/Rise';
import { ScrewSpinner } from '../../src/components/ScrewSpinner';
import { WorkArt } from '../../src/components/WorkArt';
import { SystemBars } from '../../src/components/ui';
import { YellowTop } from '../../src/components/YellowTop';
import { useLists } from '../../src/lists';
import { openTrade } from '../../src/pick';
import { loadDraft } from '../../src/post/draft';
import { colour, font, shadow } from '../../src/theme';

/**
 * Every kind of work on one page (the owner's choice: pages of their own,
 * never a list in a sheet). Post a job's **Change** — and its "Choose what
 * needs fixing" when nothing is chosen — open the job pages with `pick`; this
 * is where "Another kind of work" leads. The same search as home on top, then
 * every kind of work with what it covers, the one chosen now marked. A tap
 * opens that kind of work's page, and the job tapped there goes back to the
 * form that is already open (src/pick.ts).
 */
export default function AllWork() {
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const insets = useSafeAreaInsets();
  const lists = useLists();
  const narrow = useWindowDimensions().width < 360;
  const [now, setNow] = useState<string | null>(null);
  const trades = lists?.trades ?? [];
  const rises = useRises(lists ? trades.length + 1 : 0, lists ? 'all-work' : null, 30);

  // The kind of work the form has now, so she can see which one she is changing.
  useEffect(() => {
    if (pick) void loadDraft().then((d) => setNow(d?.trade ?? null));
  }, [pick]);

  return (
    <View style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        <YellowTop after={pick ? <Text style={s.bar}>Change the job</Text> : undefined}>
          <Text style={[s.title, narrow && s.titleNarrow]} accessibilityRole="header">
            What needs fixing?
          </Text>
          <Press onPress={() => router.push({ pathname: '/find', params: pick ? { pick: '1' } : {} })} accessibilityRole="search" accessibilityLabel="Search for the job" sink={0.98} style={s.search}>
            <Icon name="search" size={20} color={colour.ink} strokeWidth={2.2} />
            <Text style={s.searchText}>What do you see?</Text>
          </Press>
        </YellowTop>

        {!lists ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <ScrewSpinner size={32} label="Loading the kinds of work" />
          </View>
        ) : (
          <View style={s.list}>
            <Rise v={rises[0]}>
              <Text style={s.label}>Every kind of work</Text>
            </Rise>
            {trades.map((t, i) => {
              const chosen = t.slug === now;
              return (
                <Rise key={t.slug} v={rises[i + 1]}>
                  <Press onPress={() => openTrade(pick, t.slug)} accessibilityRole="button" accessibilityLabel={`${t.name}${chosen ? ', chosen now' : ''}. ${WORK_THINGS[t.slug] ?? ''}`} sink={0.98} style={[s.card, chosen && s.cardOn]}>
                    <View style={s.art}>
                      <WorkArt art={t.slug} size={narrow ? 34 : 38} picture={narrow ? 50 : 56} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={s.name}>{t.name}</Text>
                      {WORK_THINGS[t.slug] ? <Text style={s.things}>{WORK_THINGS[t.slug]}</Text> : null}
                      {chosen ? <Text style={s.now}>Chosen now</Text> : null}
                    </View>
                    <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
                  </Press>
                </Rise>
              );
            })}
          </View>
        )}
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colour.canvas },
  bar: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  title: { fontFamily: font.display, fontSize: 30, lineHeight: 35, letterSpacing: -0.8, color: colour.ink, paddingLeft: 4 },
  titleNarrow: { fontSize: 25, lineHeight: 30 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, marginTop: 14, paddingHorizontal: 16, borderRadius: 26, backgroundColor: colour.white, boxShadow: shadow.card },
  searchText: { fontFamily: font.bodySemi, fontSize: 15.5, color: colour.steel },
  list: { padding: 16, gap: 10 },
  label: { fontFamily: font.display, fontSize: 15, color: colour.steel, marginBottom: 2, paddingLeft: 4 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, padding: 10, paddingRight: 14, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card, borderWidth: 2, borderColor: colour.white },
  cardOn: { borderColor: colour.yellow },
  art: { width: 60, height: 60, borderRadius: 18, backgroundColor: colour.cream, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: font.display, fontSize: 16, lineHeight: 21, color: colour.ink },
  things: { fontFamily: font.body, fontSize: 13.5, lineHeight: 18, color: colour.steel, marginTop: 1 },
  now: { fontFamily: font.display, fontSize: 12.5, color: colour.green, marginTop: 3 },
});
