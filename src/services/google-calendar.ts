import * as AuthSession from 'expo-auth-session';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

function clientId() {
  if (Platform.OS === 'ios') return process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (Platform.OS === 'android') return process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
}

export async function connectGoogleCalendar() {
  if (!supabase) throw new Error('Supabase is not configured.');
  const configuredClientId = clientId();
  if (!configuredClientId) {
    throw new Error('Google Calendar is not configured yet.');
  }
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'lalab',
    path: 'oauthredirect',
  });
  const request = new AuthSession.AuthRequest({
    clientId: configuredClientId,
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    scopes: ['https://www.googleapis.com/auth/calendar.events.owned'],
    usePKCE: true,
    extraParams: {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    },
  });
  const result = await request.promptAsync(discovery);
  if (result.type === 'cancel' || result.type === 'dismiss') return false;
  if (result.type !== 'success' || !result.params.code || !request.codeVerifier) {
    throw new Error('Google authorization was not completed.');
  }
  const { data, error } = await supabase.functions.invoke('google-calendar-exchange', {
    body: {
      code: result.params.code,
      code_verifier: request.codeVerifier,
      redirect_uri: redirectUri,
      client_id: configuredClientId,
    },
  });
  if (error || data?.error) {
    throw new Error(
      data?.error === 'not_configured'
        ? 'Google Calendar is not configured on the Lalab server yet.'
        : 'Google Calendar could not be connected.',
    );
  }
  return true;
}

export async function disconnectGoogleCalendar() {
  if (!supabase) return;
  const { data, error } = await supabase.functions.invoke('google-calendar-disconnect');
  if (error || data?.error) throw new Error('Google Calendar could not be disconnected.');
}

export async function exportCalendarItem(itemId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('google-calendar-export', {
    body: { item_id: itemId },
  });
  if (error || data?.error) {
    throw new Error(
      data?.error === 'needs_reauth'
        ? 'Reconnect Google Calendar, then export again.'
        : 'The event could not be exported.',
    );
  }
}
