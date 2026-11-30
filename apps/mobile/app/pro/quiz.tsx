import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { notSetUp, type Message } from '../../src/message';
import { Loading, Notice } from '../../src/components/ui';
import { BigButton, FormPage, PartNav, ResultSign, formStyles as fs } from '../../src/pro/Form';
import { Press } from '../../src/components/Press';
import { Icon } from '../../src/components/Icon';
import { useLists } from '../../src/lists';
import { ask } from '../../src/supabase';
import { fill, useProWords } from '../../src/words';
import { colour, font } from '../../src/theme';

type Question = { id: number; ur: string; en: string; options: { ur: string; en: string }[] };
type Started = { attempt: string; questions: Question[] };
type Result = { passed: boolean; correct: number; of: number; again_from: string | null };

/**
 * A quiz (D37): questions drawn at random from the pool by the database, in
 * Urdu with the English under it, one at a time. "Hear it" reads the Urdu
 * aloud with the phone's own Urdu voice, and is shown only on a phone that
 * has one. The answers never reach the phone: the database marks them.
 */
export default function Quiz() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { w } = useProWords();
  const lists = useLists();
  const [quiz, setQuiz] = useState<Started | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [at, setAt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [notice, setNotice] = useState<string | Message | null>(null);
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(false);

  useEffect(() => {
    ask<Started>('start_quiz', { p_quiz: key }).then((r) => {
      if (!r.ok) return setNotice(r.why);
      setQuiz({ attempt: r.attempt, questions: r.questions });
      setAnswers(r.questions.map(() => null));
    });
    Speech.getAvailableVoicesAsync()
      .then((v) => setVoice(v.some((x) => x.language?.toLowerCase().startsWith('ur'))))
      .catch(() => setVoice(false));
    return () => {
      Speech.stop();
    };
  }, [key]);

  const trade = key?.startsWith('safety:') ? lists?.trades.find((t) => t.slug === key.slice(7))?.name ?? key.slice(7) : null;
  const title = trade ? fill(w.safetyQuizFor, { trade }) : w.rulesQuiz;

  async function finish() {
    if (!quiz) return;
    setBusy(true);
    const r = await ask<Result>('finish_quiz', { p_attempt: quiz.attempt, p_answers: answers });
    setBusy(false);
    if (!r.ok) return setNotice(r.why);
    setResult({ passed: r.passed, correct: r.correct, of: r.of, again_from: r.again_from });
  }

  const close = () => router.replace('/pro');

  if (result) {
    return (
      <FormPage onClose={close} foot={<BigButton label={w.ok} onPress={close} />}>
        <View style={fs.centre}>
          <ResultSign tone={result.passed ? 'green' : 'yellow'} icon={result.passed ? 'check' : 'clock'} />
          <Text style={fs.resultTitle}>{result.passed ? w.quizYouPassed : w.quizNotPassed}</Text>
          <Text style={fs.resultText}>{fill(w.quizScore, { n: result.correct, of: result.of })}</Text>
          {!result.passed && result.again_from ? (
            <Text style={fs.resultText}>
              {fill(w.quizAgain, {
                date: new Date(result.again_from).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }),
              })}
            </Text>
          ) : null}
        </View>
      </FormPage>
    );
  }

  if (!quiz) {
    // Not open (switched off), or no answer yet: a card, never an empty page.
    return (
      <FormPage onClose={close} foot={notice ? <BigButton label={w.ok} onPress={close} /> : undefined}>
        {notice ? (
          <View style={fs.centre}>
            <ResultSign tone="yellow" icon="clock" />
            <Text style={fs.resultTitle}>{w.quizClosedTitle}</Text>
            <Text style={fs.resultText}>{w.quizClosedText}</Text>
          </View>
        ) : (
          <Loading />
        )}
      </FormPage>
    );
  }

  const q = quiz.questions[at];
  const last = at === quiz.questions.length - 1;
  const chosen = answers[at];
  return (
    <FormPage
      onClose={close}
      title={title}
      foot={
        <PartNav
          n={at + 1}
          of={quiz.questions.length}
          onBack={at > 0 ? () => setAt(at - 1) : undefined}
          ready={chosen !== null}
          busy={busy}
          label={last ? w.finishQuiz : w.quizNext}
          onNext={() => {
            if (chosen === null) return;
            Speech.stop();
            if (last) finish();
            else setAt(at + 1);
          }}
        />
      }
    >
      <Notice text={notice} />
      <View style={{ gap: 6 }}>
        <Text style={s.ur}>{q.ur}</Text>
        <Text style={s.en}>{q.en}</Text>
        {/* Always shown (the owner's rule); a phone without an Urdu voice says so. */}
        {(
          <Press
            onPress={() => {
              if (!voice) {
                return setNotice(notSetUp('Hear it', 'This phone has no Urdu voice. Read the question instead.', 'install an Urdu text-to-speech voice in the phone’s settings (Settings → Accessibility → Text-to-speech).'));
              }
              Speech.stop();
              Speech.speak([q.ur, ...q.options.map((o) => o.ur)].join('۔ '), { language: 'ur-PK' });
            }}
            accessibilityRole="button"
            style={s.hear}
          >
            <Icon name="mic" size={18} color={colour.ink} />
            <Text style={s.hearText}>{w.hearIt}</Text>
          </Press>
        )}
      </View>
      <View style={s.options}>
        {q.options.map((o, i) => (
          <Press
            key={i}
            onPress={() => setAnswers(answers.map((a, n) => (n === at ? i : a)))}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen === i }}
            style={[s.option, i === q.options.length - 1 && { borderBottomWidth: 0 }]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.optionUr}>{o.ur}</Text>
              <Text style={s.optionEn}>{o.en}</Text>
            </View>
            <View style={[s.radio, chosen === i && s.radioOn]} />
          </Press>
        ))}
      </View>
    </FormPage>
  );
}

const s = StyleSheet.create({
  // Urdu takes the phone's own Urdu font: the app's typeface has no Urdu letters.
  ur: { fontSize: 22, lineHeight: 40, color: colour.ink, writingDirection: 'rtl', textAlign: 'right' },
  en: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: colour.steel },
  hear: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colour.softYellow },
  hearText: { fontFamily: font.bodySemi, fontSize: 14.5, color: colour.ink },
  options: { marginHorizontal: -16, borderTopWidth: 1, borderTopColor: colour.rule },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colour.rule },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colour.steel },
  radioOn: { borderColor: colour.ink, borderWidth: 7 },
  optionUr: { fontSize: 18, lineHeight: 32, color: colour.ink, writingDirection: 'rtl', textAlign: 'right' },
  optionEn: { fontFamily: font.body, fontSize: 13, color: colour.steel },
});
