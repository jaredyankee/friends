// Supabase's React Native guidance calls for this polyfill: supabase-js uses
// URL and URLSearchParams internally, and Hermes' implementation has historically
// been incomplete. Cheap insurance for something that would only fail at runtime
// on a device, which is exactly what cannot be tested from CI.
import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import type { Database } from './database.types';
import { secureStorage } from '../features/auth/secureStorage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Fail loudly at startup rather than with an opaque network error later. These
// are inlined at build time, so a missing value means the build was made without
// a .env file — see .env.example.
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Copy .env.example to .env.local and fill in your project values.',
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    // No URL-based session detection: that is for browser OAuth redirects, and
    // leaving it on makes supabase-js poke at window.location, which does not
    // exist here.
    detectSessionInUrl: false,
  },
});

// Supabase refreshes tokens on a timer, and that timer should not run while the
// app is backgrounded — iOS suspends it anyway, and a refresh fired against a
// dead socket surfaces as a spurious auth error on resume.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    void supabase.auth.startAutoRefresh();
  } else {
    void supabase.auth.stopAutoRefresh();
  }
});
