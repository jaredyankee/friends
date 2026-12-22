import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { FormField } from '../../components/FormField';
import {
  OTP_MAX_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  isPlausibleCode,
  isPlausibleEmail,
  requestCode,
  verifyCode,
} from '../../features/auth/auth';

/**
 * One screen, two steps: ask for an email, then for the code it was sent.
 *
 * There is no separate sign-up. With OTP the two are the same operation, and
 * splitting them only creates a way for someone to pick the wrong one.
 *
 * On success this screen does nothing: onAuthStateChange fires, SessionProvider
 * updates, and (auth)/_layout redirects. Navigating from here as well would
 * race that.
 */
export default function SignInScreen() {
  const isDark = useColorScheme() === 'dark';
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Mirrors the server's own 60s limit so a second tap gives an immediate,
  // honest "wait 45s" instead of a round-trip that fails.
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (cooldown <= 0) return;
    timer.current = setInterval(() => setCooldown((n) => Math.max(0, n - 1)), 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [cooldown > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send() {
    if (!isPlausibleEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    setError(null);
    const message = await requestCode({ email: email.trim() });
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    setStep('code');
    setCooldown(RESEND_COOLDOWN_SECONDS);
  }

  async function submitCode() {
    if (!isPlausibleCode(code)) {
      setError('Enter the code from your email.');
      return;
    }
    setBusy(true);
    setError(null);
    const message = await verifyCode({ email: email.trim() }, code);
    setBusy(false);
    // No navigation on success — the session listener handles it.
    if (message) setError(message);
  }

  const text = isDark ? styles.textDark : styles.textLight;
  const muted = isDark ? styles.mutedDark : styles.mutedLight;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.flex, isDark ? styles.bgDark : styles.bgLight]}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, text]}>Friends</Text>
        <Text style={[styles.subtitle, muted]}>
          {step === 'email'
            ? 'Enter your email and we’ll send you a sign-in code.'
            : `We sent a code to ${email.trim()}.`}
        </Text>

        {step === 'email' ? (
          <FormField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="you@example.com"
            editable={!busy}
            onSubmitEditing={() => void send()}
            returnKeyType="go"
          />
        ) : (
          <FormField
            label="Sign-in code"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            autoComplete="one-time-code"
            keyboardType="number-pad"
            maxLength={OTP_MAX_LENGTH}
            placeholder="123456"
            editable={!busy}
            onSubmitEditing={() => void submitCode()}
            returnKeyType="go"
            hint="Check your spam folder if it hasn’t arrived."
          />
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => void (step === 'email' ? send() : submitCode())}
          style={({ pressed }) => [styles.button, (pressed || busy) && styles.buttonPressed]}
        >
          {busy ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>{step === 'email' ? 'Send code' : 'Sign in'}</Text>
          )}
        </Pressable>

        {step === 'code' ? (
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              disabled={busy || cooldown > 0}
              onPress={() => void send()}
            >
              <Text style={[styles.link, (busy || cooldown > 0) && styles.linkDisabled]}>
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => {
                setStep('email');
                setCode('');
                setError(null);
              }}
            >
              <Text style={styles.link}>Use a different email</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Literal colors: the theme system lands in P3. Flagged so this is not read as
// precedent — CLAUDE.md forbids literals in shipped components.
const styles = StyleSheet.create({
  flex: { flex: 1 },
  bgDark: { backgroundColor: '#0f0f12' },
  bgLight: { backgroundColor: '#f7f7f9' },
  content: { flexGrow: 1, gap: 16, justifyContent: 'center', padding: 24 },
  title: { fontSize: 32, fontWeight: '700' },
  subtitle: { fontSize: 15, marginBottom: 8 },
  textDark: { color: '#f2f2f5' },
  textLight: { color: '#16161a' },
  mutedDark: { color: '#9a9aa6' },
  mutedLight: { color: '#6b6b76' },
  error: { color: '#d7263d', fontSize: 14 },
  button: {
    alignItems: 'center',
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 16,
  },
  buttonPressed: { opacity: 0.7 },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  footer: { alignItems: 'center', gap: 12, marginTop: 8 },
  link: { color: '#4f46e5', fontSize: 14, fontWeight: '500' },
  linkDisabled: { opacity: 0.5 },
});
