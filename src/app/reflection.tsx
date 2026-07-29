import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, StatusChip } from '@/components/controls';
import { Field } from '@/components/form';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function ReflectionScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { state, addReflection, addItem } = useLalab();
  const [feltGood, setFeltGood] = React.useState('');
  const [needsAttention, setNeedsAttention] = React.useState('');
  const [nextIntention, setNextIntention] = React.useState('');

  function save() {
    if (![feltGood, needsAttention, nextIntention].some((value) => value.trim())) {
      Alert.alert('Write one small thought', 'Any one response is enough for tonight.');
      return;
    }
    addReflection({ feltGood, needsAttention, nextIntention });
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/reflect');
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
      <PrimaryButton icon="check" onPress={save}>
        Save privately
      </PrimaryButton>
    </Screen>
  );
}
