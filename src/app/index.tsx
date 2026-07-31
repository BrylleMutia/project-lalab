import { Redirect } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, TextButton } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';
import { getCurrentMembership } from '@/repositories/couple-repository';

export default function Index() {
  const { isDemo, loading, session, signOut } = useAuth();
  const theme = useTheme();
  const [membershipState, setMembershipState] = React.useState<'checking' | 'ready' | 'error'>('checking');
  const [hasMembership, setHasMembership] = React.useState(false);

  const checkMembership = React.useCallback(() => {
    if (loading || isDemo || !session) return;
    getCurrentMembership()
      .then((membership) => {
        setHasMembership(Boolean(membership));
        setMembershipState('ready');
      })
      .catch(() => setMembershipState('error'));
  }, [isDemo, loading, session]);

  React.useEffect(() => {
    checkMembership();
  }, [checkMembership]);

  function retryMembership() {
    setMembershipState('checking');
    checkMembership();
  }

  if (loading) return null;
  if (isDemo) return <Redirect href={'/(tabs)/home' as never} />;
  if (!session) return <Redirect href="/sign-in" />;
  if (membershipState === 'checking') return null;
  if (membershipState === 'error') {
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: Spacing.md }}>
          <BrandMark size={68} />
          <AppText variant="headline">We couldn’t check your Lalab</AppText>
          <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
            Your existing space is safe. Check your connection and try again before creating anything new.
          </AppText>
        </View>
        <PrimaryButton onPress={retryMembership}>Try again</PrimaryButton>
        <TextButton onPress={() => signOut().catch(() => undefined)}>Sign out</TextButton>
      </Screen>
    );
  }
  return <Redirect href={(hasMembership ? '/(tabs)/home' : '/pairing') as never} />;
}
