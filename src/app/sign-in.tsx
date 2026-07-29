import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

export default function SignInScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { sendOtp, verifyOtp } = useAuth();
  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
  const [sent, setSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  async function requestCode() {
    if (!email.includes('@')) {
      Alert.alert('Check your email', 'Enter the address you want to use for Lalab.');
      return;
    }
    setBusy(true);
    try {
      await sendOtp(email.trim());
      setSent(true);
    } catch (error) {
      Alert.alert('Couldn’t send the code', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!/^\d{6}$/.test(code)) {
      Alert.alert('Enter all six digits', 'Use the one-time code sent to your email.');
      return;
    }
    setBusy(true);
    try {
      await verifyOtp(email.trim(), code);
      router.replace('/(tabs)/today');
    } catch (error) {
      Alert.alert('That code didn’t work', error instanceof Error ? error.message : 'Request a new code.');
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
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        editable={!sent}
        autoCapitalize="none"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="you@example.com"
      />
      {sent ? (
        <Field
          label="Six-digit code"
          value={code}
          onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          placeholder="000000"
        />
      ) : null}
      <PrimaryButton disabled={busy} onPress={() => (sent ? verify() : requestCode()).catch(() => undefined)}>
        {busy ? 'Please wait…' : sent ? 'Verify and continue' : 'Email me a code'}
      </PrimaryButton>
      {sent ? (
        <TextButton onPress={() => { setSent(false); setCode(''); }}>
          Use a different email
        </TextButton>
      ) : null}
      <AppText variant="caption" color={theme.textSecondary} style={{ textAlign: 'center' }}>
        Invites are accepted only after authentication. One account can have one active couple space.
      </AppText>
    </Screen>
  );
}
