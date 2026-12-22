import { Redirect, Stack } from 'expo-router';

import { useSession } from '../../features/auth/SessionProvider';

export default function AuthLayout() {
  const { session, isLoading } = useSession();

  if (isLoading) return null;
  // Already signed in: don't let a stale deep link show the sign-in form.
  if (session) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
