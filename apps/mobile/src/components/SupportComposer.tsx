import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { DuoIcon } from './DuoIcon';
import { Icon } from './Icon';
import { Press } from './Press';
import { ScrewSpinner } from './ScrewSpinner';
import { Sheet, SheetOption } from './Sheet';
import { afterSheet, clock, detailOf, takePhoto, takeVideo, tooBigWords, upload, type Media } from '../post/media';
import { colour, font } from '../theme';

/**
 * Writing to Pechkas Support with more than words (A141, the owner's request
 * after comparing the message box with another app's): a clip for photos and
 * a short video, a microphone for a voice note, and send. The same as every
 * messenger: the microphone shows while nothing is written, the send arrow
 * once something is.
 *
 * Each file is uploaded the moment it is chosen, into the person's own folder
 * of the private bucket, so a send that fails on bad signal never loses it.
 * The limits are the database's (`support_media_why()`): 3 photos, one voice
 * note of a minute, one video of 20 seconds; an option goes once its limit
 * is reached, so no button does nothing.
 */

export const SUPPORT_LIMITS = { photos: 3, voiceSeconds: 60, videoSeconds: 20 };

export type SentMedia = { path: string; kind: 'photo' | 'voice' | 'video'; seconds: number | null };
type Item = { key: string; kind: Media['kind']; uri: string; seconds?: number; path?: string };

/** The files of one message being written, and the voice recorder. */
export function useAttachments(userId: string | null, onProblem: (m: string | null) => void) {
  const [items, setItems] = useState<Item[]>([]);
  const [sheet, setSheet] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 250);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const stopping = useRef(false);
  const recording = startedAt !== null;
  const seconds = Math.max(Math.floor((state.durationMillis ?? 0) / 1000), startedAt ? Math.floor((now - startedAt) / 1000) : 0);

  useEffect(() => {
    if (startedAt === null) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [startedAt]);

  useEffect(() => {
    if (recording && seconds >= SUPPORT_LIMITS.voiceSeconds) void stopRecording();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, recording]);

  const count = (k: Media['kind']) => items.filter((i) => i.kind === k).length;
  const can = { photo: count('photo') < SUPPORT_LIMITS.photos, video: count('video') < 1, voice: count('voice') < 1 };

  async function keep(m: Media | null) {
    if (!m || !userId) return;
    const key = `${m.kind}-${Date.now()}`;
    setItems((list) => [...list, { key, kind: m.kind, uri: m.uri, seconds: m.seconds }]);
    try {
      const path = await upload(m, userId);
      setItems((list) => list.map((i) => (i.key === key ? { ...i, path } : i)));
    } catch (e) {
      setItems((list) => list.filter((i) => i.key !== key));
      onProblem(tooBigWords(e) ?? `That file did not upload. Try again. (Details: ${detailOf(e)})`);
    }
  }

  function pick(what: 'camera' | 'gallery' | 'video' | 'videoGallery') {
    setSheet(false);
    onProblem(null);
    afterSheet(async () => {
      try {
        const m = what === 'video' || what === 'videoGallery' ? await takeVideo(what === 'video') : await takePhoto(what === 'camera');
        await keep(m);
      } catch (e) {
        const why = e instanceof Error ? e.message : '';
        onProblem(
          why === 'camera'
            ? 'Pechkas needs the camera for that. Allow it in the phone’s settings.'
            : why === 'long'
              ? `A video can be ${SUPPORT_LIMITS.videoSeconds} seconds at most.`
              : (tooBigWords(e) ?? `That did not work. Try again. (Details: ${detailOf(e)})`),
        );
      }
    });
  }

  async function startRecording() {
    if (recording || !can.voice) return;
    onProblem(null);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) return onProblem('Pechkas needs the microphone for a voice note. Allow it in the phone’s settings.');
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setNow(Date.now());
      setStartedAt(Date.now());
    } catch (e) {
      onProblem(`The voice note could not start. Try again, or write instead. (Details: ${detailOf(e)})`);
    }
  }

  async function stopRecording(discard = false) {
    if (stopping.current) return;
    stopping.current = true;
    const length = seconds;
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      if (discard) return;
      if (!recorder.uri) onProblem('The voice note was not saved. Please record it again.');
      else if (length < 1) onProblem('That was too short to hear. Hold on a moment longer.');
      else await keep({ kind: 'voice', uri: recorder.uri, seconds: length });
    } catch (e) {
      onProblem(`The voice note could not be saved. Please record it again. (Details: ${detailOf(e)})`);
    } finally {
      stopping.current = false;
      setStartedAt(null);
    }
  }

  return {
    items,
    uploading: items.some((i) => !i.path),
    recording,
    seconds,
    can,
    sheet,
    openSheet: () => setSheet(true),
    closeSheet: () => setSheet(false),
    pick,
    startRecording,
    stopRecording,
    remove: (key: string) => setItems((list) => list.filter((i) => i.key !== key)),
    clear: () => setItems([]),
    media: (): SentMedia[] => items.filter((i) => i.path).map((i) => ({ path: i.path!, kind: i.kind, seconds: i.seconds ?? null })),
  };
}

