import * as SecureStore from 'expo-secure-store';

/**
 * Session storage for Supabase, backed by the device Keychain/Keystore.
 *
 * Why not AsyncStorage, which Supabase's own React Native guide suggests:
 * AsyncStorage is unencrypted. A Supabase session is a bearer token for the
 * whole account, and this app is heading to the App Store, so it belongs behind
 * the Keychain.
 *
 * Why the chunking: SecureStore rejects values over 2048 bytes. A Supabase
 * session carries access and refresh JWTs plus the user object and routinely
 * exceeds that, so a naive adapter works in development and then fails for a
 * user whose token happens to be longer. We split on write and reassemble on
 * read.
 *
 * Layout for key K:
 *   K          -> "<chunkCount>" when chunked, or the whole value when it fits
 *   K.0 .. K.n -> the pieces
 *
 * A short value is stored directly under K, so the common case stays a single
 * read. The count marker is distinguishable from a real value because sessions
 * are JSON objects and never a bare integer.
 */

// SecureStore's documented ceiling is 2048 bytes; leave room for the key and
// any platform overhead rather than sitting exactly on the limit.
const CHUNK_SIZE = 1800;

const chunkKey = (key: string, i: number) => `${key}.${i}`;

function isChunkCount(raw: string): number | null {
  if (!/^\d{1,4}$/.test(raw)) return null;
  const n = Number(raw);
  return n > 0 ? n : null;
}

/** Remove a key's chunks. Tolerates gaps: deletion is best-effort cleanup. */
async function deleteChunks(key: string, count: number): Promise<void> {
  const deletions: Promise<void>[] = [];
  for (let i = 0; i < count; i += 1) {
    deletions.push(SecureStore.deleteItemAsync(chunkKey(key, i)));
  }
  await Promise.all(deletions);
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const head = await SecureStore.getItemAsync(key);
    if (head === null) return null;

    const count = isChunkCount(head);
    if (count === null) return head;

    const parts = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(chunkKey(key, i))),
    );

    // A missing chunk means a half-written or half-deleted session. Returning a
    // truncated string would hand Supabase corrupt JSON; treat it as signed out.
    if (parts.some((p) => p === null)) {
      await this.removeItem(key);
      return null;
    }

    return parts.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    // Clear any previous chunks first, or shrinking from 3 chunks to 1 leaves
    // orphans that a later read could mistake for live data.
    const previous = await SecureStore.getItemAsync(key);
    if (previous !== null) {
      const previousCount = isChunkCount(previous);
      if (previousCount !== null) await deleteChunks(key, previousCount);
    }

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }

    // Write the pieces before the marker: if this is interrupted, the marker is
    // absent and the old value stands, rather than pointing at pieces that do
    // not exist yet.
    await Promise.all(chunks.map((part, i) => SecureStore.setItemAsync(chunkKey(key, i), part)));
    await SecureStore.setItemAsync(key, String(chunks.length));
  },

  async removeItem(key: string): Promise<void> {
    const head = await SecureStore.getItemAsync(key);
    if (head !== null) {
      const count = isChunkCount(head);
      if (count !== null) await deleteChunks(key, count);
    }
    await SecureStore.deleteItemAsync(key);
  },
};
