import type { EmailOtpType, Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

import { supabase } from '@/lib/supabase';

export type AuthCallbackParameters = {
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  tokenHash?: string;
  type?: EmailOtpType;
  error?: string;
};

export function getMagicLinkRedirectUrl() {
  return Linking.createURL('auth/callback', { scheme: 'lalab' });
}

export async function sendMagicLink(email: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured on this native build.');

  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: getMagicLinkRedirectUrl(),
      shouldCreateUser: true,
    },
  });

  if (error) throw new Error(error.message);
}

export function parseAuthCallbackUrl(url: string): AuthCallbackParameters {
  const [urlBeforeFragment = '', fragment = ''] = url.split('#', 2);
  const query = urlBeforeFragment.includes('?')
    ? urlBeforeFragment.slice(urlBeforeFragment.indexOf('?') + 1)
    : '';
  const queryParameters = new URLSearchParams(query);
  const fragmentParameters = new URLSearchParams(fragment);
  const value = (name: string) =>
    queryParameters.get(name) ?? fragmentParameters.get(name) ?? undefined;
  const code = value('code');
  const accessToken = value('access_token');
  const refreshToken = value('refresh_token');
  const tokenHash = value('token_hash');
  const type = value('type');
  const callbackError = value('error_description') ?? value('error');

  return {
    ...(code ? { code } : {}),
    ...(accessToken ? { accessToken } : {}),
    ...(refreshToken ? { refreshToken } : {}),
    ...(tokenHash ? { tokenHash } : {}),
    ...(type ? { type: type as EmailOtpType } : {}),
    ...(callbackError ? { error: callbackError } : {}),
  };
}

export async function createSessionFromAuthUrl(url: string): Promise<Session> {
  if (!supabase) throw new Error('Supabase is not configured on this native build.');
  const parameters = parseAuthCallbackUrl(url);
  if (parameters.error) throw new Error(parameters.error);

  if (parameters.code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(parameters.code);
    if (error) throw new Error(error.message);
    if (!data.session) throw new Error('The sign-in link did not create a session.');
    return data.session;
  }

  if (parameters.accessToken && parameters.refreshToken) {
    const { data, error } = await supabase.auth.setSession({
      access_token: parameters.accessToken,
      refresh_token: parameters.refreshToken,
    });
    if (error) throw new Error(error.message);
    if (!data.session) throw new Error('The sign-in link did not create a session.');
    return data.session;
  }

  if (parameters.tokenHash && parameters.type) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: parameters.tokenHash,
      type: parameters.type,
    });
    if (error) throw new Error(error.message);
    if (!data.session) throw new Error('The sign-in link did not create a session.');
    return data.session;
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session) return session;
  throw new Error('This sign-in link is incomplete or has expired.');
}
