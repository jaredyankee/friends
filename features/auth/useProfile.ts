import type { User } from '@supabase/supabase-js';
import { useQuery } from '@tanstack/react-query';

import type { Tables } from '../../lib/database.types';
import { supabase } from '../../lib/supabase';

export type Profile = Tables<'profiles'>;

/**
 * The signed-in user's own profile row, created by the handle_new_user trigger
 * at sign-up. The trigger derives a handle from the email address, so a profile
 * always exists; onboarding is about replacing those defaults, not creating it.
 *
 * Keyed by user id: availability and visibility are viewer-dependent throughout
 * this app, so caches must never be shared between accounts.
 */
export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['profile', userId],
    enabled: userId !== undefined,
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId as string)
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

/**
 * Onboarding completion, recorded in the auth user's metadata.
 *
 * Deliberately not inferred from the profile row. The obvious heuristics are all
 * wrong: the trigger always creates a handle (derived from the email), so "has a
 * handle" is never false, and "time zone is not UTC" traps anyone genuinely in
 * UTC — London in winter, Reykjavik, Accra — in onboarding forever.
 *
 * Metadata rather than a column because it needs no migration and no type
 * regeneration, and completion is not a security boundary: a user who forged the
 * flag would only skip a form they can reopen from Account. If it ever needs to
 * be queryable server-side it becomes a column on profiles.
 */
export function isOnboarded(user: User | null | undefined): boolean {
  if (!user) return false;
  return typeof user.user_metadata?.onboarded_at === 'string';
}

/** Marks onboarding done. Returns an error message, or null on success. */
export async function markOnboarded(): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({
    data: { onboarded_at: new Date().toISOString() },
  });
  return error?.message ?? null;
}
