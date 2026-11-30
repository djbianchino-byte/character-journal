import { createClient, type User } from '@supabase/supabase-js';

import { readStorage, removeStorage, writeStorage } from './storage';

const SUPABASE_URL = 'https://hbprqfqbqaalbbnthyxp.supabase.co';
/** Publishable key. It is meant to ship in the app; row level security protects the data. */
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ns9yAbFq_lQCzVsJWO8sVw_AdyaieeS';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: { getItem: readStorage, setItem: writeStorage, removeItem: removeStorage },
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

/** Each device signs in anonymously once. Its membership decides what it can see and add. */
export async function ensureSignedIn(): Promise<User> {
  const { data: existing } = await supabase.auth.getSession();
  if (existing.session) {
    return existing.session.user;
  }
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    throw error ?? new Error('Could not sign in');
  }
  return data.user;
}
