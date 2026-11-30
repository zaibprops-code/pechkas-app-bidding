import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Loading, Notice } from '../../src/components/ui';
import { MediaPick } from '../../src/components/MediaPick';
import { useAccount } from '../../src/account';
import { supabase, ask } from '../../src/supabase';
import { BigButton, FormInput, FormPage, ResultSign, formStyles as fs } from '../../src/pro/Form';
import { Box } from '../../src/pro/JobPages';
import { colour, font } from '../../src/theme';

/**
 * "It has failed again": the guarantee claim, as a page of its own (A155, the
 * owner's approved mocks): the guarantee in green, then **Show it** first — a
 * photo or a short video of the fault, for somebody who reads little — then
 * a few words, and Send the claim; then a page that says it was sent.
 * claim_guarantee() checks it is her job, still guaranteed, the only open
 * claim, with words and at least one photo or video, exactly as before.
 */

type Mine = {
  id: string; ref: string; title: string; pro: { first_name: string } | null; guarantee_until: string | null; guarantee_days: number | null; can_claim: boolean;
  payment?: { status: string } | null;
};

export default function ClaimScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, session } = useAccount();
  const [job, setJob] = useState<Mine | null | undefined>(undefined);
  const [text, setText] = useState('');
  const [media, setMedia] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  useFocusEffect(
    useCallback(() => {
      supabase?.rpc('my_jobs').then(({ data }) => setJob(((data as Mine[] | null) ?? []).find((j) => j.id === id) ?? null));
    }, [id]),
  );

  if (!ready || job === undefined) return <Loading />;
  if (!session) return <Redirect href="/start" />;
  const name = job?.pro?.first_name ?? 'The technician';
  // D35: while a payment question is open on the job, the office takes the claim instead of him. The guarantee is the same.
  const office = !!job?.payment && job.payment.status !== 'closed';
  const close = () => (router.canGoBack() ? router.back() : router.replace('/jobs'));

  async function send() {
    setErrors({});
    setMsg(null);
    if (!media.length) return setErrors({ media: 'A photo or a video is needed.' });
    setBusy(true);
    const r = await ask('claim_guarantee', { p_job: id, p_text: text, p_media: media });
    setBusy(false);
    if (!r.ok) {
      if (r.field === 'text' || r.field === 'media') return setErrors({ [r.field]: r.why });
      return setMsg(r.why);
    }
    setSent(true);
  }

  if (sent) {
    return (
      <FormPage onClose={close} foot={<BigButton label="See my job" onPress={close} />}>
        <View style={fs.centre}>
          <ResultSign tone="green" icon="check" />
          <Text style={fs.resultTitle}>Claim sent</Text>
          <Text style={fs.resultText}>
            {office
              ? 'Pechkas Support will look at it and decide. Your job shows where it has got to.'
              : `${name} has 24 hours to answer and 48 hours to come back. If he does not, Pechkas sends another technician and pays for the repair.`}
          </Text>
        </View>
      </FormPage>
    );
  }

  const until = job?.guarantee_until
    ? new Date(job.guarantee_until).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })
    : null;

  return (
    <FormPage
      onClose={close}
      bar={job ? <Text style={s.bar}>{job.ref}</Text> : undefined}
      title="It has failed again"
      foot={
        job?.can_claim ? (
          <>
            <Text style={[fs.note, { textAlign: 'center' }]}>A photo or a video is needed.</Text>
            <BigButton label="Send the claim" pale={!media.length} busy={busy} onPress={send} />
          </>
        ) : (
          <BigButton grey label="Back" onPress={close} />
        )
      }
    >
      {job ? (
        <Text style={fs.sub}>
          {job.title}
          {job.pro ? ` · fixed by ${name}` : ''}
        </Text>
      ) : null}
      {!job || !job.can_claim ? (
        <Box tone="yellow" text="This job cannot be claimed now. Its guarantee has ended, or a claim is already open. The job’s own screen says which." />
      ) : (
        <>
          <View style={s.guarantee}>
            <Text style={s.guaranteeTitle}>{until ? `Guaranteed until ${until}` : 'Guaranteed'}</Text>
            <Text style={s.guaranteeText}>
              {office
                ? 'A payment question is open on this job, so Pechkas Support handles your claim. Your guarantee is not affected.'
                : `The same fault, or anything his work caused, is free. ${name} must answer within 24 hours.`}
            </Text>
          </View>
          <Text style={s.label}>Show it</Text>
          <MediaPick paths={media} setPaths={(p) => { setMedia(p); setErrors({}); }} userId={session.user.id} video onProblem={setMsg} />
          {errors.media ? <Text style={s.error}>{errors.media}</Text> : null}
          <FormInput label="What has gone wrong?" value={text} onChangeText={(t) => { setText(t); setErrors({}); }} maxLength={500} multiline error={errors.text} />
          <Text style={fs.note}>A part he fitted is covered by the shop’s warranty for the part itself; Pechkas covers the work to fit it again.</Text>
        </>
      )}
      <Notice text={msg} />
    </FormPage>
  );
}

const s = StyleSheet.create({
  bar: { fontFamily: font.displayBold, fontSize: 15, color: colour.ink },
  guarantee: { gap: 3, padding: 14, borderRadius: 16, backgroundColor: colour.greenSoft },
  guaranteeTitle: { fontFamily: font.displayBold, fontSize: 15.5, color: colour.green },
  guaranteeText: { fontFamily: font.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colour.green },
  label: { fontFamily: font.displayBold, fontSize: 15.5, color: colour.ink },
  error: { fontFamily: font.bodySemi, fontSize: 13.5, color: colour.brick },
});
