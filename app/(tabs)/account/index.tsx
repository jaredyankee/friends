import { useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { useSession } from '../../../features/auth/SessionProvider';
import { signOut } from '../../../features/auth/auth';
import { useProfile } from '../../../features/auth/useProfile';

export default function AccountScreen() {
  const isDark = useColorScheme() === 'dark';
  const { session } = useSession();
  const { data: profile, isLoading, error } = useProfile(session?.user.id);
  const queryClient = useQueryClient();

  async function handleSignOut() {
    const message = await signOut();
    if (message) return;
    // Everything cached is viewer-specific. Leaving it would show the previous
    // account's rows to whoever signs in next on this device.
    queryClient.clear();
    // No navigation: the session listener redirects.
  }

  const text = isDark ? styles.textDark : styles.textLight;
  const muted = isDark ? styles.mutedDark : styles.mutedLight;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      style={isDark ? styles.bgDark : styles.bgLight}
    >
      {isLoading ? <ActivityIndicator /> : null}

      {error ? <Text style={styles.error}>Couldn’t load your profile: {error.message}</Text> : null}

      {profile ? (
        <View style={styles.card}>
          <Text style={[styles.name, text]}>{profile.display_name}</Text>
          <Text style={[styles.handle, muted]}>@{profile.handle}</Text>
          <Text style={[styles.meta, muted]}>Time zone: {profile.time_zone}</Text>
          <Text style={[styles.meta, muted]}>Default visibility: {profile.default_visibility}</Text>
        </View>
      ) : null}

      <Text style={[styles.note, muted]}>
        Editing your profile, friends, groups and theme land later — see the roadmap. Signing out
        works now.
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={() => void handleSignOut()}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bgDark: { backgroundColor: '#0f0f12' },
  bgLight: { backgroundColor: '#f7f7f9' },
  content: { gap: 16, padding: 24 },
  card: { gap: 4 },
  name: { fontSize: 24, fontWeight: '700' },
  handle: { fontSize: 16 },
  meta: { fontSize: 14 },
  note: { fontSize: 13, lineHeight: 18 },
  error: { color: '#d7263d', fontSize: 14 },
  textDark: { color: '#f2f2f5' },
  textLight: { color: '#16161a' },
  mutedDark: { color: '#9a9aa6' },
  mutedLight: { color: '#6b6b76' },
  button: {
    alignItems: 'center',
    borderColor: '#d7263d',
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonPressed: { opacity: 0.6 },
  buttonText: { color: '#d7263d', fontSize: 16, fontWeight: '600' },
});
