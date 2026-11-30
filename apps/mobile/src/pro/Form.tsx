import { type ReactNode } from 'react';
import { Image, type ImageSourcePropType, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { ScrewSpinner } from '../components/ScrewSpinner';
import { SystemBars } from '../components/ui';
import { colour, font } from '../theme';

/**
 * A technician's application, the inDrive way (A153, the owner's recording of
 * inDrive's driver sign-up, 30 November 2026). Every page of the form is built
 * from these pieces so they behave alike: "Close" at the top right and "Help"
 * under it, one bold title, grey boxes with their label inside, photo tiles
 * that open a guide page with right and wrong examples, and at the foot
 * "1 of 3" with a bar, a round back button and Next. Yellow where inDrive is
 * lime. Colours by name only.
 */

/** The page: the Close bar, an optional Help link, the title, what scrolls, and the foot. */
export function FormPage({
  onClose,
  onHelp,
  onBack,
  title,
  children,
  foot,
  closeLabel = 'Close',
  bar,
}: {
  onClose?: () => void;
  onHelp?: () => void;
  /** A guide page's arrow back, under the Close bar, as on inDrive. */
  onBack?: () => void;
  title?: string;
  children?: ReactNode;
  foot?: ReactNode;
  closeLabel?: string;
  /** A short title in the middle of the top bar: the job's number on a job's pages (A154). */
  bar?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.page, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <View style={s.bar}>
        {bar ? <View style={s.barMid} pointerEvents="none">{bar}</View> : null}
        {onClose ? (
          <Press onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} sink={0.94} style={s.close}>
            <Text style={s.closeText}>{closeLabel}</Text>
          </Press>
        ) : null}
      </View>
      {onHelp || onBack ? (
        <View style={s.under}>
          {onBack ? (
            <Press onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" sink={0.9} style={s.arrow}>
              <Icon name="arrowLeft" size={24} color={colour.ink} />
            </Press>
          ) : (
            <View />
          )}
          {onHelp ? (
            <Press onPress={onHelp} accessibilityRole="link" sink={0.94} style={s.help}>
              <Text style={s.helpText}>Help</Text>
            </Press>
          ) : null}
        </View>
      ) : null}
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {title ? (
          <Text style={s.title} accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {children}
      </ScrollView>
      {foot ? <View style={[s.foot, { paddingBottom: insets.bottom + 18 }]}>{foot}</View> : null}
      <SystemBars bg={colour.white} />
    </View>
  );
}

/** "1 of 3", the bar, the round back button and Next: the foot of every part. */
export function PartNav({ n, of, onBack, onNext, ready, busy, label = 'Next' }: { n: number; of: number; onBack?: () => void; onNext: () => void; ready: boolean; busy?: boolean; label?: string }) {
  return (
    <View style={s.nav}>
      <View style={{ flex: 1, gap: 8 }} accessible accessibilityLabel={`Part ${n} of ${of}`}>
        <Text style={s.navCount}>
          {n} of {of}
        </Text>
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.round((n / of) * 100)}%` }]} />
        </View>
      </View>
      {onBack ? (
        <Press onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" sink={0.92} style={s.navBack}>
          <Icon name="chevronLeft" size={22} color={colour.ink} />
        </Press>
      ) : null}
      {/* Pale until the part is complete, but still pressed: a tap then marks what is missing, as on inDrive. */}
      <Press onPress={onNext} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy: Boolean(busy) }} sink={0.96} style={[s.next, !ready && s.nextPale]}>
        {busy ? <ScrewSpinner size={22} label="Saving" /> : <Text style={[s.nextText, !ready && s.nextTextPale]}>{label}</Text>}
        {busy ? null : <Icon name="chevronRight" size={18} color={ready ? colour.ink : colour.steel} />}
      </Press>
    </View>
  );
}

/** One full-width button: yellow, or grey for the other way. */
export function BigButton({ label, onPress, grey = false, busy = false, pale = false, red = false, green = false, dark = false }: { label: string; onPress: () => void; grey?: boolean; busy?: boolean; /** Not ready yet: pale, but a tap still says what is missing. */ pale?: boolean; red?: boolean; green?: boolean; dark?: boolean }) {
  return (
    <Press onPress={busy ? undefined : onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy }} sink={0.97} style={[s.big, grey && s.bigGrey, red && s.bigRed, green && s.bigGreen, dark && s.bigDark, pale && (red || green || dark ? s.bigRedPale : s.bigPale)]}>
      {busy ? <ScrewSpinner size={22} label="Working" /> : <Text style={[s.bigText, (red || green || dark) && { color: colour.white }, pale && !red && !green && !dark && { color: colour.steel }]}>{label}</Text>}
    </Press>
  );
}

/** A grey box with its label inside; with a value the label moves up, as on inDrive. */
export function FormInput({ label, error, value, ...input }: TextInputProps & { label: string; error?: string | null }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={[s.box, error ? s.boxBad : null]}>
        {value ? <Text style={s.boxLabel}>{label}</Text> : null}
        <TextInput
          {...input}
          value={value}
          placeholder={label}
          placeholderTextColor={colour.steel}
          accessibilityLabel={label}
          style={[s.input, value ? s.inputFilled : null]}
        />
      </View>
      {error ? <Text style={s.bad}>{error}</Text> : null}
    </View>
  );
}

/** A grey box that opens a choice: a list from below, or a page. */
export function FormSelect({ label, value, onPress, error, optional = false }: { label: string; value?: string | null; onPress: () => void; error?: string | null; optional?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={value ? `${label}: ${value}` : label} sink={0.98} style={[s.box, s.select, error ? s.boxBad : null]}>
        <View style={{ flex: 1 }}>
          {value ? <Text style={s.boxLabel}>{label}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={value ? s.value : s.placeholder}>{value || label}</Text>
            {optional && !value ? <Text style={s.optional}>Optional</Text> : null}
          </View>
        </View>
        <Icon name="chevronRight" size={18} color={colour.steel} />
      </Press>
      {error ? <Text style={s.bad}>{error}</Text> : null}
    </View>
  );
}

/** A photo tile: + until there is a picture, then the picture with ✕. */
export function PhotoTile({ label, uri, onPress, onRemove, error, wide = false, overlay }: { label: string; uri?: string | ImageSourcePropType | null; onPress: () => void; onRemove?: () => void; error?: boolean; wide?: boolean; overlay?: ReactNode }) {
  const source = typeof uri === 'string' ? { uri } : uri;
  return (
    <View style={[s.tileWrap, wide && { width: 220, alignItems: 'flex-start' }]}>
      <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label} sink={0.96} style={[s.tile, wide && s.tileWide, error && s.tileBad, source && overlay ? s.tileOk : null]}>
        {source ? <Image source={source} style={s.tileImage} resizeMode="cover" /> : <Icon name="plus" size={28} color={colour.ink} />}
        {overlay}
      </Press>
      {source && onRemove ? (
        <Press onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove ${label}`} sink={0.9} hitSlop={10} style={s.remove}>
          <Icon name="cross" size={12} color={colour.white} />
        </Press>
      ) : null}
      <Text style={[s.tileLabel, wide && { textAlign: 'left' }]}>{label}</Text>
    </View>
  );
}

