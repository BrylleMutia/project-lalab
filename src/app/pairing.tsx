import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert, Share, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, StatusChip, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { acceptInvitation, createSpace, revokeInvitation } from '@/repositories/couple-repository';
import { useTheme } from '@/hooks/use-theme';

type CreatedInvite = Awaited<ReturnType<typeof createSpace>>;

export default function PairingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();
  const theme = useTheme();
  const [mode, setMode] = React.useState<'choose' | 'create' | 'join'>(params.token ? 'join' : 'choose');
  const [token, setToken] = React.useState(params.token ?? '');
  const [name, setName] = React.useState('Our Lalab');
  const [invite, setInvite] = React.useState<CreatedInvite | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function create() {
    setBusy(true);
    try {
      setInvite(await createSpace(name));
    } catch (error) {
      Alert.alert('Couldn’t create the space', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    setBusy(true);
    try {
      await acceptInvitation(token.trim());
      router.replace('/(tabs)/today');
    } catch (error) {
      Alert.alert('Invite unavailable', error instanceof Error ? error.message : 'It may be expired, revoked, or full.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: Spacing.md }}>
        <BrandMark size={72} />
        <AppText variant="headline">Make a private space for two</AppText>
        <AppText color={theme.textSecondary} style={{ textAlign: 'center' }}>
          One person creates the space. The other joins with a one-time invite that expires in 24 hours.
        </AppText>
      </View>

      {mode === 'choose' ? (
        <>
          <PrimaryButton onPress={() => setMode('create')}>Create our Lalab</PrimaryButton>
          <TextButton onPress={() => setMode('join')}>I have an invite</TextButton>
          <TextButton onPress={() => router.push('/archives' as never)}>View read-only archives</TextButton>
        </>
      ) : null}

      {mode === 'create' && !invite ? (
        <>
          <Field label="Space name" value={name} onChangeText={setName} maxLength={80} />
          <PrimaryButton disabled={busy} onPress={() => create().catch(() => undefined)}>
            {busy ? 'Creating…' : 'Create one-time invite'}
          </PrimaryButton>
        </>
      ) : null}

      {invite ? (
        <View style={{ gap: Spacing.lg }}>
          <StatusChip label="Waiting for your partner" tone="rose" />
          <AppText variant="title">Your one-time invitation</AppText>
          <AppText selectable style={{ fontFamily: 'monospace' }}>{invite.token}</AppText>
          <AppText color={theme.textSecondary}>Expires {new Date(invite.expiresAt).toLocaleString()}.</AppText>
          <PrimaryButton
            icon="share"
            onPress={() => Share.share({ message: `Join our Lalab: ${invite.inviteUrl}` }).catch(() => undefined)}>
            Share invitation
          </PrimaryButton>
          <TextButton onPress={() => router.replace('/(tabs)/today')}>Continue while I wait</TextButton>
          <TextButton
            destructive
            onPress={() =>
              revokeInvitation(invite.invitationId)
                .then(() => setInvite(null))
                .catch(() => Alert.alert('Couldn’t revoke invite'))
            }>
            Revoke invitation
          </TextButton>
        </View>
      ) : null}

      {mode === 'join' ? (
        <>
          <Field
            label="Invitation code"
            value={token}
            onChangeText={setToken}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Paste the invite token"
          />
          <PrimaryButton disabled={busy || token.trim().length < 20} onPress={() => join().catch(() => undefined)}>
            {busy ? 'Joining…' : 'Join this Lalab'}
          </PrimaryButton>
        </>
      ) : null}
    </Screen>
  );
}
