import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { rupees } from '@pechkas/shared';
import { HelpTop } from '../../src/components/HelpParts';
import { DuoIcon } from '../../src/components/DuoIcon';
import { Icon } from '../../src/components/Icon';
import { Stars } from '../../src/components/Stars';
import { useToast } from '../../src/components/Toast';
import { Button, Loading, Notice, SystemBars } from '../../src/components/ui';
import { leftText } from '../../src/customer/offertime';
import { Face, identityWords, type IdentityLine } from '../../src/customer/Face';
import { done } from '../../src/message';
import { ask, supabase } from '../../src/supabase';
import { colour, font, radius, shadow } from '../../src/theme';

/**
 * One technician, opened from his offer before she chooses — a page of its
 * own (the owner's choice: a profile is a page, as every big app has it,
 * never a sheet). What public.offer_profile() gives and nothing more: first
 * name, years, trades, what is truly known of who he is, his photo, the
 * trades he is new in, jobs done, his rating ("New" until there are enough)
 * and the last things customers wrote, without their names. Never his
 * surname or number: those come only once he is chosen.
 *
 * His photo and name on the yellow top; one white strip of three numbers;
 * what Pechkas knows; what customers wrote; and at the foot his price with
 * **Choose …**, the same choose_offer() as the offer card, with no second
 * step (A117).
 */

