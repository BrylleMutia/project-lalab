import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { StatusChip } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { itemKindLabel } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function NoteDetail() {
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
      </View>
    </Screen>
  );
}
