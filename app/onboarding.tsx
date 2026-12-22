import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
} from 'react-native';

import { FormField } from '../components/FormField';
import { useSession } from '../features/auth/SessionProvider';
import { markOnboarded, useProfile, type Profile } from '../features/auth/useProfile';
import { supabase } from '../lib/supabase';

/** Postgres unique_violation — here, a handle someone else already has. */
const UNIQUE_VIOLATION = '23505';

const HANDLE_PATTERN = /^[a-z0-9_]{3,30}$/;

/**
 * First run. The profiles row already exists — handle_new_user created it at
 * sign-up with a handle derived from the email — so this edits defaults rather
 * than creating anything.
 *
 * Split in two on purpose: the form seeds its fields from the profile, and
 * seeding state from an effect causes a cascading render. The form only mounts
 * once the profile has loaded, so useState initialisers are enough.
 */
export default function OnboardingScreen() {
  const isDark = useColorScheme() === 'dark';
  const { session, isLoading: sessionLoading } = useSession();
  const { data: profile, isLoading } = useProfile(session?.user.id);

  // Reachable by deep link, so it guards itself rather than trusting index.tsx.
  if (sessionLoading) return null;
  if (!session) return <Redirect href="/sign-in" />;

  if (isLoading || !profile) {
    return (
      <ScrollView contentContainerStyle={[styles.content, isDark ? styles.bgDark : styles.bgLight]}>
        <ActivityIndicator />
      </ScrollView>
    );
  }

  return <OnboardingForm profile={profile} userId={session.user.id} />;
}

function OnboardingForm({ profile, userId }: { profile: Profile; userId: string }) {
  const isDark = useColorScheme() === 'dark';
  const queryClient = useQueryClient();

  const [handle, setHandle] = useState(profile.handle);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The device knows the zone; asking would be a worse default than reading it.
  // Stored because every rendered time is relative to a zone, and an item's own
  // zone is what recurrence expands in — see the time rules in CLAUDE.md.
  const [timeZone] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  });

  async function save() {
    const cleanHandle = handle.trim().toLowerCase();
    const cleanName = displayName.trim();

    if (!HANDLE_PATTERN.test(cleanHandle)) {
      setError('Handles are 3–30 characters: lowercase letters, numbers and underscores.');
      return;
    }
    if (cleanName.length === 0) {
      setError('Enter the name your friends will see.');
      return;
    }

    setBusy(true);
    setError(null);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ handle: cleanHandle, display_name: cleanName, time_zone: timeZone })
      .eq('id', userId);

    if (updateError) {
      setBusy(false);
      // Translate the constraint rather than showing a raw Postgres error.
      setError(
        updateError.code === UNIQUE_VIOLATION
          ? `“${cleanHandle}” is taken. Try another.`
          : updateError.message,
      );
      return;
    }

    const metadataError = await markOnboarded();
    if (metadataError) {
      setBusy(false);
      setError(metadataError);
      return;
    }

    // The profile is cached by user id, and it just changed underneath.
    await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    setBusy(false);
    router.replace('/calendar');
  }

  const text = isDark ? styles.textDark : styles.textLight;
  const muted = isDark ? styles.mutedDark : styles.mutedLight;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.flex, isDark ? styles.bgDark : styles.bgLight]}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, text]}>Set up your profile</Text>
        <Text style={[styles.subtitle, muted]}>
          Your friends find you by handle and see you by name.
        </Text>

        <FormField
          label="Handle"
          value={handle}
          onChangeText={(v) => setHandle(v.replace(/[^A-Za-z0-9_]/g, '').toLowerCase())}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
          maxLength={30}
          placeholder="jared"
          hint="Lowercase letters, numbers and underscores."
        />

        <FormField
          label="Display name"
          value={displayName}
          onChangeText={setDisplayName}
          editable={!busy}
          maxLength={80}
          placeholder="Jared"
        />

        <Text style={[styles.zone, muted]}>
          Time zone: {timeZone} — detected from your device. You can change it later in Account.
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => void save()}
          style={({ pressed }) => [styles.button, (pressed || busy) && styles.buttonPressed]}
        >
          {busy ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Continue</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bgDark: { backgroundColor: '#0f0f12' },
  bgLight: { backgroundColor: '#f7f7f9' },
  content: { flexGrow: 1, gap: 16, justifyContent: 'center', padding: 24 },
  title: { fontSize: 28, fontWeight: '700' },
  subtitle: { fontSize: 15, marginBottom: 8 },
  zone: { fontSize: 13 },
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
  },
  buttonPressed: { opacity: 0.7 },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
