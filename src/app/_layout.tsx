import '@/global.css';
import {
  Lora_400Regular,
  Lora_600SemiBold,
  useFonts,
} from '@expo-google-fonts/lora';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform } from 'react-native';

import { PrivacyGate } from '@/components/privacy-gate';
import { Colors } from '@/constants/theme';
import { AuthProvider } from '@/providers/auth-provider';
import { LalabProvider } from '@/providers/lalab-provider';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.accent,
    background: Colors.light.background,
    card: Colors.light.paper,
    text: Colors.light.text,
    border: Colors.light.outline,
    notification: Colors.light.accent,
  },
};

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
  const theme = Colors.light;
  const [fontsLoaded, fontError] = useFonts({
    Lora_400Regular,
    Lora_600SemiBold,
  });

  React.useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <AuthProvider>
        <LalabProvider>
          <StatusBar style="dark" />
          <NotificationRouter />
          <PrivacyGate>
            <Stack
              screenOptions={{
                headerBackTitle: 'Back',
                headerShadowVisible: false,
                headerStyle: { backgroundColor: theme.background },
                headerTintColor: theme.text,
                contentStyle: { backgroundColor: theme.background },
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
                name="new-letter"
                options={{ title: 'New letter', presentation: 'fullScreenModal' }}
              />
              <Stack.Screen name="letters/[id]" options={{ title: 'Letter' }} />
              <Stack.Screen name="letters/index" options={{ title: 'Letters' }} />
              <Stack.Screen name="workspace" options={{ title: 'Our Lalab', presentation: 'formSheet' }} />
              <Stack.Screen name="updates" options={{ title: 'Updates', presentation: 'formSheet' }} />
              <Stack.Screen name="coach/[id]" options={{ title: 'Lalab Coach' }} />
              <Stack.Screen name="calendar/[id]" options={{ title: 'Event' }} />
              <Stack.Screen name="oauthredirect" options={{ headerShown: false }} />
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
