import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pkClock, pkNow } from '@pechkas/shared';
import { Icon } from '../../src/components/Icon';
import { Press } from '../../src/components/Press';
import { Loading } from '../../src/components/ui';
import { DuoIcon } from '../../src/components/DuoIcon';
import { ScrewSpinner } from '../../src/components/ScrewSpinner';
import { useAccount } from '../../src/account';
import { Face } from '../../src/customer/Face';
import { ask, supabase } from '../../src/supabase';
import { fill, useProWords } from '../../src/words';
import { colour, font } from '../../src/theme';

/**
 * The chat on one job, between the customer and the technician she chose — the
 * inDrive way (A151): a messenger's header with who you are talking to and a round
 * call button (the phone's own call, only while the job is on: the other side's
 * number comes from job_chat()); a green note that Pechkas Support can read it;
 * the day, then what happened ("Asad is on his way · 3:31pm") among the messages;
 * your own messages with a tick once sent; and quick replies to tap above the box
 * while it is empty, each sent as it is. Text only, kept as the record. While open
 * it asks again every five seconds; a notification covers the rest. Its words never
 * go on a lock screen.
 */

type Message = { id: number; mine: boolean; body: string; at: string };
type Chat =
  | { ok: true; ref: string; side: 'customer' | 'pro'; can_send: boolean; other_name: string; other_phone?: string | null; trade?: string; on_way_at?: string | null; arrived_at?: string | null; messages: Message[] }
  | { ok: false; why: string };

const CUSTOMER = {
  chatWith: 'Chat with {name}',
  chatEmpty: 'No messages yet. Ask about the gate, parking, or when he will be there.',
  chatPlaceholder: 'Write a message',
  sendMessage: 'Send',
  chatClosed: 'This chat is closed.',
  chatNote: 'Keep talking here. Pechkas Support can read this chat, so there is a record if anything goes wrong. Never share your CNIC.',
  errBody: 'The message is empty or too long.',
  back: 'Back',
  chatRole: 'Your technician · {trade}',
  chatSetOff: '{name} is on his way',
  chatArrived: '{name} has arrived',
  chatToday: 'Today',
  chatCall: 'Call {name}',
  quickReplies: 'Where are you?|The gate is open|Please call when you arrive|I am at home|OK',
};

type Line = { kind: 'msg'; m: Message } | { kind: 'sys'; text: string; at: string } | { kind: 'day'; text: string };

