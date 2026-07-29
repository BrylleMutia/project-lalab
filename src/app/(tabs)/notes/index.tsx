import React from 'react';
import { Alert, TextInput, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ComposeFab } from '@/components/compose-button';
import { StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { itemKindLabel } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function NotesScreen() {
  const theme = useTheme();
  const { state, deleteItem } = useLalab();
  const [query, setQuery] = React.useState('');
  const items = state.items.filter((item) => {
    const readable = item.visibility === 'shared' || item.authorId === state.currentUserId;
    const noteKind = item.kind === 'mention' || item.kind === 'profile_fact';
    const match = `${item.title} ${item.detail ?? ''}`.toLowerCase().includes(query.toLowerCase());
    return readable && noteKind && !item.deletedAt && match;
  });

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Screen>
        <TextInput
          accessibilityLabel="Search notes"
          placeholder="Search remembered details"
          placeholderTextColor={theme.textSecondary}
          value={query}
          onChangeText={setQuery}
          style={{
            minHeight: 48,
            paddingHorizontal: Spacing.lg,
            borderRadius: Radius.md,
            backgroundColor: theme.paper,
            color: theme.text,
            fontSize: 16,
          }}
        />
        <View style={{ gap: Spacing.sm }}>
          {items.map((item) => (
            <PaperRow
              key={item.id}
              icon={item.visibility === 'private' ? 'lock' : 'note'}
              title={item.title}
              detail={item.detail}
              meta={`${itemKindLabel(item.kind)} · ${item.visibility === 'private' ? 'Only you' : 'Shared'} · ${item.syncState}`}
              onPress={() =>
                Alert.alert('Remove this note?', 'It will be removed from both devices if shared.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => deleteItem(item.id).catch(() => undefined),
                  },
                ])
              }
              trailing={item.syncState !== 'synced' ? <StatusChip label={item.syncState} tone="warning" /> : undefined}
            />
          ))}
          {!items.length ? (
            <View style={{ alignItems: 'center', gap: Spacing.sm, paddingVertical: 48 }}>
              <AppText variant="title">Nothing tucked away here</AppText>
              <AppText color={theme.textSecondary}>Capture a mention, wish, place, or profile fact.</AppText>
            </View>
          ) : null}
        </View>
      </Screen>
      <ComposeFab />
    </View>
  );
}
