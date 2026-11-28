import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DuoIcon } from '../../src/components/DuoIcon';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { AttachSheet, ChatBar, useAttachments } from '../../src/components/SupportComposer';
import { Loading } from '../../src/components/ui';
import { RemoteMedia, type StoredMedia } from '../../src/post/RemoteMedia';
import { useAccount } from '../../src/account';
import { ask, supabase } from '../../src/supabase';
import { colour, font } from '../../src/theme';

/**
 * One conversation with Pechkas Support, as a messenger (A141): the person's
 * messages on the right in yellow, Support's on the left in white, each with
 * its photos, voice note or video; the bar at the foot has the clip, the
 * words and the microphone or send. While open it asks again every ten
 * seconds; a notification says when Support answers, never what. Once
 * Support closes it, the bar becomes a line pointing to a new message.
 */

type ThreadMessage = { mine: boolean; kind: string; body: string | null; media: StoredMedia[]; at: string };
type Thread = { id: string; job_id: string | null; ref: string | null; title: string | null; trade: string | null; kind: string; open: boolean; can_reply: boolean; messages: ThreadMessage[] };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "28 Nov, 3:40pm", on Pakistan's clock. */
function stamp(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 5 * 3600 * 1000);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${h % 12 || 12}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}

export default function Conversation() {
  const { ready, session } = useAccount();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [thread, setThread] = useState<Thread | null | undefined>(undefined);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);
  const a = useAttachments(session?.user.id ?? null, setProblem);
  const count = thread?.messages.length ?? 0;

  const load = useCallback(async () => {
    if (!supabase || !id) return;
    const { data, error } = await supabase.rpc('support_thread', { p_id: id });
    if (!error) setThread((data as Thread) ?? null);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 10000);
      return () => clearInterval(t);
    }, [load]),
  );

  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 60);
  }, [count]);

  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  if (thread === undefined) return <Loading />;

  async function send() {
    setBusy(true);
    setProblem(null);
    const r = await ask('support_reply', { p_id: id, p_text: text.trim() || null, p_media: a.media() });
    setBusy(false);
    if (!r.ok) return setProblem(r.why);
    setText('');
    a.clear();
    load();
  }

  const about = thread ? (thread.ref ? [thread.trade, thread.ref].filter(Boolean).join(' · ') : 'Not about a job') : '';

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colour.canvas }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <View style={[s.top, { paddingTop: insets.top + 10 }]}>
        <Press onPress={() => (router.canGoBack() ? router.back() : router.replace('/office'))} accessibilityRole="button" accessibilityLabel="Back" sink={0.9} style={s.back}>
          <Icon name="arrowLeft" size={20} color={colour.ink} strokeWidth={2.2} />
        </Press>
        <View style={s.avatar}>
          <DuoIcon name="support" size={22} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.title} accessibilityRole="header" numberOfLines={1}>
            Pechkas Support
          </Text>
          <Text style={s.sub} numberOfLines={1}>
            {about}
          </Text>
        </View>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={s.noteCard}>
          <DuoIcon name="bell" size={18} />
          <Text style={s.noteText}>Pechkas Support answers here. You get a notification when it does.</Text>
        </View>
        {thread === null ? <Text style={s.gone}>This conversation is not on this account.</Text> : null}
        {thread?.messages.map((m, i) => (
          <View key={`${m.at}-${i}`} style={{ gap: 4, alignItems: m.mine ? 'flex-end' : 'flex-start' }}>
            {!m.mine ? <Text style={s.who}>Pechkas Support</Text> : null}
            <View style={[s.bubble, m.mine ? s.mine : s.theirs]}>
              {m.kind === 'emergency' ? <Text style={s.body}>You pressed Emergency.</Text> : null}
              {m.media?.length ? (
                <RemoteMedia items={m.media.map((x) => ({ ...x, seconds: x.seconds ?? null }))} voiceLabel="Voice note" videoLabel="Video" photoSize={148} />
              ) : null}
              {m.body ? <Text style={s.body}>{m.body}</Text> : null}
              <Text style={s.time}>{stamp(m.at)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {thread?.can_reply ? (
        <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {problem ? (
            <Text style={s.error} accessibilityRole="alert">
              {problem}
            </Text>
          ) : null}
          <ChatBar a={a} text={text} setText={setText} busy={busy} onSend={send} />
        </View>
      ) : thread ? (
        <View style={[s.bar, s.closed, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Text style={s.closedText}>Pechkas Support has closed this conversation.</Text>
          <Press onPress={() => router.push(thread.job_id ? { pathname: '/office/write', params: { job: thread.job_id } } : '/office/write')} accessibilityRole="button" sink={0.97} style={s.newMsg}>
            <Text style={s.newMsgText}>Write a new message</Text>
          </Press>
        </View>
      ) : null}
      <AttachSheet a={a} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingBottom: 12, backgroundColor: colour.white, borderBottomWidth: 1, borderBottomColor: colour.rule },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colour.softYellow, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  sub: { fontFamily: font.bodySemi, fontSize: 12.5, color: colour.steel },
  noteCard: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center', maxWidth: 360, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: colour.softYellow, marginBottom: 4 },
  noteText: { flexShrink: 1, fontFamily: font.body, fontSize: 13, lineHeight: 18, color: colour.inkSoft },
  gone: { fontFamily: font.body, fontSize: 14, color: colour.steel, textAlign: 'center' },
  who: { fontFamily: font.display, fontSize: 12.5, color: colour.steel, marginLeft: 4 },
  bubble: { maxWidth: '84%', minWidth: 120, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 20, gap: 6 },
  mine: { backgroundColor: colour.yellow, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colour.white, borderBottomLeftRadius: 6, boxShadow: '0px 1px 4px rgba(20, 23, 26, 0.06)' },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: colour.ink },
  time: { fontFamily: font.body, fontSize: 11, color: colour.inkSoft, alignSelf: 'flex-end' },
  bar: { paddingHorizontal: 12, paddingTop: 10, gap: 6, backgroundColor: colour.white, borderTopWidth: 1, borderTopColor: colour.rule },
  closed: { alignItems: 'center', gap: 10, paddingTop: 14 },
  closedText: { fontFamily: font.body, fontSize: 13.5, color: colour.steel, textAlign: 'center' },
  newMsg: { minHeight: 48, paddingHorizontal: 22, borderRadius: 24, backgroundColor: colour.ink, alignItems: 'center', justifyContent: 'center' },
  newMsgText: { fontFamily: font.display, fontSize: 15, color: colour.white },
  error: { fontFamily: font.bodySemi, fontSize: 13, color: colour.brick },
});
