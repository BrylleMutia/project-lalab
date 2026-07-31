import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert, Share, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, StatusChip, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';
import {
  acceptInvitation,
  createSpace,
  getCurrentMembership,
  revokeInvitation,
  workspaceFromMembership,
  type CreateSpaceResult,
} from '@/repositories/couple-repository';

type CreatedInvite = Extract<CreateSpaceResult, { kind: 'invitation' }>;
type MembershipState = 'checking' | 'none' | 'awaiting_partner' | 'error';

export default function PairingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();
  const theme = useTheme();
  const { refresh } = useLalab();
  const [mode, setMode] = React.useState<'choose' | 'create' | 'join'>(params.token ? 'join' : 'choose');
  const [token, setToken] = React.useState(params.token ?? '');
  const [name, setName] = React.useState('Our Lalab');
  const [invite, setInvite] = React.useState<CreatedInvite | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [membershipState, setMembershipState] = React.useState<MembershipState>('checking');

  const checkExistingWorkspace = React.useCallback(async () => {
    try {
      const workspace = workspaceFromMembership(await getCurrentMembership());
      if (!workspace) {
        setMembershipState('none');
      } else if (workspace.status === 'active') {
        router.replace('/(tabs)/home' as never);
      } else if (workspace.status === 'awaiting_partner') {
        setMembershipState('awaiting_partner');
      } else {
        setMembershipState('none');
      }
    } catch {
      setMembershipState('error');
    }
  }, [router]);

  React.useEffect(() => {
    let mounted = true;
    getCurrentMembership()
      .then((membership) => {
        if (!mounted) return;
        const workspace = workspaceFromMembership(membership);
        if (!workspace) {
          setMembershipState('none');
        } else if (workspace.status === 'active') {
          router.replace('/(tabs)/home' as never);
        } else if (workspace.status === 'awaiting_partner') {
          setMembershipState('awaiting_partner');
        } else {
          setMembershipState('none');
        }
      })
      .catch(() => {
        if (mounted) setMembershipState('error');
      });
    return () => {
      mounted = false;
    };
  }, [router]);

  function retryExistingWorkspace() {
    setMembershipState('checking');
    checkExistingWorkspace().catch(() => setMembershipState('error'));
  }

  async function create() {
    setBusy(true);
    try {
      const result = await createSpace(name);
      if (result.kind === 'invitation') {
        setInvite(result);
        setMembershipState('awaiting_partner');
        await refresh().catch(() => undefined);
      } else if (result.workspaceStatus === 'active') {
        await refresh().catch(() => undefined);
        router.replace('/(tabs)/home' as never);
      } else {
        setMembershipState('awaiting_partner');
      }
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
      await refresh().catch(() => undefined);
      router.replace('/(tabs)/home' as never);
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

      {membershipState === 'checking' ? (
        <StatusChip label="Checking for your space…" tone="rose" />
      ) : null}

      {membershipState === 'error' ? (
        <View style={{ gap: Spacing.lg }}>
          <AppText variant="title">We couldn’t check your space</AppText>
          <AppText color={theme.textSecondary}>
            Your existing Lalab is safe. Check your connection before trying to create another one.
          </AppText>
          <PrimaryButton onPress={retryExistingWorkspace}>Try again</PrimaryButton>
        </View>
      ) : null}

      {membershipState === 'awaiting_partner' && !invite ? (
        <View style={{ gap: Spacing.lg }}>
          <StatusChip label="Waiting for your partner" tone="rose" />
          <AppText variant="title">Your Lalab is already here</AppText>
          <AppText color={theme.textSecondary}>
            The space was saved before the app closed. Create a new one-time invitation to replace
            the previous link, which can no longer be shown securely.
          </AppText>
          <PrimaryButton disabled={busy} onPress={() => create().catch(() => undefined)}>
            {busy ? 'Creating…' : 'Create a new invitation'}
          </PrimaryButton>
          <TextButton onPress={() => router.replace('/(tabs)/home' as never)}>Continue while I wait</TextButton>
        </View>
      ) : null}

      {membershipState === 'none' && mode === 'choose' ? (
        <>
          <PrimaryButton onPress={() => setMode('create')}>Create our Lalab</PrimaryButton>
          <TextButton onPress={() => setMode('join')}>I have an invite</TextButton>
          <TextButton onPress={() => router.push('/archives' as never)}>View read-only archives</TextButton>
        </>
      ) : null}

      {membershipState === 'none' && mode === 'create' && !invite ? (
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
          <TextButton onPress={() => router.replace('/(tabs)/home' as never)}>Continue while I wait</TextButton>
          <TextButton
            destructive
            onPress={() =>
              revokeInvitation(invite.invitationId)
                .then(() => {
                  setInvite(null);
                  setMembershipState('awaiting_partner');
                })
                .catch(() => Alert.alert('Couldn’t revoke invite'))
            }>
            Revoke invitation
          </TextButton>
        </View>
      ) : null}

      {membershipState === 'none' && mode === 'join' ? (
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
