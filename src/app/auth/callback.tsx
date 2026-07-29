import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, StatusChip } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createSessionFromAuthUrl } from '@/services/auth';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const theme = useTheme();
  const incomingUrl = Linking.useLinkingURL();
  const [error, setError] = React.useState<string | null>(null);
  const completion = React.useRef<Promise<void> | null>(null);

  React.useEffect(() => {
    let active = true;
    if (!completion.current) {
      completion.current = (async () => {
        const callbackUrl = incomingUrl ?? (await Linking.getInitialURL());
        if (!callbackUrl) throw new Error('The sign-in link could not be read.');
        await createSessionFromAuthUrl(callbackUrl);
      })();
    }
    completion.current
      .then(() => {
        if (active) router.replace('/');
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'This sign-in link could not be completed.');
        }
      });
    return () => {
      active = false;
    };
  }, [incomingUrl, router]);

  return (
    <Screen contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', gap: Spacing.lg }}>
        <BrandMark size={72} />
        {error ? (
          <>
            <StatusChip label="Link unavailable" tone="warning" />
            <AppText variant="headline" style={{ textAlign: 'center' }}>
              We couldn’t sign you in
            </AppText>
            <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
              {error}
            </AppText>
            <PrimaryButton onPress={() => router.replace('/sign-in')}>Request a new link</PrimaryButton>
          </>
        ) : (
          <>
            <StatusChip label="Secure sign-in" tone="rose" />
            <AppText variant="headline">Opening your Lalab…</AppText>
            <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
              Finishing the secure link on this device.
            </AppText>
          </>
        )}
      </View>
    </Screen>
  );
}
