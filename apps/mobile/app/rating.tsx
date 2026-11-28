import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HelpTop } from '../src/components/HelpParts';
import { DuoIcon } from '../src/components/DuoIcon';
import { Stars } from '../src/components/Stars';
import { Loading, SystemBars, useScrollEnd } from '../src/components/ui';
import { supabase } from '../src/supabase';
import { colour, font, shadow } from '../src/theme';

/**
 * A technician's rating, on a page of its own (the owner's choice: a list
 * that grows is a page, never a sheet). From my_ratings(): his average, from
 * how many customers, and the words they wrote — revealed ones only, never
 * who wrote them. "New" until rating_min_count customers have rated him, and
 * then the page says how many it needs; nothing is rounded up or estimated.
 */

type Ratings = { rating: number | null; count: number; jobs_done: number; needed: number; words: { stars: number; words: string; at: string; trade: string | null }[] };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600 * 1000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export default function YourRating() {
  const end = useScrollEnd(28);
  const [r, setR] = useState<Ratings | null>(null);

  useFocusEffect(
    useCallback(() => {
      void supabase?.rpc('my_ratings', { p_limit: 50 }).then(({ data }) => data && setR(data as Ratings));
    }, []),
  );

  if (!r) return <Loading />;
  const rated = r.rating !== null;

  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: end }}>
        <HelpTop pro title="Your rating">
          <View style={s.head}>
            <Text style={s.big}>{rated ? Number(r.rating).toFixed(1) : 'New'}</Text>
            <View style={{ flex: 1, gap: 6 }}>
              {rated ? <Stars value={Math.round(Number(r.rating))} size={20} dark /> : null}
              <Text style={s.from}>
                {rated
                  ? `From ${r.count} ${r.count === 1 ? 'customer' : 'customers'} · ${r.jobs_done} ${r.jobs_done === 1 ? 'job' : 'jobs'} done`
                  : `A rating shows once ${r.needed} customers have rated you. You have ${r.count}.`}
              </Text>
            </View>
          </View>
        </HelpTop>

        <View style={s.body}>
          <Text style={s.section}>What customers wrote</Text>
          {r.words.length ? (
            r.words.map((w, i) => (
              <View key={`${w.at}-${i}`} style={s.quote}>
                <Stars value={w.stars} size={14} />
                <Text style={s.quoteText}>“{w.words}”</Text>
                <Text style={s.meta}>{[w.trade, day(w.at)].filter(Boolean).join(' · ')}</Text>
              </View>
            ))
          ) : (
            <View style={s.quote}>
              <Text style={s.quoteText}>No customer has written anything yet.</Text>
            </View>
          )}
          <View style={s.note}>
            <DuoIcon name="shield" size={22} />
            <Text style={s.noteText}>Customers choosing you see these words too, never who wrote them. Words show once you have both rated, or after 48 hours.</Text>
          </View>
        </View>
      </ScrollView>
      <SystemBars bg={colour.canvas} top={false} />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10 },
  big: { fontFamily: font.displayBold, fontSize: 52, lineHeight: 58, color: colour.white, fontVariant: ['tabular-nums'] },
  from: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 19, color: '#cfe3de' },
  body: { paddingHorizontal: 14, paddingTop: 16, gap: 10 },
  section: { fontFamily: font.display, fontSize: 13, color: colour.steel, marginHorizontal: 6 },
  quote: { gap: 6, padding: 16, borderRadius: 22, backgroundColor: colour.white, boxShadow: shadow.card },
  quoteText: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 22, color: colour.ink },
  meta: { fontFamily: font.bodyMedium, fontSize: 12.5, color: colour.steel },
  note: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, backgroundColor: colour.greenSoft, marginTop: 4 },
  noteText: { flex: 1, fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.ink },
});
