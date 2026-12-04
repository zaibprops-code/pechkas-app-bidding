import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { DrawnMarks, HomeDot, PersonMark, TechDot } from './MapMarks';
import { MapDrawing } from './MapDrawing';
import { cameraZoom, cameraZoomAcross, fitRegion } from './mapfit';
import { Press } from './Press';
import { Button } from './ui';
import { colour, font } from '../theme';

/**
 * Maps, inDrive's way: on the home screen, in the post form to pin the house,
 * and for the chosen technician to see where he is going.
 *
 * Android draws Google's map, which needs a key, and stops the app the
 * moment a map opens without one. The key is set in Expo (docs/OWNER.md,
 * "Maps") and app.config.js says whether this build has it. Without it,
 * `mapsReady()` is false, and the box is still there — the owner asked for
 * that — with a drawn street plan in it (MapDrawing.tsx) instead of Google's
 * map, so no screen changes shape when the key arrives. What cannot be done
 * on a drawing (moving the map to pin the house) is left out until then.
 * The iPhone draws Apple's map, which needs no key. (Map.web.tsx stands in
 * for both in the browser, where only the screenshots are taken.)
 */

export type Point = { latitude: number; longitude: number };

/** The middle of Islamabad, where a map starts when it knows nothing better. */
export const ISLAMABAD: Point = { latitude: 33.6844, longitude: 73.0479 };

const extra = (Constants.expoConfig?.extra ?? {}) as { maps?: { android?: boolean } };

export function mapsReady(): boolean {
  if (Platform.OS === 'ios') return true;
  if (Platform.OS === 'android') return Boolean(extra.maps?.android);
  return false;
}

const near = (p: Point, delta = 0.012): Region => ({ ...p, latitudeDelta: delta, longitudeDelta: delta });

/**
 * Where a map starts. Android's map is MADE at a camera (`initialCamera`), so it is born showing
 * the right street; made with a region instead, it is born showing the whole world, or the map
 * library's own guess of the whole city, and only then moved (mapfit.ts, cameraZoom). The iPhone's
 * map takes the region and has no such first view.
 */
function startAt(centre: Point, zoom: number, region: Region) {
  return Platform.OS === 'android'
    ? { initialCamera: { center: { latitude: centre.latitude, longitude: centre.longitude }, zoom, heading: 0, pitch: 0 } }
    : { initialRegion: region };
}

/** A map is shown this long after it says it is ready, even if its streets are not all drawn yet. */
const MAP_DRAWN_BY_MS = 1200;
/** And this long after its box appears, whatever the map has or has not said. */
const MAP_SHOWN_BY_MS = 3500;

/** A quieter Google map: no shop and restaurant labels competing with the pin. */
const QUIET = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

/** The Pechkas mark as a map pin: a yellow screw head on a stem. */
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

/** Where the phone is, if the person has already allowed it. Never asks. */
export async function knownPosition(): Promise<Point | null> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return null;
    const last = await Location.getLastKnownPositionAsync();
    const here = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { latitude: here.coords.latitude, longitude: here.coords.longitude };
  } catch {
    return null;
  }
}

/**
 * What the phone's own map service says about a spot (Android's geocoder,
 * Apple's on iPhone): its lines, most precise first, for `sectorIn()`, and
 * the street. Needs the location permission on Android — without it, or with
 * no answer, it is null and the customer taps the sector instead. Never asks.
 */
export async function readPlace(p: Point): Promise<{ texts: string[]; street: string | null } | null> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return null;
    const [a] = await Location.reverseGeocodeAsync(p);
    if (!a) return null;
    const texts = [a.district, a.name, a.street, a.formattedAddress, a.subregion, a.city].filter((x): x is string => Boolean(x));
    return { texts, street: a.street ?? null };
  } catch {
    return null;
  }
}

/**
 * Words she typed, looked up by the phone's own map service: where it puts
 * them, `none` when it knows no such place, `refused` when the phone has not
 * allowed location (Android looks a place up for an app only when it has:
 * the caller offers `allowLocation()`), `broken` when the service did not
 * answer. One place at most: Android gives one. Never asks for anything.
 */
export async function findPlace(words: string): Promise<Point | 'none' | 'refused' | 'broken'> {
  try {
    if (Platform.OS === 'android') {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted) return 'refused';
    }
    const [a] = await Location.geocodeAsync(words);
    return a ? { latitude: a.latitude, longitude: a.longitude } : 'none';
  } catch {
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted) return 'refused';
    } catch {}
    return 'broken';
  }
}

