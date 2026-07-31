import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, StatusChip, VisibilitySelector } from '@/components/controls';
import { Field } from '@/components/form';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';
import type { Visibility } from '@/domain/types';

export default function ReflectionScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { state, addReflection, addItem } = useLalab();
  const [feltGood, setFeltGood] = React.useState('');
  const [needsAttention, setNeedsAttention] = React.useState('');
  const [nextIntention, setNextIntention] = React.useState('');
  const [destination, setDestination] = React.useState<Visibility>('private');
  const [sharedExcerpt, setSharedExcerpt] = React.useState('');

  async function save() {
    if (![feltGood, needsAttention, nextIntention].some((value) => value.trim())) {
      Alert.alert('Write one small thought', 'Any one response is enough for tonight.');
      return;
    }
    if (destination === 'shared' && !sharedExcerpt.trim()) {
      Alert.alert(
        'Choose an excerpt',
        'Only the excerpt you write is shared. Your full reflection stays private.',
      );
      return;
    }
    addReflection({ feltGood, needsAttention, nextIntention });
    if (destination === 'shared') {
      await addItem({
        kind: 'mention',
        title: 'A reflection excerpt',
        detail: sharedExcerpt.trim(),
        visibility: 'shared',
      });
    }
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/check-in' as never);
  }

  async function shareAction() {
    if (!nextIntention.trim()) {
      Alert.alert('Add an intention first', 'Only the intention you choose becomes a shared action.');
      return;
    }
    await addItem({
      kind: 'action',
      title: nextIntention,
      visibility: 'shared',
      assigneeId: state.currentUserId,
    });
    Alert.alert('Shared action created', 'Your full reflection remains private.');
  }

  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <StatusChip label="Private · only you" tone="rose" />
        <AppText variant="headline">Notice without keeping score</AppText>
        <AppText color={theme.textSecondary}>
          This entry is readable only by you. Lalab never shares the full reflection implicitly.
        </AppText>
      </View>
      <Field
        label="What felt good?"
        placeholder="A moment, effort, or feeling you appreciated"
        value={feltGood}
        onChangeText={setFeltGood}
        multiline
      />
      <View style={{ gap: Spacing.sm }}>
        <VisibilitySelector value={destination} onChange={setDestination} />
        <AppText variant="caption" color={theme.textSecondary}>
          You choose what to share. Selecting Shared creates a separate excerpt and never changes
          this reflection’s privacy.
        </AppText>
      </View>
      {destination === 'shared' ? (
        <Field
          label="Excerpt to share"
          placeholder="Write only the part you want your partner to read"
          value={sharedExcerpt}
          onChangeText={setSharedExcerpt}
          multiline
          maxLength={2000}
        />
      ) : null}
      <Field
        label="What needs attention?"
        placeholder="Something to approach gently"
        value={needsAttention}
        onChangeText={setNeedsAttention}
        multiline
      />
      <Field
        label="What do you want to do differently?"
        placeholder="One small intention"
        value={nextIntention}
        onChangeText={setNextIntention}
        multiline
      />
      <PaperRow
        icon="people"
        title="Create a shared next action"
        detail="Shares only the intention field above—not the rest of this reflection."
        onPress={() => shareAction().catch(() => undefined)}
      />
      <PrimaryButton icon="check" onPress={() => save().catch(() => undefined)}>
        {destination === 'shared' ? 'Save privately & share excerpt' : 'Save privately'}
      </PrimaryButton>
    </Screen>
  );
}
