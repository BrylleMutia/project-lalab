import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { AppText } from '@/components/app-text';
import { StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { readArchive } from '@/repositories/couple-repository';
import { useTheme } from '@/hooks/use-theme';

type ArchiveItem = Awaited<ReturnType<typeof readArchive>>[number];

export default function ArchiveDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const [items, setItems] = React.useState<ArchiveItem[]>([]);
  React.useEffect(() => {
    if (id) readArchive(id).then(setItems).catch(() => setItems([]));
  }, [id]);
  return (
    <Screen>
      <StatusChip label="Immutable archive" />
      {items.map((item) => (
        <PaperRow
          key={item.id}
          icon={item.kind === 'event' ? 'calendar' : item.kind === 'promise' ? 'check' : 'note'}
          title={item.title}
          detail={item.detail ?? undefined}
          meta={`${String(item.kind).replace('_', ' ')} · ${item.status}`}
        />
      ))}
      {!items.length ? (
        <AppText color={theme.textSecondary} style={{ marginTop: Spacing.lg }}>
          No retained shared records are available in this archive.
        </AppText>
      ) : null}
    </Screen>
  );
}
