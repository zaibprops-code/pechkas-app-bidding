import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, Stack, useSegments, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono/600SemiBold';
import { AccountProvider, useAccount } from '../src/account';
import { routeFor } from '../src/route';
import { useNotificationTaps } from '../src/notifications';
import { colour } from '../src/theme';
import { LaunchScrew } from '../src/components/LaunchScrew';
import { ToastHost } from '../src/components/Toast';
import { MenuHost } from '../src/components/Menu';
import { SwitchCoverHost } from '../src/components/SwitchCover';
import { Trouble } from '../src/components/Trouble';
import { ControlProvider, useControl } from '../src/control';

// Keep the green splash up until the fonts are ready. Then LaunchScrew draws
// the same picture, hides the phone's, and turns the screw until the gate
// below has decided where this person belongs — so the first screen never
// flashes in a fallback typeface or flashes the wrong screen.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, failed] = useFonts({
    BricolageGrotesque_800ExtraBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    IBMPlexMono_600SemiBold,
  });

  // A font that will not load is not a reason to show nobody anything: the
  // system font is ugly, not broken.
  const ready = loaded || Boolean(failed);
  const [decided, setDecided] = useState(false);
  const [launched, setLaunched] = useState(false);
  const onDecided = useCallback(() => setDecided(true), []);
  const onLaunched = useCallback(() => setLaunched(true), []);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <AccountProvider>
       <ControlProvider>
        <StatusBar style="light" />
        <NotificationTaps />
        <Gate onDecided={onDecided} />
        <ToastHost>
         <SwitchCoverHost>
          <MenuHost>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colour.paper },
              }}
            />
          </MenuHost>
         </SwitchCoverHost>
        </ToastHost>
        <OfficeSwitches />
        <LaunchTrouble />
        {launched ? null : <LaunchScrew decided={decided} onDone={onLaunched} />}
       </ControlProvider>
      </AccountProvider>
    </SafeAreaProvider>
  );
}

/**
 * Screens anybody may see without an account: the welcome screen, the steps
 * of signing in, and the safety page — its emergency numbers are offered on
 * the "paused" and "please update" screens to everybody, signed in or not.
 */
const OPEN = new Set(['start', 'sign-in', 'verify', 'auth-callback', 'legal', 'safety', 'goodbye']);
/** Screens a signed-in account may be on before it has a mode and a number. */
const SETTING_UP = new Set(['choose', 'welcome', 'verify', 'auth-callback', 'legal']);

/**
 * Like every big app: nothing opens until you have signed in. A phone with
 * nobody signed in goes to the welcome screen; a signed-in phone that lands
 * on the welcome or sign-in screen goes to its own home; an account that has
 * not finished setting up goes to finish it: "How will you use Pechkas?"
 * when it has no mode yet, the welcome screen when an email account still
 * has no mobile number. The green cover stays up until this has been
 * decided, so the home screen never flashes before the welcome screen.
 */
function Gate({ onDecided }: { onDecided: () => void }) {
  const { ready, session, account, trouble } = useAccount();
  const { checked } = useControl();
  const segments = useSegments() as string[];
  const first = segments[0] ?? '';
  // A new technician gives his name in the application itself (A153), so an
  // account with no mode yet may be on the technician's start and form.
  const applying = first === 'pro' && (segments[1] === 'start' || segments[1] === 'apply');

  useEffect(() => {
    // Wait for the office's switches too (a few seconds at most), so the
    // home screen never flashes up before "paused" or "please update".
    if (!ready || !checked) return;
    let moved = false;
    if (trouble) {
      // We do not know who this is yet: no internet, or Pechkas not
      // answering. Move nobody — "signed out" would be a guess — and let
      // the green lift off the trouble screen, which asks again.
    } else if (!session) {
      if (!OPEN.has(first)) {
        router.replace('/start');
        moved = true;
      }
    } else if (first === 'start' || first === 'sign-in') {
      // Wait for the account: routeFor() needs to know who this is.
      if (account) {
        routeFor(account);
        moved = true;
      }
    } else if (account && (!account.role || account.needs_phone) && !SETTING_UP.has(first) && !applying) {
      router.replace(account.role ? '/welcome' : '/choose');
      moved = true;
    }
    // Give a redirect a moment to draw before the green lifts off it.
    const t = setTimeout(onDecided, moved ? 150 : 0);
    return () => clearTimeout(t);
  }, [ready, session, account, trouble, checked, first, applying, onDecided]);

  return null;
}

/** Rendered beside the Stack, so a tapped notification only navigates once there is somewhere to go. */
function NotificationTaps() {
  useNotificationTaps();
  return null;
}

/** Screens the office's switches never cover: help in an emergency comes first. */
const NEVER_COVERED = new Set(['emergency', 'safety']);

/**
 * "Please update" and "paused", over everything, when the office has
 * switched them on (src/control.tsx). The emergency screen and the safety
 * page are never covered, and both screens offer the emergency numbers. An
 * office login sees through a pause, so the app can be checked before it
 * is lifted; nobody sees through "please update".
 */
function OfficeSwitches() {
  const { tooOld, paused, dbBehind, status, check } = useControl();
  const { account } = useAccount();
  const first = useSegments()[0] ?? '';
  if (NEVER_COVERED.has(first)) return null;
  // An office login sees through a pause, never through "please update" or a
  // database that is behind: the code would break for them too.
  const kind = tooOld ? 'update' : dbBehind ? 'database' : paused && !account?.is_staff ? 'paused' : null;
  if (!kind) return null;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Trouble kind={kind} full note={status?.note} onRetry={check} onSafety={() => router.push('/safety')} />
    </View>
  );
}

/**
 * Opening the app with no internet, or while Pechkas is not answering: the
 * full trouble screen, over whatever was underneath, until an answer comes.
 * It asks again by itself when the connection is back.
 */
function LaunchTrouble() {
  const { trouble, retry } = useAccount();
  if (!trouble) return null;
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Trouble kind={trouble} full onRetry={retry} />
    </View>
  );
}

/**
 * The crash screen. Anything a screen throws while it draws lands here
 * instead of leaving a blank white phone. "Try again" draws the same screen
 * again; "Go to home" starts from the top. The details are on the screen so
 * the owner's screenshot says what went wrong.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <Trouble
      kind="broken"
      full
      detail={error?.message || null}
      onRetry={retry}
      onHome={() => {
        try {
          router.replace('/');
        } catch {
          // Nowhere to go yet: trying again starts from where we were.
        }
        retry();
      }}
    />
  );
}
