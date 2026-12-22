import { Redirect, Tabs } from 'expo-router';

import { useSession } from '../../features/auth/SessionProvider';

/**
 * Three modes for the MVP — see CLAUDE.md. Chat is the deferred fourth (P2).
 * Don't add a fifth.
 *
 * The guard here is the real one. app/index.tsx only decides where a cold start
 * lands; without this, a deep link or a sign-out mid-session would leave the
 * tabs mounted and querying as nobody.
 *
 * No icons yet: @expo/vector-icons conflicts with the pinned React version in
 * this SDK, and tab iconography is polish (P3).
 */
export default function TabsLayout() {
  const { session, isLoading } = useSession();

  if (isLoading) return null;
  if (!session) return <Redirect href="/sign-in" />;

  return (
    <Tabs screenOptions={{ headerShown: true }}>
      <Tabs.Screen name="calendar/index" options={{ title: 'Calendar' }} />
      <Tabs.Screen name="form/index" options={{ title: 'Form' }} />
      <Tabs.Screen name="account/index" options={{ title: 'Account' }} />
    </Tabs>
  );
}
