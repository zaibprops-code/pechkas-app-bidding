import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WORK_ALSO } from '@pechkas/shared/src/work';
import { Press } from '../../src/components/Press';
import { Rise, useRises } from '../../src/components/Rise';
import { ScrewSpinner } from '../../src/components/ScrewSpinner';
import { TradeArt } from '../../src/components/TradeArt';
import { SomethingElse, WideJobCard } from '../../src/components/JobCards';
import { pictureOf, pictureOfArt, topOf, WorkArt } from '../../src/components/WorkArt';
import { SystemBars } from '../../src/components/ui';
import { PricePill, YellowTop } from '../../src/components/YellowTop';
import { useLists, type Lists } from '../../src/lists';
import { chooseJob, openGroup } from '../../src/pick';
import { Icon } from '../../src/components/Icon';
import { pageOf } from '../../src/workGroups';
import { colour, font } from '../../src/theme';

type Job = Lists['job_types'][number];

/**
 * One kind of work (the owner's choice, 24 November 2026), in the new look:
 * the yellow top with the trade's big picture and "What is the problem?".
 * What comes next goes by count (the owner's yes, 3 December 2026; pageOf()
 * in src/workGroups.ts, the numbers in packages/shared/src/work.ts): a kind
 * of work with more than SHORT_WORK_JOBS jobs shows its groups as picture
 * tiles — Taps and sinks, Toilet, Geyser… — and a tap opens that group's own
 * page (app/group.tsx); a shorter one shows its jobs straight away, as the
 * same wide cards a group's page has (WideJobCard), with nothing to choose
 * first. A group of one job is that job's own tile (its picture, name and
 * price) and a tap posts it. A tile says nothing but its name: how many jobs
 * are inside is ours to know, not hers. A job no group names is never
 * hidden: it is a tile of its own, "More jobs". "Something else" is the
 * black tile with the microphone: the trade posted with no job named, for
 * the voice note. A job another trade does but which belongs here in the
 * customer's eyes (WORK_ALSO, or a group's `also`) is shown with its own
 * trade's name and posted as that trade.
 */
