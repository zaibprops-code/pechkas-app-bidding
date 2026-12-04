import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Updates from 'expo-updates';
import { useSegments } from 'expo-router';
import { LOOK_EVERY_MS, startsNow } from '../freshcopy';

const TRIED = 'pechkas.freshcopy.tried';
const OPENED_AT = Date.now();

/**
 * Starts a waiting update by itself where nothing can be lost; the rule is
 * `startsNow()` in src/freshcopy.ts. Draws nothing. A build without updates
 * (the browser, a local copy) does nothing at all.
 */
export function FreshCopy() {
  if (Platform.OS === 'web' || !Updates.isEnabled) return null;
  return <Watch />;
}

function Watch() {
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  const segments = useSegments() as string[];
  const at = `${segments[0] ?? ''}/${segments[1] ?? ''}`;
  // undefined until the phone has said which update it already started itself.
  const [tried, setTried] = useState<string | null | undefined>(undefined);
  const leftAt = useRef<number | null>(null);
  const lookedAt = useRef(OPENED_AT);
  const starting = useRef(false);
  const pendingId = isUpdatePending ? (downloadedUpdate?.updateId ?? null) : null;
  // The newest values, for the listener below, which is added once.
  const now = useRef({ pendingId, tried, at });
  now.current = { pendingId, tried, at };

  useEffect(() => {
    AsyncStorage.getItem(TRIED)
      .then((v) => setTried(v))
      .catch(() => setTried(null));
  }, []);

  const tryStart = (awayMs: number | null) => {
    const n = now.current;
    if (starting.current || n.tried === undefined) return;
    if (!startsNow({ pendingId: n.pendingId, triedId: n.tried, segments: n.at.split('/'), openMs: Date.now() - OPENED_AT, awayMs })) return;
    starting.current = true;
    // Written down first: an update that cannot start is never tried twice from here.
    AsyncStorage.setItem(TRIED, n.pendingId as string)
      .catch(() => {})
      .then(() => Updates.reloadAsync())
      .catch(() => {
        starting.current = false;
      });
  };

  // Just fetched, or just read what was tried, or moved to another screen soon after opening.
  useEffect(() => {
    tryStart(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingId, tried, at]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        if (leftAt.current === null) leftAt.current = Date.now();
        return;
      }
      const away = leftAt.current === null ? null : Date.now() - leftAt.current;
      leftAt.current = null;
      tryStart(away);
      // A copy left open for days still finds a new update: looked for here, fetched quietly, started by the rule above.
      if (!now.current.pendingId && Date.now() - lookedAt.current >= LOOK_EVERY_MS) {
        lookedAt.current = Date.now();
        Updates.checkForUpdateAsync()
          .then((r) => (r.isAvailable ? Updates.fetchUpdateAsync() : null))
          .catch(() => {});
      }
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
