import { supabase } from '../../lib/supabase';

/**
 * Passwordless auth. One code, no password, no deep link.
 *
 * A magic *link* would need URL-scheme handling that can only be verified on a
 * real device build (M5), so the emailed code is what we send instead — the
 * template carries {{ .Token }} rather than a link.
 *
 * The identifier is a parameter rather than baked into each function so phone
 * OTP is a caller change, not a rewrite: Supabase's verifyOtp takes the same
 * shape, differing only in `type`. Phone is deferred because US SMS needs A2P
 * 10DLC carrier registration — see docs/roadmap.md.
 *
 * Each call returns an error message or null. These are expected outcomes —
 * a mistyped code, a rate limit — not exceptions.
 */

export type AuthIdentifier = { email: string } | { phone: string };

/** Supabase rejects a second request inside this window; the UI mirrors it. */
export const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Sends a sign-in code, creating the account if the identifier is new.
 * Sign-up and sign-in are deliberately one flow — that is the point of OTP,
 * and a separate "register" screen would only add a way to get it wrong.
 */
export async function requestCode(id: AuthIdentifier): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp(id);
  return error?.message ?? null;
}

export async function verifyCode(id: AuthIdentifier, token: string): Promise<string | null> {
  const { error } =
    'email' in id
      ? await supabase.auth.verifyOtp({ email: id.email, token, type: 'email' })
      : await supabase.auth.verifyOtp({ phone: id.phone, token, type: 'sms' });
  return error?.message ?? null;
}

export async function signOut(): Promise<string | null> {
  const { error } = await supabase.auth.signOut();
  return error?.message ?? null;
}

/**
 * Codes are 6 digits by default but the length is configurable (6-10) in the
 * project's email provider settings, so the input accepts the range rather than
 * hardcoding six and silently rejecting a valid code.
 */
export const OTP_MIN_LENGTH = 6;
export const OTP_MAX_LENGTH = 10;

export function isPlausibleCode(value: string): boolean {
  return new RegExp(`^\\d{${OTP_MIN_LENGTH},${OTP_MAX_LENGTH}}$`).test(value);
}

/** Trivial but easy to get wrong, and the sign-in screen gates on it. */
export function isPlausibleEmail(value: string): boolean {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}
