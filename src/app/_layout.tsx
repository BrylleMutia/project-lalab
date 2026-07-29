import '@/global.css';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import React from 'react';
import { Platform, useColorScheme } from 'react-native';

import { PrivacyGate } from '@/components/privacy-gate';
import { AuthProvider } from '@/providers/auth-provider';
import { LalabProvider } from '@/providers/lalab-provider';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function NotificationRouter() {
  const router = useRouter();

  React.useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const destination = response.notification.request.content.data?.destination;
      if (typeof destination === 'string' && destination.startsWith('lalab://')) {
        const path = destination.replace('lalab://', '/');
        router.push(path as never);
      }
    });
    return () => subscription.remove();
  }, [router]);

  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  React.useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <LalabProvider>
          <NotificationRouter />
          <PrivacyGate>
            <Stack
              screenOptions={{
                headerBackTitle: 'Back',
                headerShadowVisible: false,
                headerStyle: { backgroundColor: colorScheme === 'dark' ? '#171315' : '#F3EFEE' },
                headerTintColor: colorScheme === 'dark' ? '#FFF7F8' : '#211A1D',
                contentStyle: { backgroundColor: colorScheme === 'dark' ? '#171315' : '#F3EFEE' },
              }}>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="capture"
                options={{
                  title: 'Quick Capture',
                  presentation: 'formSheet',
                  sheetAllowedDetents: [0.65, 1],
                  sheetGrabberVisible: true,
                }}
              />
              <Stack.Screen
                name="reflection"
                options={{ title: 'Daily Reflection', presentation: 'formSheet' }}
              />
              <Stack.Screen
                name="check-in"
                options={{ title: 'Weekly Check-in', presentation: 'formSheet' }}
              />
              <Stack.Screen
                name="papa-jack"
                options={{ title: 'Papa Jack', presentation: 'fullScreenModal' }}
              />
              <Stack.Screen name="sign-in" options={{ title: 'Sign in', presentation: 'modal' }} />
              <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
              <Stack.Screen name="pairing" options={{ title: 'Your Lalab', presentation: 'modal' }} />
              <Stack.Screen name="invite/[token]" options={{ headerShown: false }} />
              <Stack.Screen name="plans/[id]" options={{ title: 'Plan' }} />
              <Stack.Screen name="notes/[id]" options={{ title: 'Note' }} />
              <Stack.Screen name="check-ins/[id]" options={{ headerShown: false }} />
              <Stack.Screen name="archives/index" options={{ title: 'Archives' }} />
              <Stack.Screen name="archives/[id]" options={{ title: 'Read-only archive' }} />
              <Stack.Screen name="sync-status" options={{ title: 'Sync status' }} />
            </Stack>
          </PrivacyGate>
        </LalabProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