export type Attachments = ReturnType<typeof useAttachments>;

/** What a message carries before it is sent: photos as pictures, the voice note and video as chips. Each has a ✕. */
export function AttachmentTray({ a }: { a: Attachments }) {
  if (!a.items.length) return null;
  return (
    <View style={s.tray}>
      {a.items.map((i) => (
        <View key={i.key} style={i.kind === 'photo' ? s.thumbWrap : s.chip}>
          {i.kind === 'photo' ? (
            <Image source={{ uri: i.uri }} style={s.thumb} accessibilityLabel="A photo" />
          ) : (
            <>
              <DuoIcon name={i.kind === 'voice' ? 'mic' : 'video'} size={20} />
              <Text style={s.chipText}>
                {i.kind === 'voice' ? 'Voice note' : 'Video'}
                {i.seconds ? ` · ${clock(i.seconds)}` : ''}
              </Text>
            </>
          )}
          {!i.path ? (
            <View style={[s.busy, i.kind !== 'photo' && s.busyChip]}>
              <ScrewSpinner size={18} label="Uploading" />
            </View>
          ) : null}
          <Press onPress={() => a.remove(i.key)} accessibilityRole="button" accessibilityLabel={`Remove the ${i.kind === 'voice' ? 'voice note' : i.kind}`} hitSlop={8} sink={0.9} style={s.remove}>
            <Icon name="cross" size={11} color={colour.white} strokeWidth={3} />
          </Press>
        </View>
      ))}
    </View>
  );
}

/** The clip's sheet: photos and a video, each only while there is room for it. */
export function AttachSheet({ a }: { a: Attachments }) {
  if (!a.sheet) return null;
  const roomLeft = SUPPORT_LIMITS.photos - a.items.filter((i) => i.kind === 'photo').length;
  return (
    <Sheet onClose={a.closeSheet} title="Add to your message">
      <View style={{ gap: 6 }}>
        {a.can.photo ? <SheetOption label="Take a photo" sub={`${roomLeft} more ${roomLeft === 1 ? 'photo' : 'photos'} can go`} icon={<DuoIcon name="camera" size={22} />} onPress={() => a.pick('camera')} /> : null}
        {a.can.photo ? <SheetOption label="Choose a photo or screenshot" icon={<DuoIcon name="doc" size={22} />} onPress={() => a.pick('gallery')} /> : null}
        {a.can.video ? <SheetOption label="Record a video" sub={`Up to ${SUPPORT_LIMITS.videoSeconds} seconds`} icon={<DuoIcon name="video" size={22} />} onPress={() => a.pick('video')} /> : null}
        {a.can.video ? <SheetOption label="Choose a video" sub={`Up to ${SUPPORT_LIMITS.videoSeconds} seconds`} icon={<DuoIcon name="video" size={22} />} onPress={() => a.pick('videoGallery')} /> : null}
        {!a.can.photo && !a.can.video ? <Text style={s.full}>This message has all the photos and video it can carry.</Text> : null}
        <Text style={s.never}>Never send a photo of a CNIC card.</Text>
      </View>
    </Sheet>
  );
}

