import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ComposeFab } from '@/components/compose-button';
import { SectionHeader, StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { formatMoment, itemKindLabel } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function PlansScreen() {
  const theme = useTheme();
  const { state, completeItem } = useLalab();
  const items = state.items.filter(
    (item) =>
      ['event', 'date_idea', 'promise', 'action'].includes(item.kind) &&
      !item.deletedAt &&
      (item.visibility === 'shared' || item.authorId === state.currentUserId),
  );
  const open = items.filter((item) => item.status !== 'completed' && item.status !== 'cancelled');
  const completed = items.filter((item) => item.status === 'completed');

  const render = (item: (typeof items)[number]) => (
    <PaperRow
      key={item.id}
      icon={item.kind === 'event' ? 'calendar' : item.kind === 'promise' ? 'check' : 'envelope'}
      title={item.title}
      detail={item.detail}
      meta={[
        itemKindLabel(item.kind),
        item.startsAt ? formatMoment(item.startsAt) : item.dueAt ? `Due ${formatMoment(item.dueAt)}` : '',
      ]
        .filter(Boolean)
        .join(' · ')}
      onPress={item.status === 'open' ? () => completeItem(item.id).catch(() => undefined) : undefined}
      trailing={
        <StatusChip
          label={item.status === 'open' ? 'Tap to complete' : item.status}
          tone={item.status === 'completed' ? 'success' : item.syncState === 'synced' ? 'rose' : 'warning'}
        />
      }
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Screen>
        <View style={{ gap: Spacing.md }}>
          <SectionHeader title="In motion" action={<StatusChip label={`${open.length} open`} tone="rose" />} />
          {open.map(render)}
          {!open.length ? <AppText color={theme.textSecondary}>No open plans or promises.</AppText> : null}
        </View>
        <View style={{ gap: Spacing.md }}>
          <SectionHeader title="Completed history" />
          {completed.map(render)}
          {!completed.length ? (
            <AppText color={theme.textSecondary}>Completed plans will settle here without streaks or scores.</AppText>
          ) : null}
        </View>
      </Screen>
      <ComposeFab />
    </View>
  );
}