/**
 * The phone's own question about location, with no position taken. Only ever
 * from a button the person pressed. `blocked` means the phone will not ask
 * again: the caller offers the phone's settings instead.
 */
export async function allowLocation(): Promise<'granted' | 'refused' | 'blocked'> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    return perm.granted ? 'granted' : perm.canAskAgain ? 'refused' : 'blocked';
  } catch {
    return 'refused';
  }
}

/** Where the phone is, asking first. Only ever from a button the person pressed. */
export async function askPosition(): Promise<Point | 'refused' | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return 'refused';
    const here = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return { latitude: here.coords.latitude, longitude: here.coords.longitude };
  } catch {
    return null;
  }
}

/**
 * One reading for a location check (arrival_by_location): a FRESH position,
 * never an old saved one, with its accuracy, when the phone took it, when it
 * was sent (both by the phone's own clock, so the database can tell its age
 * even when the clock is wrong) and whether Android says it was faked. Only
 * from a button he pressed; never in the background. The database judges it
 * (`check_location()`); the phone never decides whether he has arrived.
 */
export type Fix =
  | { lat: number; lng: number; accuracy: number | null; fix_at: string; sent_at: string; mocked: boolean }
  | { reason: 'denied' | 'unavailable' };

export async function fixNow(): Promise<Fix> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return { reason: 'denied' };
    const here = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }),
      new Promise<null>((done) => setTimeout(() => done(null), 20000)),
    ]);
    if (!here) return { reason: 'unavailable' };
    return {
      lat: here.coords.latitude,
      lng: here.coords.longitude,
      accuracy: here.coords.accuracy ?? null,
      fix_at: new Date(here.timestamp).toISOString(),
      sent_at: new Date().toISOString(),
      mocked: Boolean(here.mocked),
    };
  } catch {
    return { reason: 'unavailable' };
  }
}

/**
 * A map to look at: a place with the Pechkas pin on it, or just an area.
 * Not draggable unless `interactive`, so it never steals a scroll.
 */
export function MapBox({ center, pin, zoom = 0.012, interactive = false, showsUser = false, style, other, path, dots, home, glide = 400 }: {
  center: Point;
  pin?: Point | null;
  zoom?: number;
  interactive?: boolean;
  showsUser?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Somebody else on the map, as a disc: the technician on his way (a person shape, A174), or the customer's first letter on his map. */
  other?: { point: Point; letter?: string } | null;
  /** The road he is taking, from Google (google_minutes). */
  path?: Point[] | null;
  /** The technicians near her while she waits (job_search().near): rounded points, no names. */
  dots?: Point[] | null;
  /** Her home as a green dot instead of the pin (him coming, the approved mocks). */
  home?: Point | null;
  /** How long the map takes to move to a new place or scale, in milliseconds. */
  glide?: number;
}) {
  // No key in this build: the drawing, with the pin in the middle, in the same box.
  if (!mapsReady()) {
    return (
      <View style={[s.box, style]}>
        <MapDrawing />
        <DrawnMarks center={center} zoom={zoom} dots={dots} other={other} path={path} home={home} />
        {pin ? (
          <View style={s.centre} pointerEvents="none">
            <Pin />
          </View>
        ) : null}
      </View>
    );
  }
  return <RealMap center={center} pin={pin} zoom={zoom} glide={glide} interactive={interactive} showsUser={showsUser} style={style} other={other} path={path} dots={dots} home={home} />;
}

