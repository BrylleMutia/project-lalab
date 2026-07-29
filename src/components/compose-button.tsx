import { useRouter } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Glyph } from '@/components/glyph';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ComposeHeaderButton() {
  const router = useRouter();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Quick capture"
      hitSlop={8}
      onPress={() => router.push('/capture')}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Glyph name="compose" color={theme.primary} />
    </Pressable>
  );
}

export function ComposeFab() {
  const router = useRouter();
  const theme = useTheme();
  if (Platform.OS === 'ios') return null;
  return (
    <View style={{ position: 'absolute', right: 20, bottom: 24, pointerEvents: 'box-none' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick capture"
        onPress={() => router.push('/capture')}
        style={({ pressed }) => ({
          minHeight: 56,
          paddingHorizontal: Spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: Spacing.sm,
          borderRadius: Radius.lg,
          backgroundColor: pressed ? theme.primaryPressed : theme.primary,
          boxShadow: `0 7px 16px ${theme.shadow}`,
        })}>
        <Glyph name="compose" color={theme.onPrimary} />
        <AppText variant="label" color={theme.onPrimary}>
          Capture
        </AppText>
      </Pressable>
    </View>
  );
}
