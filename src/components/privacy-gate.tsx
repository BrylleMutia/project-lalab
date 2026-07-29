import * as LocalAuthentication from 'expo-local-authentication';
import React, { type PropsWithChildren } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';

import { BrandMark } from '@/components/brand-mark';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export function PrivacyGate({ children }: PropsWithChildren) {
  const { state } = useLalab();
  const theme = useTheme();
  const [locked, setLocked] = React.useState(false);

  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active' && state.biometricLockEnabled) setLocked(true);
    });
    return () => subscription.remove();
  }, [state.biometricLockEnabled]);

  const unlock = React.useCallback(async () => {
    if (!state.biometricLockEnabled) {
      setLocked(false);
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Open Lalab',
      cancelLabel: 'Keep locked',
      fallbackLabel: 'Use device passcode',
    });
    if (result.success) setLocked(false);
  }, [state.biometricLockEnabled]);

  if (!locked) return children;

  return (
    <View
      accessibilityViewIsModal
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
        padding: 32,
        backgroundColor: theme.background,
      }}>
      <BrandMark size={88} />
      <View style={{ gap: 8, alignItems: 'center' }}>
        <Text selectable style={{ color: theme.text, fontSize: 26, fontWeight: '700' }}>
          Lalab is locked
        </Text>
        <Text
          selectable
          style={{ color: theme.textSecondary, fontSize: 16, lineHeight: 23, textAlign: 'center' }}>
          Your letters stay covered until you unlock them.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={unlock}
        style={({ pressed }) => ({
          minHeight: 48,
          paddingHorizontal: 24,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 14,
          backgroundColor: pressed ? theme.primaryPressed : theme.primary,
        })}>
        <Text style={{ color: theme.onPrimary, fontSize: 16, fontWeight: '700' }}>Unlock Lalab</Text>
      </Pressable>
    </View>
  );
}