/** The ✓ lines at the top of a guide page. */
export function Ticks({ lines }: { lines: string[] }) {
  return (
    <View style={{ gap: 8 }}>
      {lines.map((l) => (
        <View key={l} style={s.tick}>
          <Icon name="check" size={16} color={colour.ink} />
          <Text style={s.tickText}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * One right example, large with a green tick, and three wrong ones with a red
 * ✕ (the owner's rule: a picture says it to somebody who cannot read).
 */
export function Examples({ good, bad, height, contain = false }: { good: ImageSourcePropType; bad: { src: ImageSourcePropType; label: string }[]; height: number; contain?: boolean }) {
  return (
    <View style={[s.examples, { height }]} accessible accessibilityLabel={`Like this. Not: ${bad.map((b) => b.label).join(', ')}.`}>
      <View style={[s.good, contain && s.wood]}>
        <Image source={good} style={s.fillImage} resizeMode={contain ? 'contain' : 'cover'} />
        <View style={s.goodMark}>
          <Icon name="check" size={15} color={colour.white} />
        </View>
      </View>
      <View style={s.bads}>
        {bad.map((b) => (
          <View key={b.label} style={[s.badOne, contain && s.wood]}>
            <Image source={b.src} style={s.fillImage} resizeMode={contain ? 'contain' : 'cover'} />
            <View style={s.badMark}>
              <Icon name="cross" size={10} color={colour.white} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** A round sign in the middle of a result page: a tick, a clock or a cross. */
export function ResultSign({ tone, icon }: { tone: 'yellow' | 'green' | 'red'; icon: 'check' | 'clock' | 'cross' }) {
  const bg = tone === 'yellow' ? colour.softYellow : tone === 'green' ? colour.greenSoft : colour.softBrick;
  const ink = tone === 'yellow' ? colour.onYellow : tone === 'green' ? colour.green : colour.brick;
  return (
    <View style={[s.sign, { backgroundColor: bg }]}>
      <Icon name={icon} size={50} color={ink} />
    </View>
  );
}

export const formStyles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 14, paddingTop: 40 },
  resultTitle: { fontFamily: font.display, fontSize: 22, lineHeight: 28, color: colour.ink, textAlign: 'center' },
  resultText: { fontFamily: font.bodyMedium, fontSize: 15, lineHeight: 22, color: colour.steel, textAlign: 'center' },
  note: { fontFamily: font.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colour.steel },
  sub: { fontFamily: font.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colour.steel, marginTop: -6 },
});

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colour.white },
  bar: { minHeight: 48, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: colour.rule },
  close: { minHeight: 44, minWidth: 64, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 8 },
  closeText: { fontFamily: font.bodySemi, fontSize: 16, color: colour.ink },
  under: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8, paddingTop: 4 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  help: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  helpText: { fontFamily: font.bodySemi, fontSize: 15, color: colour.green },
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 14, flexGrow: 1 },
  title: { fontFamily: font.display, fontSize: 25, lineHeight: 31, color: colour.ink, paddingHorizontal: 2 },
  foot: { paddingHorizontal: 16, paddingTop: 10, gap: 10, backgroundColor: colour.white },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navCount: { fontFamily: font.display, fontSize: 18, color: colour.ink },
  track: { width: 120, height: 5, borderRadius: 3, backgroundColor: colour.tile, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: colour.yellow },
  navBack: { width: 52, height: 52, borderRadius: 16, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center' },
  next: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 24, paddingRight: 18, borderRadius: 16, backgroundColor: colour.yellow },
  nextPale: { backgroundColor: colour.softYellow },
  nextText: { fontFamily: font.displayBold, fontSize: 16, color: colour.ink },
  nextTextPale: { color: colour.steel },
  big: { minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colour.yellow, paddingHorizontal: 16 },
  bigGrey: { backgroundColor: colour.canvas },
  bigPale: { backgroundColor: colour.softYellow },
  bigRed: { backgroundColor: colour.brick },
  bigGreen: { backgroundColor: colour.green },
  bigDark: { backgroundColor: colour.ink },
  bigRedPale: { opacity: 0.5 },
  barMid: { position: 'absolute', left: 80, right: 80, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  bigText: { fontFamily: font.displayBold, fontSize: 16.5, color: colour.ink },
  box: { minHeight: 58, borderRadius: 14, backgroundColor: colour.canvas, paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'center' },
  boxBad: { backgroundColor: colour.white, borderWidth: 1.5, borderColor: colour.brick },
  boxLabel: { fontFamily: font.bodyMedium, fontSize: 12, color: colour.steel },
  input: { fontFamily: font.bodyMedium, fontSize: 16, color: colour.ink, minHeight: 40, padding: 0 },
  inputFilled: { fontFamily: font.bodySemi, minHeight: 26 },
  select: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  value: { fontFamily: font.bodySemi, fontSize: 16, color: colour.ink },
  placeholder: { fontFamily: font.bodyMedium, fontSize: 16, color: colour.steel },
  optional: { fontFamily: font.bodySemi, fontSize: 11.5, color: colour.inkSoft, backgroundColor: colour.tile, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, overflow: 'hidden' },
  bad: { fontFamily: font.bodyMedium, fontSize: 13, color: colour.brick, paddingHorizontal: 4 },
  tileWrap: { width: 96, alignItems: 'center', gap: 7 },
  tile: { width: 96, height: 96, borderRadius: 16, backgroundColor: colour.canvas, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  tileWide: { width: 220, height: 128 },
  tileBad: { borderWidth: 2, borderColor: colour.brick },
  tileOk: { borderWidth: 2, borderColor: colour.green },
  tileImage: { width: '100%', height: '100%' },
  remove: { position: 'absolute', top: -8, right: -8, width: 26, height: 26, borderRadius: 13, backgroundColor: colour.inkSoft, borderWidth: 2, borderColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontFamily: font.bodySemi, fontSize: 12, lineHeight: 15, color: colour.inkSoft, textAlign: 'center' },
  tick: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  tickText: { flex: 1, fontFamily: font.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colour.inkSoft },
  examples: { flexDirection: 'row', gap: 10 },
  good: { flex: 1.6, borderRadius: 16, overflow: 'hidden', borderWidth: 3, borderColor: colour.green },
  bads: { flex: 1, gap: 8 },
  badOne: { flex: 1, borderRadius: 12, overflow: 'hidden', borderWidth: 3, borderColor: colour.brick },
  wood: { backgroundColor: colour.onYellow },
  fillImage: { width: '100%', height: '100%' },
  goodMark: { position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: colour.green, alignItems: 'center', justifyContent: 'center' },
  badMark: { position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: colour.brick, alignItems: 'center', justifyContent: 'center' },
  sign: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
});
