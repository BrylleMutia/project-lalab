import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, StatusChip, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

export default function SignInScreen() {
  const theme = useTheme();
  const { sendMagicLink } = useAuth();
  const [email, setEmail] = React.useState('');
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function requestLink() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.includes('@')) {
      Alert.alert('Check your email', 'Enter the address you want to use for Lalab.');
      return;
    }
    setBusy(true);
    try {
      await sendMagicLink(normalizedEmail);
      setSentTo(normalizedEmail);
    } catch (error) {
      Alert.alert('Couldn’t send the sign-in link', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: Spacing.lg }}>
        <BrandMark size={78} />
        <AppText variant="display">Lalab</AppText>
        <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
          A private workspace for two people to remember, plan, and reflect.
        </AppText>
      </View>

      {sentTo ? (
        <View style={{ alignItems: 'center', gap: Spacing.lg }}>
          <StatusChip label="Sign-in link sent" tone="rose" />
          <AppText variant="headline" style={{ textAlign: 'center' }}>
            Check your email
          </AppText>
          <View style={{ alignItems: 'center', gap: Spacing.xs }}>
            <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
              We sent a secure sign-in link to
            </AppText>
            <AppText variant="bodyStrong" style={{ textAlign: 'center' }}>
              {sentTo}.
            </AppText>
          </View>
          <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
            Open the link on this device to continue.
          </AppText>
          <TextButton
            onPress={() => {
              setSentTo(null);
              setEmail('');
            }}>
            Use a different email
          </TextButton>
        </View>
      ) : (
        <>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="you@example.com"
            onSubmitEditing={() => requestLink().catch(() => undefined)}
          />
          <PrimaryButton disabled={busy} onPress={() => requestLink().catch(() => undefined)}>
            {busy ? 'Sending secure link…' : 'Email me a sign-in link'}
          </PrimaryButton>
          <AppText variant="caption" color={theme.textSecondary} style={{ textAlign: 'center' }}>
            The link opens Lalab directly. No password or verification code is required.
          </AppText>
        </>
      )}
    </Screen>
  );
}
