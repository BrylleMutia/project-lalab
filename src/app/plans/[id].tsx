import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { formatMoment, itemKindLabel } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function PlanDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { state } = useLalab();
  const item = state.items.find(
    (candidate) =>
      candidate.id === id &&
      !candidate.deletedAt &&
      (candidate.visibility === 'shared' || candidate.authorId === state.currentUserId),
  );
  if (!item) {
    return (
      <Screen>
        <AppText variant="headline">This plan is unavailable</AppText>
        <AppText color={theme.textSecondary}>It may have been deleted, archived, or not shared with this account.</AppText>
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <StatusChip label={`${itemKindLabel(item.kind)} · ${item.status}`} tone="rose" />
        <AppText variant="headline">{item.title}</AppText>
        {item.detail ? <AppText color={theme.textSecondary}>{item.detail}</AppText> : null}
      </View>
      <PaperRow
        icon="calendar"
        title="Timing"
        detail={
          item.startsAt
            ? formatMoment(item.startsAt)
            : item.dueAt
              ? `Due ${formatMoment(item.dueAt)}`
              : 'No date attached'
        }
        meta={item.visibility === 'shared' ? 'Shared in your Lalab' : 'Only you'}
      />
    </Screen>
  );
}