function RealMap({ center, pin, zoom, glide, interactive, showsUser, style, other, path, dots, home }: {
  center: Point;
  pin?: Point | null;
  zoom: number;
  glide: number;
  interactive: boolean;
  showsUser: boolean;
  style?: StyleProp<ViewStyle>;
  other?: { point: Point; letter?: string } | null;
  path?: Point[] | null;
  dots?: Point[] | null;
  home?: Point | null;
}) {
  const ref = useRef<MapView>(null);
  // The box shows `zoom` degrees of latitude from top to bottom, whatever its shape (mapfit.ts): the
  // map is asked for a region of the box's own shape, so it is drawn once the box has been measured.
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const w = size?.w ?? 0;
  const h = size?.h ?? 0;
  // What the map should show now, for the callbacks below (they are made once and must not go stale).
  const want = useRef({ center, zoom, w, h });
  want.current = { center, zoom, w, h };
  /** Puts the map where it should be, at once: no glide. */
  const place = () => {
    const { center: c, zoom: z, w: wide, h: tall } = want.current;
    if (!ref.current || !(tall > 0)) return;
    if (Platform.OS === 'android') ref.current.setCamera({ center: c, zoom: cameraZoom(z, tall, c.latitude), heading: 0, pitch: 0 });
    else ref.current.animateToRegion(fitRegion(c, z, wide, tall), 0);
  };
  // The map is shown only once it is standing on the right street with its streets drawn. Until
  // then the box is its own plain colour: whatever the phone's map does in its first moment (a
  // view of the whole world, the city, a fly-in from there) is never seen. The owner's phone, 4
  // December 2026: made at the right camera (startAt) it still "started from very far away".
  // A ride app's map simply appears on the street; so does this one.
  const [shown, setShown] = useState(false);
  const ready = useRef(false);
  const live = useRef(true);
  const show = () => {
    if (!live.current) return;
    place();
    // One frame later, so the camera has moved before the cover goes.
    requestAnimationFrame(() => {
      if (live.current) setShown(true);
    });
  };
  useEffect(() => {
    live.current = true;
    // A map that never says it is ready, or never finishes drawing (no signal), is shown anyway.
    const t = setTimeout(show, MAP_SHOWN_BY_MS);
    return () => {
      live.current = false;
      clearTimeout(t);
    };
  }, []);
  // Changes glide only on a map the person can see; before that the map is simply put there.
  useEffect(() => {
    if (!(w > 0 && h > 0)) return;
    if (!shown) {
      if (ready.current) place();
      return;
    }
    ref.current?.animateToRegion(fitRegion(center, zoom, w, h), glide);
  }, [center.latitude, center.longitude, zoom, w, h, shown]);
  if (!size) {
    return (
      <View
        style={[s.box, style]}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) setSize({ w: width, h: height });
        }}
      />
    );
  }
  return (
    <View
      style={[s.box, style]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0 && (Math.abs(width - w) > 1 || Math.abs(height - h) > 1)) setSize({ w: width, h: height });
      }}
    >
      <MapView
        ref={ref}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        {...startAt(center, cameraZoom(zoom, h, center.latitude), fitRegion(center, zoom, w, h))}
        customMapStyle={QUIET}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsUserLocation={showsUser}
        showsMyLocationButton={false}
        showsPointsOfInterests={false}
        onMapReady={() => {
          ready.current = true;
          place();
          // Drawn streets are worth a short wait; a slow network is not worth a long one.
          setTimeout(show, MAP_DRAWN_BY_MS);
        }}
        onMapLoaded={show}
      >
        {path && path.length > 1 ? <Polyline coordinates={path} strokeColor={colour.ink} strokeWidth={5} /> : null}
        {home ? (
          <Marker coordinate={home} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <HomeDot />
          </Marker>
        ) : null}
        {(dots ?? []).map((d, i) => (
          <Marker key={`d${i}`} coordinate={d} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <TechDot />
          </Marker>
        ))}
        {other ? (
          <Marker coordinate={other.point} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={s.other}>
              {other.letter ? <Text style={s.otherText}>{other.letter}</Text> : <PersonMark />}
            </View>
          </Marker>
        ) : null}
        {pin ? (
          <Marker coordinate={pin} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={false}>
            <Pin />
          </Marker>
        ) : null}
      </MapView>
      {shown ? null : <View style={[StyleSheet.absoluteFill, s.cover]} pointerEvents="none" />}
    </View>
  );
}


/** What Where (Post a job, step 2) can ask of the map it shows. */
export type StageApi = { goTo: (p: Point) => void };

/**
 * The map that fills Post a job's Where step, inDrive's way: the pin stays in
 * the middle and lifts while the map moves under it, and settles when it
 * stops. `onMove` is told the moment the map starts moving; `onIdle` where
 * the pin is once it stops (Where then asks the phone's map service what is
 * there). `pinOffset` lifts the middle above the card at the foot.
 */