/** While a voice note records: the time, what is left, a bar filling by transform, ✕ to throw it away and ■ to keep it. */
export function RecordingBar({ a }: { a: Attachments }) {
  const left = Math.max(0, SUPPORT_LIMITS.voiceSeconds - a.seconds);
  return (
    <View style={s.recRow} accessibilityLiveRegion="polite">
      <Press onPress={() => a.stopRecording(true)} accessibilityRole="button" accessibilityLabel="Throw the voice note away" sink={0.9} style={s.recCancel}>
        <Icon name="cross" size={18} color={colour.ink} strokeWidth={2.6} />
      </Press>
      <View style={s.recBody}>
        <View style={s.recDot} />
        <Text style={s.recText}>
          {clock(a.seconds)} <Text style={s.recLeft}>· {left} sec left</Text>
        </Text>
        <View style={s.recTrack}>
          <View style={[s.recFill, { transform: [{ scaleX: Math.min(1, a.seconds / SUPPORT_LIMITS.voiceSeconds) }] }]} />
        </View>
      </View>
      <Press onPress={() => a.stopRecording()} accessibilityRole="button" accessibilityLabel="Stop and keep the voice note" sink={0.9} style={s.recStop}>
        <View style={s.stopSquare} />
      </Press>
    </View>
  );
}

/**
 * The messenger's bar at the foot of a conversation: clip, the words, and
 * the microphone or the send arrow. Recording takes the whole bar.
 */
export function ChatBar({
  a,
  text,
  setText,
  busy,
  onSend,
  placeholder = 'Write a message…',
}: {
  a: Attachments;
  text: string;
  setText: (t: string) => void;
  busy: boolean;
  onSend: () => void;
  placeholder?: string;
}) {
  const ready = (text.trim().length > 0 || a.items.length > 0) && !a.uploading;
  if (a.recording) return <RecordingBar a={a} />;
  return (
    <View style={{ gap: 8 }}>
      <AttachmentTray a={a} />
      <View style={s.row}>
        <Press onPress={a.openSheet} accessibilityRole="button" accessibilityLabel="Add a photo or a video" sink={0.9} style={s.round}>
          <Icon name="image" size={22} color={colour.ink} strokeWidth={2.2} />
        </Press>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colour.steel}
          maxLength={500}
          multiline
          accessibilityLabel={placeholder}
          style={s.input}
        />
        {text.trim().length > 0 || a.items.length > 0 || !a.can.voice ? (
          <Press onPress={busy || !ready ? undefined : onSend} accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ busy, disabled: !ready }} sink={0.9} style={[s.send, !ready && s.sendOff]}>
            {busy ? <ScrewSpinner size={22} label="Sending" edge /> : <Icon name="arrowRight" size={22} color={colour.ink} strokeWidth={2.6} />}
          </Press>
        ) : (
          <Press onPress={a.startRecording} accessibilityRole="button" accessibilityLabel="Record a voice note, up to a minute" sink={0.9} style={s.send}>
            <Icon name="mic" size={22} color={colour.ink} strokeWidth={2.4} />
          </Press>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tray: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbWrap: { width: 64, height: 64 },
  thumb: { width: 64, height: 64, borderRadius: 14, backgroundColor: colour.paper2 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, marginTop: 10, paddingLeft: 10, paddingRight: 20, borderRadius: 22, backgroundColor: colour.softYellow },
  chipText: { fontFamily: font.displayBold, fontSize: 13.5, color: colour.ink },
  busy: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  busyChip: { borderRadius: 22 },
  remove: { position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: colour.ink, alignItems: 'center', justifyContent: 'center' },
  full: { fontFamily: font.body, fontSize: 14, color: colour.steel, paddingVertical: 8 },
  never: { fontFamily: font.bodySemi, fontSize: 13, color: colour.steel, paddingTop: 6 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 24, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 12, backgroundColor: colour.canvas, color: colour.ink, fontFamily: font.bodyMedium, fontSize: 16 },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.yellow, alignItems: 'center', justifyContent: 'center' },
  sendOff: { backgroundColor: colour.softYellow },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  recCancel: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  recBody: { flex: 1, minHeight: 48, borderRadius: 24, paddingHorizontal: 16, backgroundColor: colour.softBrick, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden' },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colour.brick },
  recText: { fontFamily: font.display, fontSize: 15, color: colour.ink, fontVariant: ['tabular-nums'] },
  recLeft: { fontFamily: font.bodySemi, fontSize: 13, color: colour.inkSoft },
  recTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(158,59,34,0.15)' },
  recFill: { position: 'absolute', left: 0, top: 0, bottom: 0, right: 0, backgroundColor: colour.brick, transformOrigin: 'left' },
  recStop: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.brick, alignItems: 'center', justifyContent: 'center' },
  stopSquare: { width: 16, height: 16, borderRadius: 3, backgroundColor: colour.white },
});
