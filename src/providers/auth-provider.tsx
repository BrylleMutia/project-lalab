import type { Session } from '@supabase/supabase-js';
import React, { type PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { sendMagicLink } from '@/services/auth';

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  isDemo: boolean;
  sendMagicLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [loading, setLoading] = React.useState(isSupabaseConfigured);

  React.useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    const client = supabase;
    if (!client || process.env.EXPO_OS === 'web') return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        client.auth.startAutoRefresh();
        if (!client.realtime.isConnected()) client.realtime.connect();
      } else {
        client.auth.stopAutoRefresh();
      }
    });
    return () => subscription.remove();
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      isDemo: !isSupabaseConfigured,
      sendMagicLink,
      async signOut() {
        if (supabase) await supabase.auth.signOut();
      },
    }),
    [loading, session],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const value = React.use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