export default function Work() {
  const { trade, pick } = useLocalSearchParams<{ trade: string; pick?: string }>();
  const insets = useSafeAreaInsets();
  const lists = useLists();
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const top = topOf(trade);
  const tradeName = (slug: string) => lists?.trades.find((t) => t.slug === slug)?.name ?? slug;
  const jobs = (lists?.job_types ?? []).filter((j) => j.trade === trade);
  const also = (WORK_ALSO[trade] ?? [])
    .map((a) => lists?.job_types.find((j) => j.trade === a.trade && j.name === a.job))
    .filter((j): j is Job => Boolean(j));
  const page = pageOf(jobs, trade, lists?.job_types);
  const groups = page.groups;
  const shown = page.jobs;
  const extra = also.filter((a) => !shown.some((j) => j.id === a.id));
  const count = (groups ? groups.length : shown.length + extra.length) + (pick ? 2 : 1);
  const rises = useRises(lists ? count : 0, lists ? trade : null, 55);
  const post = (t: string, type?: number) => chooseJob(pick, t, type);
  const cell = Math.floor((width - 32 - 10) / 2);

  return (
    <View style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        <YellowTop picture={top}>
          <View style={[s.hero, top ? (narrow ? s.heroTopNarrow : s.heroTop) : null]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[s.title, narrow && s.titleNarrow]} accessibilityRole="header">
                {lists ? tradeName(trade) : ''}
              </Text>
              <Text style={s.ask}>What is the problem?</Text>
            </View>
            {top ? null : <WorkArt art={trade} size={narrow ? 84 : 108} picture={narrow ? 118 : 148} />}
          </View>
        </YellowTop>

        {!lists ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <ScrewSpinner size={32} label="Loading the jobs" />
          </View>
        ) : groups ? (
          <View style={s.grid}>
            {groups.map((g, i) => {
              // A group of one is the job itself: its own picture, name and price, and a tap posts it.
              const one = g.jobs.length === 1 ? g.jobs[0] : null;
              const own = one ? pictureOf(one.trade, one.name) : undefined;
              return (
                <Rise key={g.title} v={rises[i]} style={{ width: cell }}>
                  <Press onPress={() => (one ? post(one.trade, one.id) : openGroup(pick, trade, i))} accessibilityRole="button" accessibilityLabel={one ? one.name : g.title} sink={0.97} style={s.tile}>
                    {own || pictureOfArt(g.art) ? (
                      <View style={s.tilePicture}>
                        <WorkArt art={g.art} source={own} size={48} picture={Math.min(104, cell - 40)} />
                      </View>
                    ) : (
                      <View style={s.tileArt}>
                        <TradeArt trade={g.art} size={48} />
                      </View>
                    )}
                    <View style={{ gap: 6 }}>
                      <Text style={[s.tileTitle, narrow && { fontSize: 15 }]}>{one ? one.name : g.title}</Text>
                      {one ? (
                        <View style={{ flexDirection: 'row' }}>
                          <PricePill paisa={one.list_paisa} />
                        </View>
                      ) : null}
                    </View>
                  </Press>
                </Rise>
              );
            })}
            <Rise v={rises[groups.length]} style={{ width: cell }}>
              <SomethingElse tile onPress={() => post(trade)} />
            </Rise>
            {pick ? (
              <Rise v={rises[groups.length + 1]} style={{ width: '100%' }}>
                <OtherKinds />
              </Rise>
            ) : null}
          </View>
        ) : (
          <View style={s.list}>
            {shown.map((j, i) => (
              <Rise key={j.id} v={rises[i]}>
                <WideJobCard job={j} by={j.trade === trade ? undefined : tradeName(j.trade)} narrow={narrow} onPress={() => post(j.trade, j.id)} />
              </Rise>
            ))}
            {extra.map((j, i) => (
              <Rise key={j.id} v={rises[shown.length + i]}>
                <WideJobCard job={j} by={tradeName(j.trade)} narrow={narrow} onPress={() => post(j.trade, j.id)} />
              </Rise>
            ))}
            <Rise v={rises[shown.length + extra.length]}>
              <SomethingElse onPress={() => post(trade)} />
            </Rise>
            {pick ? (
              <Rise v={rises[shown.length + extra.length + 1]}>
                <OtherKinds />
              </Rise>
            ) : null}
          </View>
        )}
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />

    </View>
  );
}

/** While changing the job: the way to every other kind of work. */
function OtherKinds() {
  return (
    <Press onPress={() => router.push({ pathname: '/work', params: { pick: '1' } })} accessibilityRole="button" sink={0.98} style={s.other}>
      <View style={s.otherIcon}>
        <Icon name="search" size={20} color={colour.ink} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.tileTitle}>Another kind of work</Text>
        <Text style={s.tileSub}>See every kind of work</Text>
      </View>
      <Icon name="chevronRight" size={18} color={colour.steel} strokeWidth={2.2} />
    </Press>
  );
}

const s = StyleSheet.create({
  other: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 12, borderRadius: 22, backgroundColor: colour.white, boxShadow: '0px 2px 10px rgba(20, 23, 26, 0.07)' },
  otherIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: colour.canvas },
  hero: { flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 8, marginTop: -2 },
  // With a wide 3D picture the top is as tall as it was with the picture beside the name.
  heroTop: { minHeight: 170 },
  heroTopNarrow: { minHeight: 150 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 36, letterSpacing: -0.9, color: colour.ink },
  titleNarrow: { fontSize: 26, lineHeight: 30 },
  ask: { fontFamily: font.bodySemi, fontSize: 16, color: colour.onYellow, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 16 },
  // Grows to its row's height, so two tiles side by side are always the same size.
  tile: { flexGrow: 1, minHeight: 150, borderRadius: 22, backgroundColor: colour.white, padding: 14, justifyContent: 'space-between', gap: 10, boxShadow: '0px 2px 10px rgba(20, 23, 26, 0.07)' },
  tilePicture: { alignItems: 'center' },
  tileArt: { width: 62, height: 62, borderRadius: 18, backgroundColor: colour.cream, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontFamily: font.display, fontSize: 16, lineHeight: 20, color: colour.ink },
  tileSub: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel, marginTop: 2 },
  list: { padding: 16, gap: 10 },
});
