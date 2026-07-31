import type { PropsWithChildren } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Screen({
  children,
  contentContainerStyle,
  ...props
}: PropsWithChildren<ScrollViewProps>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[
        {
          paddingHorizontal: Spacing.lg,
          paddingTop: Spacing.lg + insets.top,
          paddingBottom: 120 + insets.bottom,
          alignItems: 'center',
        },
        contentContainerStyle,
      ]}
      {...props}>
      <View style={{ width: '100%', maxWidth: MaxContentWidth, gap: Spacing.xxxl }}>{children}</View>
    </ScrollView>
  );
}
