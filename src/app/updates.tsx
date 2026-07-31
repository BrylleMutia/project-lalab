import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';

export default function UpdatesScreen() {
  const theme = useTheme();
  const { state } = useLalab();
  const letters = state.letters.filter(
    (letter) => letter.recipientId === state.currentUserId && ['sent', 'delivered'].includes(letter.status),
  );
  const pending = state.items.filter((item) => item.syncState === 'failed' || item.syncState === 'conflict');
  const assigned = state.items.filter(
    (item) => item.kind === 'todo' && item.assigneeId === state.currentUserId && item.status === 'open',
  );
  const empty = !letters.length && !pending.length && !assigned.length;
  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="headline">Only what needs attention</AppText>
        <AppText color={theme.textSecondary}>
          Updates show actionable changes, never presence, read receipts as pressure, or an activity log.
        </AppText>
      </View>
      {letters.map((letter) => (
        <PaperRow
          key={letter.id}
          icon="envelope"
          title="A letter is waiting"
          detail="Open it when you have a quiet moment."
          onPress={() => router.push(`/letters/${letter.id}` as never)}
        />
      ))}
      {assigned.map((todo) => (
        <PaperRow
          key={todo.id}
          icon="check"
          title={todo.title}
          detail={todo.detail}
          meta="Shared todo"
          onPress={() => router.push('/(tabs)/together' as never)}
        />
      ))}
      {pending.map((item) => (
        <PaperRow
          key={item.id}
          icon="note"
          title="A change needs review"
          detail={item.title}
          meta={item.syncState}
          onPress={() => router.push('/sync-status')}
        />
      ))}
      {empty ? (
        <View style={{ alignItems: 'center', gap: Spacing.sm, paddingVertical: 48 }}>
          <AppText variant="title">All quiet here</AppText>
          <AppText color={theme.textSecondary}>There is nothing asking for your attention.</AppText>
        </View>
      ) : null}
    </Screen>
  );
}
