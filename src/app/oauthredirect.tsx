import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function OAuthRedirectScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ error?: string }>();
  React.useEffect(() => {
    const timeout = setTimeout(() => router.replace('/workspace' as never), 1200);
    return () => clearTimeout(timeout);
  }, []);
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: Spacing.md }}>
        <AppText variant="headline">
          {params.error ? 'Google connection wasn’t completed' : 'Returning to Lalab'}
        </AppText>
        <AppText color={theme.textSecondary}>
          {params.error
            ? 'No calendar data was exported.'
            : 'Lalab is checking your private per-user connection.'}
        </AppText>
      </View>
    </Screen>
  );
}
