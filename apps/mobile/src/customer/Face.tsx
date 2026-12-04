import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSignedUrls } from '../post/RemoteMedia';
import { supabase } from '../supabase';
import { colour } from '../theme';

/** What may truthfully be said about who he is (D37). Never "identity checked" unless a service checked it. */
export type IdentityLine = { kind: 'verified' | 'hand' | 'staff' | 'phone' | 'none'; on?: string };

const dayOf = (d: string) =>
  new Date(`${d}T12:00:00+05:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });

export function identityWords(id: IdentityLine | null | undefined): string {
  if (id?.kind === 'verified') return 'Identity verified';
  // A171: Pechkas looked at his card itself. True, and never called "verified".
  if (id?.kind === 'hand') return 'CNIC checked by Pechkas';
  if (id?.kind === 'staff' && id.on) return `Identity seen by Pechkas staff on ${dayOf(id.on)}`;
  return 'Phone number checked';
}

/**
 * A technician is shown by his photo, never by a letter (A174, the owner, 4
 * December 2026). The photo is the one he cannot change after his first job,
 * so the customer can check it at her door. Until it loads, or for an account
 * from before photos were required, a plain person shape: the same for
 * everybody, so nobody mistakes it for him.
 *
 * `ring` draws a border of that colour round it (overlapping faces in a row).
 */
export function Face({ path, name, size = 56, ring }: { path?: string | null; name: string; size?: number; ring?: string }) {
  const urls = useSignedUrls(path ? [{ kind: 'photo', path, seconds: null }] : []);
  const uri = path ? urls[path] : undefined;
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size, borderRadius: size / 2, ...(ring ? { borderWidth: 2, borderColor: ring } : null) };
  // A photo that cannot be loaded (bad signal) shows the person shape, never an empty space.
  if (uri && !failed) {
    return <Image source={{ uri }} style={[s.photo, box]} accessibilityLabel={name ? `Photo of ${name}` : 'Photo of a technician'} onError={() => setFailed(true)} />;
  }
  const inner = size - (ring ? 4 : 0);
  const head = inner * 0.36;
  const body = inner * 0.78;
  return (
    <View style={[s.avatar, box]} accessibilityLabel={name ? `${name}, photo not shown` : 'A technician, photo not shown'}>
      <View style={[s.shape, { width: head, height: head, borderRadius: head / 2, top: inner * 0.2 }]} />
      <View style={[s.shape, { width: body, height: body, borderRadius: body / 2, top: inner * 0.62 }]} />
    </View>
  );
}

/**
 * His own photo, for his own menu, Settings and Delete account: asked as each opens (and again
 * whenever `when` changes), the last answer shown meanwhile. Null until it is known, or when he
 * has none. A customer has no photo and is never asked for one.
 */
let mine: { id: string; path: string | null } | null = null;
export function useMyFace(userId: string | null | undefined, pro: boolean, when?: unknown): string | null {
  const [path, setPath] = useState<string | null>(mine && mine.id === userId ? mine.path : null);
  useEffect(() => {
    if (!userId || !pro || !supabase) return setPath(null);
    let live = true;
    supabase.rpc('my_face').then(({ data, error }) => {
      if (!live || error) return;
      mine = { id: userId, path: typeof data === 'string' ? data : null };
      setPath(mine.path);
    });
    return () => {
      live = false;
    };
  }, [userId, pro, when]);
  return path;
}

const s = StyleSheet.create({
  photo: { backgroundColor: colour.tile },
  avatar: { backgroundColor: colour.tile, alignItems: 'center', overflow: 'hidden' },
  shape: { position: 'absolute', backgroundColor: colour.steel, opacity: 0.55 },
});
