import 'react-native-url-polyfill/auto';

import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import {
  getSecureValue,
  removeSecureValue,
  setSecureValue,
} from '@/lib/local-database';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Web exists for layout verification only. Production relationship data is never persisted
// through the unencrypted web fallback.
export const isSupabaseConfigured = Platform.OS !== 'web' && Boolean(url && publishableKey);

const encryptedStorage = {
  getItem: getSecureValue,
  setItem: setSecureValue,
  removeItem: removeSecureValue,
};

export const supabase: SupabaseClient | null =
  isSupabaseConfigured && url && publishableKey
    ? createClient(url, publishableKey, {
        auth: {
          storage: encryptedStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          lock: processLock,
        },
      })
    : null;
