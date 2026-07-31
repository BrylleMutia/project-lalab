import { useLocalSearchParams } from 'expo-router';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, StatusChip } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { itemKindLabel } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function NoteDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { state, addItem } = useLalab();
  const item = state.items.find(
    (candidate) =>
      candidate.id === id &&
      !candidate.deletedAt &&
      (candidate.visibility === 'shared' || candidate.authorId === state.currentUserId),
  );
  if (!item) {
    return (
      <Screen>
        <AppText variant="headline">This note is unavailable</AppText>
        <AppText color={theme.textSecondary}>It may be private to your partner, deleted, or outside this space.</AppText>
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ gap: Spacing.md }}>
        <StatusChip label={`${itemKindLabel(item.kind)} · ${item.visibility}`} tone="rose" />
        <AppText variant="headline">{item.title}</AppText>
        {item.detail ? <AppText color={theme.textSecondary}>{item.detail}</AppText> : null}
        <AppText variant="caption" color={theme.textSecondary}>
          Author and subject are retained as record metadata. A remembered fact never overwrites a self-authored profile.
        </AppText>
        {item.kind === 'bucket_item' || item.kind === 'date_idea' ? (
          <PrimaryButton
            icon="calendar"
            onPress={() => {
              const nextSaturday = new Date();
              const days = (6 - nextSaturday.getDay() + 7) % 7 || 7;
              nextSaturday.setDate(nextSaturday.getDate() + days);
              nextSaturday.setHours(18, 0, 0, 0);
              Alert.alert(
                'Plan this wish?',
                `Create a linked event for ${nextSaturday.toLocaleString()}? You can edit its timing later.`,
                [
                  { text: 'Not yet', style: 'cancel' },
                  {
                    text: 'Create event',
                    onPress: () =>
                      addItem({
                        kind: 'event',
                        title: item.title,
                        ...(item.detail ? { detail: item.detail } : {}),
                        visibility: 'shared',
                        startsAt: nextSaturday.toISOString(),
                        sourceItemId: item.id,
                      }).catch(() => undefined),
                  },
                ],
              );
            }}>
            Plan this wish
          </PrimaryButton>
        ) : null}
      </View>
    </Screen>
  );
}
