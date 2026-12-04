import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { Modal, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { MapDrawing } from './MapDrawing';
import { DrawnMarks } from './MapMarks';
import { realMapWanted, TileMap } from './TileMap.web';
import { Press } from './Press';
import { Button } from './ui';
import { colour, font } from '../theme';

/**
 * The browser's stand-in for Map.tsx. The app is never shipped to the web:
 * this exists so the screens can be clicked through and photographed on a
 * computer, where Google's and Apple's maps cannot run. It draws the same
 * street plan as an Android build without the key (MapDrawing.tsx) and has
 * the same names as Map.tsx.
 */

export type Point = { latitude: number; longitude: number };
export const ISLAMABAD: Point = { latitude: 33.6844, longitude: 73.0479 };

/**
 * Click-throughs can play the two other cases a phone meets, from the
 * browser: `window.__pechkasNoMap` (a build without the Google key) and
 * `window.__pechkasPlace` (what the phone's map service would say about a
 * pin), and `window.__pechkasFind` (what it would say about typed words: a
 * point, or `refused` for a phone that has not allowed location). Only this
 * browser stand-in reads them; it is never shipped.
 */
type Pretend = { __pechkasNoMap?: boolean; __pechkasPlace?: { texts: string[]; street: string | null }; __pechkasFind?: Point | 'refused' };
const pretend = globalThis as Pretend;

export function mapsReady(): boolean {
  return !pretend.__pechkasNoMap;
}

export async function knownPosition(): Promise<Point | null> {
  return null;
}

export async function askPosition(): Promise<Point | 'refused' | null> {
  return ISLAMABAD;
}

export type Fix =
  | { lat: number; lng: number; accuracy: number | null; fix_at: string; sent_at: string; mocked: boolean }
  | { reason: 'denied' | 'unavailable' };

/** The browser's position (a click-through sets it), with the same shape as a phone's reading. */
export async function fixNow(): Promise<Fix> {
  const geo = (globalThis as { navigator?: { geolocation?: Geolocation } }).navigator?.geolocation;
  if (!geo) return { reason: 'unavailable' };
  return new Promise((done) =>
    geo.getCurrentPosition(
      (p) => done({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy ?? null, fix_at: new Date(p.timestamp).toISOString(), sent_at: new Date().toISOString(), mocked: false }),
      (e) => done({ reason: e.code === 1 ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    ),
  );
}

/** The browser has no geocoder: the customer taps the sector, unless a click-through pretends otherwise. */
export async function readPlace(_p: Point): Promise<{ texts: string[]; street: string | null } | null> {
  return pretend.__pechkasPlace ?? null;
}

/** The browser has no place search: the box is not drawn there. */
export async function findPlace(words: string): Promise<Point | 'none' | 'refused' | 'broken'> {
  // The city's own name is asked only to tell "not known" from a real place: the stand-in knows no city.
  return words === 'Islamabad' ? 'none' : (pretend.__pechkasFind ?? 'none');
}

export async function allowLocation(): Promise<'granted' | 'refused' | 'blocked'> {
  return 'refused';
}

export function Pin() {
  return (
    <View style={s.pin} pointerEvents="none">
      <View style={s.pinHead}>
        <View style={s.pinSlot} />
      </View>
      <View style={s.pinStem} />
    </View>
  );
}

export function MapBox({ center, zoom = 0.012, pin, style, other, path, dots, home }: { center: Point; pin?: Point | null; zoom?: number; interactive?: boolean; showsUser?: boolean; glide?: number; style?: StyleProp<ViewStyle>; other?: { point: Point; letter?: string } | null; path?: Point[] | null; dots?: Point[] | null; home?: Point | null }) {
  return (
    <View style={[s.box, style]}>
      {realMapWanted() ? <TileMap center={center} zoom={zoom} /> : <MapDrawing />}
      <DrawnMarks center={center} zoom={zoom} dots={dots} other={other} path={path} home={home} />
      {pin ? (
        <View style={s.centre} pointerEvents="none">
          <Pin />
        </View>
      ) : null}
    </View>
  );
}


export type StageApi = { goTo: (p: Point) => void };

/**
 * The browser's Where map: the drawing with the pin. It cannot be moved by hand, so it reports the start
 * once; sent to a place (the search, a saved place) it says it moved and then where it stopped, as the
 * phone's map does, and the street map under the pin goes there too.
 */
export const MapStage = forwardRef<StageApi, { start: Point; pinOffset?: number; onMove?: () => void; onIdle: (p: Point) => void }>(function MapStage({ pinOffset = 0, onMove, onIdle, start }, ref) {
  const [centre, setCentre] = useState(start);
  useImperativeHandle(
    ref,
    () => ({
      goTo: (p: Point) => {
        const far = Math.abs(p.latitude - centre.latitude) > 1e-5 || Math.abs(p.longitude - centre.longitude) > 1e-5;
        if (far) onMove?.();
        setCentre(p);
        onIdle(p);
      },
    }),
    [onIdle, onMove, centre],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    onIdle(start);
  }, []);
  return (
    <View style={StyleSheet.absoluteFill}>
      {realMapWanted() ? <TileMap center={centre} zoom={0.012} /> : <MapDrawing />}
      <View style={[s.centre, { paddingBottom: 46 + pinOffset * 2 }]} pointerEvents="none">
        <Pin />
      </View>
    </View>
  );
});

export function PinPicker({ start, onConfirm, onCancel }: { start: Point; onConfirm: (p: Point) => void; onCancel: () => void }) {
  const insets = useSafeAreaInsets();
  const [here] = useState(start);
  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: colour.canvas }}>
        <MapDrawing />
        <View style={s.centre} pointerEvents="none">
          <Pin />
        </View>
        <View style={[s.pickerTop, { paddingTop: insets.top + 10 }]}>
          <Press onPress={onCancel} accessibilityRole="button" accessibilityLabel="Back" sink={0.9} style={s.round}>
            <Icon name="arrowLeft" size={22} color={colour.ink} strokeWidth={2.2} />
          </Press>
          <View style={s.bubble}>
            <Text style={s.bubbleText}>Move the map until the pin is on your house</Text>
          </View>
        </View>
        <View style={[s.pickerBottom, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button kind="outline" icon="pin" label="Use where I am now" onPress={() => undefined} />
          <Button label="Confirm this spot" onPress={() => onConfirm(here)} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: colour.tile },
  // The browser cannot place him on a drawing; he is shown up and to the left of her pin.
  other: { position: 'absolute', left: '28%', top: '22%', width: 40, height: 40, borderRadius: 20, backgroundColor: colour.yellow, borderWidth: 3, borderColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  otherText: { fontFamily: font.display, fontSize: 16, color: colour.ink },
  pin: { alignItems: 'center' },
  pinHead: { width: 34, height: 34, borderRadius: 17, backgroundColor: colour.yellow, borderWidth: 3, borderColor: colour.ink, alignItems: 'center', justifyContent: 'center' },
  pinSlot: { width: 16, height: 5, borderRadius: 3, backgroundColor: colour.ink, transform: [{ rotate: '-30deg' }] },
  pinStem: { width: 3, height: 12, backgroundColor: colour.ink, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  centre: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 46 },
  pickerTop: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 3px 10px rgba(20, 23, 26, 0.18)' },
  bubble: { flex: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 16, backgroundColor: colour.white, boxShadow: '0px 3px 10px rgba(20, 23, 26, 0.18)' },
  bubbleText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  pickerBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 10, paddingHorizontal: 16, paddingTop: 16, backgroundColor: colour.white, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
});
