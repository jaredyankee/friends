import {
  isPlausibleCode,
  isPlausibleEmail,
  requestCode,
  signOut,
  verifyCode,
  type AuthIdentifier,
} from './auth';

const mockSignInWithOtp = jest.fn();
const mockVerifyOtp = jest.fn();
const mockSignOut = jest.fn();

jest.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithOtp: (...args: unknown[]) => mockSignInWithOtp(...args),
      verifyOtp: (...args: unknown[]) => mockVerifyOtp(...args),
      signOut: () => mockSignOut(),
    },
  },
}));

beforeEach(() => jest.clearAllMocks());

describe('requestCode', () => {
  it('returns null when the code was sent', async () => {
    mockSignInWithOtp.mockResolvedValue({ error: null });
    expect(await requestCode({ email: 'a@b.com' })).toBeNull();
  });

  it('surfaces the rate-limit message rather than throwing', async () => {
    // Supabase rejects a second request inside 60s; the screen shows this.
    mockSignInWithOtp.mockResolvedValue({
      error: { message: 'For security purposes, you can only request this after 60 seconds.' },
    });
    expect(await requestCode({ email: 'a@b.com' })).toMatch(/60 seconds/);
  });

  it('does not set shouldCreateUser, so a new address signs up in the same flow', async () => {
    mockSignInWithOtp.mockResolvedValue({ error: null });
    await requestCode({ email: 'new@b.com' });
    expect(mockSignInWithOtp).toHaveBeenCalledWith({ email: 'new@b.com' });
  });
});

describe('verifyCode', () => {
  it("uses type 'email' for an email identifier", async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    expect(await verifyCode({ email: 'a@b.com' }, '123456')).toBeNull();
    expect(mockVerifyOtp).toHaveBeenCalledWith({
      email: 'a@b.com',
      token: '123456',
      type: 'email',
    });
  });

  it("uses type 'sms' for a phone identifier", async () => {
    // Phone is deferred, but the branch is what makes adding it a caller change
    // rather than a rewrite — so it is tested now.
    mockVerifyOtp.mockResolvedValue({ error: null });
    await verifyCode({ phone: '+15551234567' }, '123456');
    expect(mockVerifyOtp).toHaveBeenCalledWith({
      phone: '+15551234567',
      token: '123456',
      type: 'sms',
    });
  });

  it('returns the message for a wrong code', async () => {
    mockVerifyOtp.mockResolvedValue({ error: { message: 'Token has expired or is invalid' } });
    expect(await verifyCode({ email: 'a@b.com' }, '000000')).toBe(
      'Token has expired or is invalid',
    );
  });

  it('accepts an identifier built elsewhere without narrowing surprises', async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    const id: AuthIdentifier = { email: 'a@b.com' };
    expect(await verifyCode(id, '123456')).toBeNull();
  });
});

describe('signOut', () => {
  it('returns null on success and the message on failure', async () => {
    mockSignOut.mockResolvedValue({ error: null });
    expect(await signOut()).toBeNull();
    mockSignOut.mockResolvedValue({ error: { message: 'network' } });
    expect(await signOut()).toBe('network');
  });
});

describe('isPlausibleCode', () => {
  it('accepts the configurable 6-10 digit range, not just six', () => {
    // Hardcoding six would reject a valid code from a project configured longer.
    expect(isPlausibleCode('123456')).toBe(true);
    expect(isPlausibleCode('1234567890')).toBe(true);
  });

  it('rejects short, long and non-numeric input', () => {
    expect(isPlausibleCode('12345')).toBe(false);
    expect(isPlausibleCode('12345678901')).toBe(false);
    expect(isPlausibleCode('12345a')).toBe(false);
    expect(isPlausibleCode('')).toBe(false);
  });
});

describe('isPlausibleEmail', () => {
  it('accepts an ordinary address and tolerates surrounding space', () => {
    expect(isPlausibleEmail('a@b.com')).toBe(true);
    expect(isPlausibleEmail('  a@b.com  ')).toBe(true);
  });

  it('rejects obvious non-addresses', () => {
    for (const bad of ['', 'a', 'a@', '@b.com', 'a@b', 'a b@c.com']) {
      expect(isPlausibleEmail(bad)).toBe(false);
    }
  });
});
