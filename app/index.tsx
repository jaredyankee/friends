import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { isOnboarded } from '../features/auth/useProfile';
import { useSession } from '../features/auth/SessionProvider';

/**
 * The only place that decides where a cold start lands.
 *
 * Waiting on isLoading is load-bearing: the session lives in SecureStore and
 * takes a moment to read, so routing on `session === null` immediately would
 * bounce an already-signed-in user to sign-in on every launch.
 */
export default function Index() {
  const { session, isLoading } = useSession();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!session) return <Redirect href="/sign-in" />;
  if (!isOnboarded(session.user)) return <Redirect href="/onboarding" />;
  return <Redirect href="/calendar" />;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