export const MapStage = forwardRef<StageApi, { start: Point; pinOffset?: number; onMove?: () => void; onIdle: (p: Point) => void }>(function MapStage({ start, pinOffset = 0, onMove, onIdle }, ref) {
  const map = useRef<MapView>(null);
  const [moving, setMoving] = useState(false);
  const { width: wide } = useWindowDimensions();
  useImperativeHandle(ref, () => ({ goTo: (p: Point) => map.current?.animateToRegion(near(p, 0.004), 500) }), []);
  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        {...startAt(start, cameraZoomAcross(0.005, wide), near(start, 0.005))}
        customMapStyle={QUIET}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsMyLocationButton={false}
        mapPadding={{ top: 0, left: 0, right: 0, bottom: pinOffset * 2 }}
        onRegionChange={() => {
          if (!moving) {
            setMoving(true);
            onMove?.();
          }
        }}
        onRegionChangeComplete={(r) => {
          setMoving(false);
          onIdle({ latitude: r.latitude, longitude: r.longitude });
        }}
      />
      <View style={[s.centre, { paddingBottom: 46 + pinOffset * 2 }]} pointerEvents="none">
        {/* Lifted while the map moves, by transform only; its shadow stays on the spot. */}
        <View style={{ transform: [{ translateY: moving ? -12 : 0 }] }}>
          <Pin />
        </View>
      </View>
      <View style={[s.centre, { paddingBottom: pinOffset * 2 }]} pointerEvents="none">
        <View style={s.spot} />
      </View>
    </View>
  );
});

/**
 * "Move the map until the pin is on your house." The pin stays in the middle
 * and the map moves under it, the way every ride app does it. Confirming
 * hands back the spot under the pin; nothing is saved until the job is posted.
 */
export function PinPicker({ start, onConfirm, onCancel }: { start: Point; onConfirm: (p: Point) => void; onCancel: () => void }) {
  const insets = useSafeAreaInsets();
  const ref = useRef<MapView>(null);
  const [here, setHere] = useState<Point>(start);
  const { width: wide } = useWindowDimensions();
  const [note, setNote] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);

  async function findMe() {
    setNote(null);
    setFinding(true);
    const p = await askPosition();
    setFinding(false);
    if (p === 'refused') return setNote('Allow location in your phone settings, or move the map by hand.');
    if (!p) return setNote('Your location could not be found. Move the map by hand.');
    setHere(p);
    ref.current?.animateToRegion(near(p, 0.004), 500);
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colour.canvas }}>
        <MapView
          ref={ref}
          style={StyleSheet.absoluteFill}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          {...startAt(start, cameraZoomAcross(0.006, wide), near(start, 0.006))}
          customMapStyle={QUIET}
          rotateEnabled={false}
          pitchEnabled={false}
          toolbarEnabled={false}
          showsMyLocationButton={false}
          onRegionChangeComplete={(r) => setHere({ latitude: r.latitude, longitude: r.longitude })}
        />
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
          {note ? <Text style={s.note}>{note}</Text> : null}
          <Button kind="outline" icon="pin" label={finding ? 'Finding you…' : 'Use where I am now'} busy={finding} onPress={findMe} />
          <Button label="Confirm this spot" onPress={() => onConfirm(here)} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: colour.tile },
  cover: { backgroundColor: colour.tile },
  pin: { alignItems: 'center' },
  pinHead: { width: 34, height: 34, borderRadius: 17, backgroundColor: colour.yellow, borderWidth: 3, borderColor: colour.ink, alignItems: 'center', justifyContent: 'center' },
  pinSlot: { width: 16, height: 5, borderRadius: 3, backgroundColor: colour.ink, transform: [{ rotate: '-30deg' }] },
  pinStem: { width: 3, height: 12, backgroundColor: colour.ink, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  // The pin's foot, not its middle, sits on the centre of the map.
  centre: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 46 },
  pickerTop: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colour.white, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 3px 10px rgba(20, 23, 26, 0.18)' },
  bubble: { flex: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 16, backgroundColor: colour.white, boxShadow: '0px 3px 10px rgba(20, 23, 26, 0.18)' },
  bubbleText: { fontFamily: font.bodySemi, fontSize: 14, color: colour.ink },
  pickerBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 10, paddingHorizontal: 16, paddingTop: 16, backgroundColor: colour.white, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  other: { width: 40, height: 40, borderRadius: 20, backgroundColor: colour.yellow, borderWidth: 3, borderColor: colour.white, alignItems: 'center', justifyContent: 'center' },
  otherText: { fontFamily: font.display, fontSize: 16, color: colour.ink },
  spot: { width: 14, height: 6, borderRadius: 3, backgroundColor: 'rgba(20, 23, 26, 0.3)' },
  note: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: colour.brick },
});