export default function ChatScreen() {
  const { job } = useLocalSearchParams<{ job: string }>();
  const { account } = useAccount();
  const pro = account?.role === 'pro';
  const { w: proWords } = useProWords();
  const w = pro ? proWords : CUSTOMER;
  const insets = useSafeAreaInsets();
  const [chat, setChat] = useState<Chat | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);
  const count = chat?.ok ? chat.messages.length : 0;

  const load = useCallback(async () => {
    if (!supabase || !job) return;
    const { data, error } = await supabase.rpc('job_chat', { p_job: job });
    if (!error && data) setChat(data as Chat);
  }, [job]);

  // Her technician's photo for the header: asked once. Nothing comes back for anybody but the job's customer.
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    if (!supabase || !job || pro) return;
    let live = true;
    supabase.rpc('job_pro_photo', { p_job: job }).then(({ data }) => {
      if (live && typeof data === 'string') setPhoto(data);
    });
    return () => {
      live = false;
    };
  }, [job, pro]);

  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 5000);
      return () => clearInterval(t);
    }, [load]),
  );

  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 50);
  }, [count]);

  async function send(given?: string) {
    const body = (given ?? text).trim();
    if (!body) return;
    setBusy(true);
    setProblem(null);
    const r = await ask('send_message', { p_job: job, p_body: body });
    setBusy(false);
    if (!r.ok) return setProblem(r.field === 'body' && pro ? w.errBody : r.why);
    if (!given) setText('');
    load();
  }

  if (!chat) return <Loading />;
  const name = chat.ok ? chat.other_name : '';
  const phone = chat.ok ? chat.other_phone : null;

  // The messages, with the day and what happened (he set off, he arrived) where they belong.
  const lines: Line[] = [];
  if (chat.ok) {
    const events: { text: string; at: string }[] = [];
    if (chat.on_way_at) events.push({ text: fill(w.chatSetOff, { name }), at: chat.on_way_at });
    if (chat.arrived_at) events.push({ text: fill(w.chatArrived, { name }), at: chat.arrived_at });
    const all = [...chat.messages.map((m) => ({ at: m.at, line: { kind: 'msg', m } as Line })), ...events.map((e) => ({ at: e.at, line: { kind: 'sys', text: e.text, at: e.at } as Line }))].sort(
      (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
    );
    const today = pkNow().date;
    let lastDay = '';
    for (const x of all) {
      const d = pkNow(new Date(x.at)).date;
      if (d !== lastDay) {
        lines.push({ kind: 'day', text: d === today ? w.chatToday : new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) });
        lastDay = d;
      }
      lines.push(x.line);
    }
  }
  const replies = w.quickReplies.split('|');

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colour.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      {/* A messenger's header: back, who you are talking to, and a call button. It covers the clock on its own. */}
      <View style={[s.top, { paddingTop: insets.top + 8 }]}>
        <Press onPress={() => (router.canGoBack() ? router.back() : router.replace(pro ? '/pro' : '/jobs'))} accessibilityRole="button" accessibilityLabel={w.back} sink={0.9} style={s.back}>
          <Icon name="arrowLeft" size={22} color={colour.ink} strokeWidth={2.2} />
        </Press>
        {chat.ok ? (
          pro ? (
            <View style={s.avatar}>
              <Text style={s.avatarText}>{name.charAt(0).toUpperCase()}</Text>
            </View>
          ) : (
            // A174: her technician is shown by his photo, here too. A customer has no photo.
            <Face path={photo} name={name} size={42} />
          )
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={s.title} accessibilityRole="header" numberOfLines={1}>
            {chat.ok ? name : w.chatClosed}
          </Text>
          {chat.ok ? (
            <Text style={s.sub} numberOfLines={1}>
              {fill(w.chatRole, { trade: chat.trade ?? '', ref: chat.ref })}
            </Text>
          ) : null}
        </View>
        {phone ? (
          <Press onPress={() => Linking.openURL(`tel:+${phone.replace(/^\+/, '')}`)} accessibilityRole="button" accessibilityLabel={fill(w.chatCall, { name })} sink={0.9} style={s.call}>
            <DuoIcon name="phone" size={22} />
          </Press>
        ) : null}
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 12, gap: 8, flexGrow: 1 }}>
        <View style={s.noteCard}>
          <DuoIcon name="shield" size={20} accent={colour.greenSoft} ink={colour.green} />
          <Text style={s.noteText}>{w.chatNote}</Text>
        </View>
        <View style={{ flex: 1 }} />
        {chat.ok && lines.length === 0 ? (
          <View style={s.empty}>
            <View style={s.emptyTile}>
              <DuoIcon name="chat" size={30} />
            </View>
            <Text style={s.emptyText}>{w.chatEmpty}</Text>
          </View>
        ) : null}
        {lines.map((l, i) =>
          l.kind === 'day' ? (
            <Text key={`d${i}`} style={s.day}>
              {l.text}
            </Text>
          ) : l.kind === 'sys' ? (
            <Text key={`s${i}`} style={s.sys}>
              {l.text} · {pkClock(l.at)}
            </Text>
          ) : (
            <View key={l.m.id} style={[s.bubble, l.m.mine ? s.mine : s.theirs]}>
              <Text style={s.body}>{l.m.body}</Text>
              <Text style={s.time}>
                {pkClock(l.m.at)}
                {l.m.mine ? ' ✓' : ''}
              </Text>
            </View>
          ),
        )}
      </ScrollView>

      {chat.ok && chat.can_send ? (
        <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {/* Quick replies while the box is empty: one tap sends it. */}
          {text.trim() === '' ? (
            <View style={s.chips}>
              {replies.map((q) => (
                <Press key={q} onPress={busy ? undefined : () => send(q)} accessibilityRole="button" accessibilityLabel={`Send: ${q}`} sink={0.95} style={s.chip}>
                  <Text style={s.chipText}>{q}</Text>
                </Press>
              ))}
            </View>
          ) : null}
          {problem ? <Text style={s.error}>{problem}</Text> : null}
          <View style={s.row}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={w.chatPlaceholder}
              placeholderTextColor={colour.steel}
              maxLength={500}
              multiline
              accessibilityLabel={w.chatPlaceholder}
              style={s.input}
            />
            {/* One round yellow button, as every messenger has. It says "Send" to a screen reader. */}
            <Press onPress={busy ? undefined : () => send()} accessibilityRole="button" accessibilityLabel={w.sendMessage} accessibilityState={{ busy }} sink={0.9} style={s.send}>
              {busy ? <ScrewSpinner size={22} label={w.sendMessage} /> : <Icon name="arrowRight" size={22} color={colour.ink} strokeWidth={2.6} />}
            </Press>
          </View>
        </View>
      ) : (
        <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 16), paddingTop: 14 }]}>
          <Text style={[s.noteText, { textAlign: 'center', color: colour.steel }]}>{w.chatClosed}</Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingBottom: 10, backgroundColor: colour.white, borderBottomWidth: 1, borderBottomColor: colour.rule },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colour.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.display, fontSize: 18, color: colour.yellow },
  title: { fontFamily: font.display, fontSize: 17, color: colour.ink },
  sub: { fontFamily: font.body, fontSize: 12.5, color: colour.steel },
  call: { width: 46, height: 46, borderRadius: 23, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  noteCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16, backgroundColor: colour.greenSoft },
  noteText: { flexShrink: 1, fontFamily: font.bodySemi, fontSize: 13, lineHeight: 18, color: colour.green },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 28, paddingHorizontal: 20 },
  emptyTile: { width: 72, height: 72, borderRadius: 24, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.steel, textAlign: 'center', maxWidth: 280 },
  day: { alignSelf: 'center', fontFamily: font.bodySemi, fontSize: 12, color: colour.steel, backgroundColor: colour.canvas, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, marginTop: 4 },
  sys: { alignSelf: 'center', fontFamily: font.body, fontSize: 12.5, color: colour.steel },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: colour.softYellow, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colour.canvas, borderBottomLeftRadius: 6 },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 20, color: colour.ink },
  time: { fontFamily: font.body, fontSize: 11, alignSelf: 'flex-end', color: colour.steel },
  bar: { paddingHorizontal: 12, paddingTop: 10, gap: 8, backgroundColor: colour.white, borderTopWidth: 1, borderTopColor: colour.rule },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, borderWidth: 1.5, borderColor: colour.ink, backgroundColor: colour.white },
  chipText: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.ink },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 24, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 12, backgroundColor: colour.canvas, color: colour.ink, fontFamily: font.bodyMedium, fontSize: 16 },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: font.bodySemi, fontSize: 13, color: colour.brick },
});
