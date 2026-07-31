import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, Linking, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/controls';
import { PartnerHeader } from '@/components/mail-garden';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import type { CoachMode } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

const modes: { mode: CoachMode; title: string; detail: string }[] = [
  { mode: 'cool_down', title: 'Cool down', detail: 'Slow the moment before deciding what comes next.' },
  { mode: 'understand', title: 'Understand what I’m feeling', detail: 'Name what is present without turning it into a verdict.' },
  { mode: 'perspective', title: 'See another perspective', detail: 'Explore possibilities without deciding who is right.' },
  { mode: 'prepare_message', title: 'Prepare what I want to say', detail: 'Draft a calm opener that you review before using.' },
  { mode: 'disagreement', title: 'Think through a disagreement', detail: 'Organize the facts, feelings, needs, and choices.' },
];

export default function CoachScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ mode?: CoachMode }>();
  const {
    state,
    currentProfile,
    partnerProfile,
    acceptCoachConsent,
    revokeCoachConsent,
    createCoachThread,
  } = useLalab();
  const hasConsent = Boolean(state.coachConsent.acceptedAt && !state.coachConsent.revokedAt);
  const [showConsent, setShowConsent] = React.useState(!hasConsent);
  const openedDeepLinkMode = React.useRef(false);

  React.useEffect(() => {
    if (
      !openedDeepLinkMode.current &&
      hasConsent &&
      params.mode &&
      modes.some((item) => item.mode === params.mode)
    ) {
      openedDeepLinkMode.current = true;
      const id = createCoachThread(params.mode);
      router.replace(`/coach/${id}` as never);
    }
  }, [createCoachThread, hasConsent, params.mode]);

  function openMode(mode: CoachMode) {
    const id = createCoachThread(mode);
    router.push(`/coach/${id}` as never);
  }

  return (
    <Screen>
      <PartnerHeader title="Lalab Coach" current={currentProfile} partner={partnerProfile} />
      <View
        style={{
          padding: Spacing.xl,
          gap: Spacing.md,
          borderRadius: Radius.lg,
          backgroundColor: theme.roseWash,
        }}>
        <AppText variant="title">Private AI-assisted reflection and communication support.</AppText>
        <AppText color={theme.textSecondary}>
          Guidance, not professional care. AI-generated responses may be incomplete or mistaken.
        </AppText>
      </View>

      {!hasConsent || showConsent ? (
        <View style={{ gap: Spacing.lg }}>
          <AppText variant="headline">Before anything leaves Lalab</AppText>
          <AppText color={theme.textSecondary}>
            Lalab sends only your Coach messages and attachments you deliberately select to DeepSeek,
            an external processor. DeepSeek documents automatic disk-based context caching. Unused
            cached entries are typically cleared within hours to days, but Lalab does not control the
            exact provider deletion time. Data may be processed outside your country.
          </AppText>
          <AppText color={theme.textSecondary}>
            Deleting a Lalab thread removes Lalab’s copy; it cannot promise immediate deletion of
            provider-side transient cache data. Do not submit information you do not want sent to
            DeepSeek. Coach is optional and every other Lalab feature remains available.
          </AppText>
          <TextButton
            onPress={() =>
              Linking.openURL('https://cdn.deepseek.com/policies/en-US/deepseek-open-platform-terms-of-service.html')
            }>
            Read DeepSeek Open Platform terms
          </TextButton>
          <TextButton
            onPress={() =>
              Linking.openURL(
                'https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html',
              )
            }>
            Read DeepSeek privacy information
          </TextButton>
          {!hasConsent ? (
            <PrimaryButton
              onPress={() => {
                acceptCoachConsent();
                setShowConsent(false);
              }}>
              I understand and enable Coach
            </PrimaryButton>
          ) : (
            <SecondaryButton onPress={() => setShowConsent(false)}>Back to Coach</SecondaryButton>
          )}
        </View>
      ) : (
        <>
          <View style={{ gap: Spacing.sm }}>
            {modes.map((item) => (
              <PaperRow
                key={item.mode}
                icon={item.mode === 'cool_down' ? 'pause' : 'reflection'}
                title={item.title}
                detail={item.detail}
                onPress={() => openMode(item.mode)}
              />
            ))}
          </View>
          {state.coachThreads.length ? (
            <View style={{ gap: Spacing.sm }}>
              <AppText variant="title">Private threads</AppText>
              {state.coachThreads.slice(0, 5).map((thread) => (
                <PaperRow
                  key={thread.id}
                  icon="lock"
                  title={thread.title}
                  detail={`${thread.messages.length} messages · only you`}
                  onPress={() => router.push(`/coach/${thread.id}` as never)}
                />
              ))}
            </View>
          ) : null}
          <TextButton
            destructive
            onPress={() =>
              Alert.alert('Revoke Coach consent?', 'Future DeepSeek calls will stop immediately.', [
                { text: 'Keep enabled', style: 'cancel' },
                {
                  text: 'Revoke',
                  style: 'destructive',
                  onPress: () => {
                    revokeCoachConsent();
                    setShowConsent(true);
                  },
                },
              ])
            }>
            Revoke Coach consent
          </TextButton>
        </>
      )}
    </Screen>
  );
}
