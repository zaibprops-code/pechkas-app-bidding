import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { showMobile } from '@pechkas/shared';
import { DuoIcon } from '../components/DuoIcon';
import { Press } from '../components/Press';
import { Notice } from '../components/ui';
import { useToast } from '../components/Toast';
import { done } from '../message';
import { ask, supabase } from '../supabase';
import { useOnItsPage } from './OnItsPage';
import { BigButton } from './Form';
import { colour, font, shadow } from '../theme';
import type { ProWords } from '../words';

/**
 * How customers pay him (A151): his own JazzCash or Easypaisa number, typed once.
 * The customer of a job he is doing sees it, with his name, so she can pay him
 * directly after the work (set_pay_account(), coming_info()). Pechkas holds no
 * money: this is his account, not Pechkas'. Empty takes it away.
 */
type Method = 'jazzcash' | 'easypaisa';

export function PayAccountCard({ w }: { w: ProWords }) {
  const plain = useOnItsPage();
  const [method, setMethod] = useState<Method | null>(null);
  const [number, setNumber] = useState('');
  const [saved, setSaved] = useState<{ method: Method | null; number: string | null } | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    supabase?.rpc('my_pay_account').then(({ data, error }) => {
      if (error || !data) return;
      const d = data as { method: Method | null; number: string | null };
      setSaved(d);
      setMethod(d.method);
      setNumber(d.number ? showMobile(d.number) : '');
    });
  }, []);

  async function save() {
    setBusy(true);
    setMsg(null);
    const r = await ask<{ method: Method | null; number: string | null }>('set_pay_account', { p_method: method, p_number: number });
    setBusy(false);
    if (!r.ok) return setMsg(r.why);
    setSaved({ method: r.method, number: r.number });
    setEditing(false);
    setMsg(null);
    toast.show(done(w.payAccountSaved));
  }

  const has = Boolean(saved?.number);
  return (
    <View style={[s.card, plain && s.plainCard]}>
      <View style={[s.head, plain && s.hidden]}>
        <DuoIcon name="wallet" size={24} />
        <Text style={s.title}>{w.payAccountTitle}</Text>
      </View>
      {has && !editing ? (
        <>
          <Text style={s.number}>{showMobile(saved!.number!)}</Text>
          <Text style={s.line}>{saved!.method === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} · {w.payAccountShown}</Text>
          <BigButton grey label={w.change} onPress={() => setEditing(true)} />
        </>
      ) : (
        <>
          <Text style={s.line}>{w.payAccountHint}</Text>
          <View style={s.chips}>
            {(['jazzcash', 'easypaisa'] as Method[]).map((m) => (
              <Press key={m} onPress={() => setMethod(m)} accessibilityRole="radio" accessibilityState={{ selected: method === m }} sink={0.95} style={[s.chip, method === m && s.chipOn]}>
                <Text style={s.chipText}>{m === 'jazzcash' ? 'JazzCash' : 'Easypaisa'}</Text>
              </Press>
            ))}
          </View>
          <TextInput
            value={number}
            onChangeText={setNumber}
            keyboardType="phone-pad"
            placeholder="0300 1234567"
            placeholderTextColor="#8f9aa3"
            accessibilityLabel={w.payAccountTitle}
            style={s.input}
          />
          <BigButton green label={w.save} busy={busy} onPress={save} />
          {has ? <BigButton grey label={w.back} onPress={() => setEditing(false)} /> : null}
        </>
      )}
      <Notice text={msg} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { gap: 10, padding: 16, borderRadius: 24, backgroundColor: colour.white, boxShadow: shadow.card },
  plainCard: { padding: 0, backgroundColor: 'transparent', boxShadow: 'none' },
  hidden: { display: 'none' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontFamily: font.display, fontSize: 17, color: colour.ink },
  number: { fontFamily: font.display, fontSize: 22, letterSpacing: 0.5, color: colour.ink },
  line: { fontFamily: font.body, fontSize: 13.5, lineHeight: 19, color: colour.steel },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colour.canvas, borderWidth: 2, borderColor: 'transparent' },
  chipOn: { backgroundColor: colour.softYellow, borderColor: colour.ink },
  chipText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.ink },
  input: { minHeight: 50, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colour.canvas, color: colour.ink, fontFamily: font.bodyMedium, fontSize: 17 },
});