type Profile = {
  first_name: string;
  years: number;
  trades: string[];
  checked_since: string | null;
  new_in?: string[];
  photo?: string | null;
  identity?: IdentityLine;
  rating: number | null;
  rating_count: number;
  jobs_done: number;
  done_for_you: number;
  words: { stars: number; words: string; at: string; trade: string | null }[];
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600 * 1000);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export default function TechnicianProfile() {
  const { offer, price, chosen, ends, ahead } = useLocalSearchParams<{ offer: string; job?: string; price?: string; chosen?: string; ends?: string; ahead?: string }>();
  const insets = useSafeAreaInsets();
  const narrow = useWindowDimensions().width < 360;
  const toast = useToast();
  const [p, setP] = useState<Profile | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const paisa = Number(price) || 0;
  // A176: the offer keeps counting while she reads about him. `ends` is when it runs out and
  // `ahead` how far this phone's clock is ahead of the database's, both handed over by his card.
  const endsAt = ends ? new Date(ends).getTime() : NaN;
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (!Number.isFinite(endsAt) || chosen) return;
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endsAt, chosen]);
  const left = Number.isFinite(endsAt) ? endsAt - (clock - (Number(ahead) || 0)) : null;
  const ranOut = left !== null && left <= 0;

  useEffect(() => {
    let alive = true;
    // It answers with the profile itself, or nothing for anybody it is not for.
    supabase?.rpc('offer_profile', { p_offer: offer }).then(({ data, error }) => {
      if (!alive) return;
      if (data) setP(data as Profile);
      else setTrouble(error ? 'No connection. Check your signal and try again.' : 'This offer is no longer open.');
    });
    return () => {
      alive = false;
    };
  }, [offer]);

  async function choose() {
    if (!p) return;
    setBusy(true);
    setMsg(null);
    const r = await ask('choose_offer', { p_offer: offer });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    toast.show(done(`${p.first_name} gets your address and number, and you get his.`, `${p.first_name} is coming`));
    router.back();
  }

  if (!p && !trouble) return <Loading />;

  const knows = p
    ? [
        identityWords(p.identity),
        ...(p.photo ? ['His photo: you confirm it is him at your door'] : []),
        ...(p.new_in?.length ? [`New on Pechkas in ${p.new_in.join(', ')}: his first jobs there are checked by the customers who book them`] : []),
      ]
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <HelpTop pro={false} title="Technician">
          {p ? (
            <View style={s.who}>
              <View style={s.ring}>
                <Face path={p.photo} name={p.first_name} size={narrow ? 72 : 84} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={[s.name, narrow && s.nameNarrow]} accessibilityRole="header">
                  {p.first_name}
                </Text>
                <Text style={s.since}>
                  {p.years} {p.years === 1 ? 'year' : 'years'} in the trade
                </Text>
                {p.checked_since ? <Text style={s.since}>On Pechkas since {monthOf(p.checked_since)}</Text> : null}
                <View style={s.chip}>
                  <DuoIcon name="briefcase" size={16} />
                  <Text style={s.chipText} numberOfLines={1}>
                    {p.trades.join(' · ')}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
          <View style={{ height: 40 }} />
        </HelpTop>

        {!p ? (
          <View style={s.body}>
            <Notice text={trouble} inline />
          </View>
        ) : (
          <>
            {/* Three figures, from the database's own counts — "New" until there are enough ratings. */}
            <View style={s.strip}>
              <View style={s.cell}>
                <DuoIcon name="star" size={22} />
                <Text style={s.figure}>{p.rating !== null ? Number(p.rating).toFixed(1) : 'New'}</Text>
                <Text style={s.cellLabel}>{p.rating !== null ? `${p.rating_count} ${p.rating_count === 1 ? 'rating' : 'ratings'}` : 'not rated yet'}</Text>
              </View>
              <View style={[s.cell, s.cellRule]}>
                <DuoIcon name="jobs" size={22} />
                <Text style={s.figure}>{p.jobs_done}</Text>
                <Text style={s.cellLabel}>{p.jobs_done === 1 ? 'job done' : 'jobs done'}</Text>
              </View>
              <View style={[s.cell, s.cellRule]}>
                <DuoIcon name="medal" size={22} />
                <Text style={s.figure}>{p.years}</Text>
                <Text style={s.cellLabel}>{p.years === 1 ? 'year' : 'years'} in the trade</Text>
              </View>
            </View>

            <View style={s.body}>
              {p.done_for_you > 0 ? (
                <View style={s.before}>
                  <DuoIcon name="star" size={20} />
                  <Text style={s.beforeText}>
                    He has done {p.done_for_you} {p.done_for_you === 1 ? 'job' : 'jobs'} for you before.
                  </Text>
                </View>
              ) : null}

              <Text style={s.section}>What Pechkas knows</Text>
              <View style={s.card}>
                {knows.map((label, i) => (
                  <View key={label} style={[s.check, i > 0 && s.rule]}>
                    <View style={s.tick}>
                      <Icon name="check" size={14} color={colour.white} strokeWidth={3} />
                    </View>
                    <Text style={s.line}>{label}</Text>
                  </View>
                ))}
              </View>

              <Text style={s.section}>What customers wrote</Text>
              {p.words.length ? (
                p.words.map((w, i) => (
                  <View key={i} style={s.quote}>
                    <Stars value={w.stars} size={14} />
                    <Text style={s.quoteText}>“{w.words}”</Text>
                    <Text style={s.quoteMeta}>{[w.trade, monthOf(w.at)].filter(Boolean).join(' · ')}</Text>
                  </View>
                ))
              ) : (
                <View style={s.card}>
                  <Text style={[s.line, { padding: 16 }]}>Nobody has written about him yet.</Text>
                </View>
              )}
              <Text style={s.quiet}>Customers’ names are never shown.</Text>
            </View>
          </>
        )}
      </ScrollView>

      {/* Opened from his card once she has chosen him (A151): his profile only, nothing to choose. */}
      {p && !chosen ? (
        <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <Notice text={msg} />
          {ranOut ? (
            <Text style={s.ranOut} accessibilityRole="text">
              This offer has run out. If {p.first_name} sends it again, it comes back on your job.
            </Text>
          ) : (
            <Button
              icon="arrowRight"
              label={paisa ? `Choose ${p.first_name} · ${rupees(paisa)}` : `Choose ${p.first_name}`}
              sub={left !== null ? `${leftText(left)} left on this offer` : undefined}
              busy={busy}
              onPress={choose}
            />
          )}
        </View>
      ) : null}
      <SystemBars bg={colour.white} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12 },
  ring: { borderRadius: 999, borderWidth: 4, borderColor: colour.white },
  name: { fontFamily: font.displayBold, fontSize: 28, lineHeight: 32, color: colour.ink },
  nameNarrow: { fontSize: 24, lineHeight: 28 },
  since: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.onYellow },
  chip: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, height: 30, paddingHorizontal: 11, borderRadius: radius.pill, backgroundColor: colour.white, maxWidth: '100%' },
  chipText: { fontFamily: font.bodySemi, fontSize: 13, color: colour.ink, flexShrink: 1 },
  strip: { flexDirection: 'row', marginTop: -40, marginHorizontal: 14, borderRadius: 22, backgroundColor: colour.white, boxShadow: '0px 6px 18px rgba(20, 23, 26, 0.10)' },
  cell: { flex: 1, minHeight: 96, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 4 },
  cellRule: { borderLeftWidth: 1, borderLeftColor: colour.rule },
  figure: { fontFamily: font.displayBold, fontSize: 22, color: colour.ink, fontVariant: ['tabular-nums'] },
  cellLabel: { fontFamily: font.bodyMedium, fontSize: 12.5, color: colour.steel, textAlign: 'center' },
  body: { paddingHorizontal: 14, paddingTop: 16, gap: 10 },
  before: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 20, backgroundColor: colour.softYellow },
  beforeText: { flex: 1, fontFamily: font.bodySemi, fontSize: 14.5, color: colour.ink },
  section: { fontFamily: font.display, fontSize: 13, color: colour.steel, marginTop: 6, marginHorizontal: 6 },
  card: { borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card, overflow: 'hidden' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  rule: { borderTopWidth: 1, borderTopColor: colour.rule },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: colour.green, alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, fontFamily: font.body, fontSize: 14.5, lineHeight: 21, color: colour.inkSoft },
  quote: { gap: 6, padding: 16, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card },
  quoteText: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 22, color: colour.ink },
  quoteMeta: { fontFamily: font.bodyMedium, fontSize: 12.5, color: colour.steel },
  quiet: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel, textAlign: 'center', marginTop: 4 },
  ranOut: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 21, color: colour.steel, textAlign: 'center', paddingVertical: 12 },
  foot: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: colour.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0px -4px 16px rgba(20, 23, 26, 0.06)' },
});
