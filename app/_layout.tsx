import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { SessionProvider } from '../features/auth/SessionProvider';

/**
 * Root layout. Auth and the tab bar are siblings so signing out swaps the whole
 * tree rather than unwinding a nested stack.
 */
export default function RootLayout() {
  // Created in state, not at module scope: a module-level client is shared
  // across fast-refresh reloads and keeps one user's cached rows alive into the
  // next render. Everything here is viewer-dependent, so that matters.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          {/* Outside both groups: it is neither signed-out nor fully signed-in. */}
          <Stack.Screen name="onboarding" />
        </Stack>
        <StatusBar style="auto" />
      </SessionProvider>
    </QueryClientProvider>
  );
}
