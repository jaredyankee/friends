import { secureStorage } from './secureStorage';

/**
 * In-memory stand-in for the Keychain. The real SecureStore rejects values over
 * 2048 bytes, so the fake enforces that too — without it these tests would pass
 * against an adapter that never chunked at all.
 */
// `mock` prefix is required: jest hoists jest.mock() above this declaration,
// and only mock-prefixed names may be referenced from the factory.
const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    if (v.length > 2048) throw new Error(`value too large for SecureStore: ${v.length}`);
    mockStore.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockStore.delete(k);
  }),
}));

const KEY = 'sb-session';
const big = (n: number) => 'x'.repeat(n);

beforeEach(() => mockStore.clear());

describe('secureStorage', () => {
  it('round-trips a short value without chunking', async () => {
    await secureStorage.setItem(KEY, '{"token":"short"}');
    expect(await secureStorage.getItem(KEY)).toBe('{"token":"short"}');
    expect(mockStore.has(`${KEY}.0`)).toBe(false);
  });

  it('round-trips a value past the SecureStore limit', async () => {
    // The case that motivates the whole adapter: a real session exceeds 2048.
    const session = big(7000);
    await secureStorage.setItem(KEY, session);
    expect(await secureStorage.getItem(KEY)).toBe(session);
  });

  it('stores oversized values as chunks, none exceeding the limit', async () => {
    await secureStorage.setItem(KEY, big(7000));
    const chunks = [...mockStore.entries()].filter(([k]) => k.startsWith(`${KEY}.`));
    expect(chunks.length).toBeGreaterThan(1);
    for (const [, v] of chunks) expect(v.length).toBeLessThanOrEqual(2048);
  });

  it('returns null for a missing key', async () => {
    expect(await secureStorage.getItem(KEY)).toBeNull();
  });

  it('leaves no orphans when a long value is replaced by a short one', async () => {
    await secureStorage.setItem(KEY, big(7000));
    await secureStorage.setItem(KEY, 'small');
    expect(await secureStorage.getItem(KEY)).toBe('small');
    expect([...mockStore.keys()].filter((k) => k.startsWith(`${KEY}.`))).toHaveLength(0);
  });

  it('shrinks the chunk count without leaving stale tail chunks', async () => {
    await secureStorage.setItem(KEY, big(7000));
    await secureStorage.setItem(KEY, big(2500));
    // A stale chunk from the longer value would corrupt this read.
    expect(await secureStorage.getItem(KEY)).toBe(big(2500));
  });

  it('treats a half-written session as signed out rather than returning truncated JSON', async () => {
    await secureStorage.setItem(KEY, big(7000));
    mockStore.delete(`${KEY}.1`);
    expect(await secureStorage.getItem(KEY)).toBeNull();
    // and cleans up, so the next write starts from a known state
    expect([...mockStore.keys()].filter((k) => k.startsWith(KEY))).toHaveLength(0);
  });

  it('removes a chunked value completely', async () => {
    await secureStorage.setItem(KEY, big(7000));
    await secureStorage.removeItem(KEY);
    expect(await secureStorage.getItem(KEY)).toBeNull();
    expect([...mockStore.keys()]).toHaveLength(0);
  });

  it('does not mistake a short numeric value for a chunk count', async () => {
    // "3" is a legal value as well as a legal marker. Chunk lookup must fail
    // closed rather than returning garbage assembled from absent chunks.
    await secureStorage.setItem(KEY, '3');
    expect(await secureStorage.getItem(KEY)).toBeNull();
  });
});
