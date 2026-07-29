import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import { getExpoPushToken } from '@/services/notifications';

export async function registerThisDevice() {
  if (!supabase || Platform.OS === 'web') return null;
  const token = await getExpoPushToken();
  if (!token) return null;
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw userError ?? new Error('Authentication required.');
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { error } = await supabase.from('device_push_tokens').upsert(
    {
      user_id: user.id,
      expo_push_token: token,
      platform: Platform.OS,
      timezone,
      enabled: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'expo_push_token' },
  );
  if (error) throw error;
  return token;
}

export async function disableThisUserPushTokens() {
  if (!supabase) return;
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) throw userError ?? new Error('Authentication required.');
  const { error } = await supabase
    .from('device_push_tokens')
    .update({ enabled: false, updated_at: new Date().toISOString() })
    .eq('user_id', user.id);
  if (error) throw error;
}
