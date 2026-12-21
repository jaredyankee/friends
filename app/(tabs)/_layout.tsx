import { Tabs } from 'expo-router';

/**
 * Three modes for the MVP — see CLAUDE.md. Chat is the deferred fourth (P2);
 * friends already have group chats better than anything we'd build, and it wants
 * push notifications to be worth having. Don't add a fifth.
 *
 * No icons yet: @expo/vector-icons conflicts with the pinned React version in
 * this SDK, and tab iconography is polish (P3). Titles carry navigation for now.
 */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: true }}>
      <Tabs.Screen name="calendar/index" options={{ title: 'Calendar' }} />
      <Tabs.Screen name="form/index" options={{ title: 'Form' }} />
      <Tabs.Screen name="account/index" options={{ title: 'Account' }} />
    </Tabs>
  );
}
