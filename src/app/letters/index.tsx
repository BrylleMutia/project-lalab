import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useLalab } from '@/providers/lalab-provider';

export default function LettersScreen() {
  const { state } = useLalab();
  const incoming = state.letters.filter(
    (letter) => letter.recipientId === state.currentUserId && !letter.deletedAt,
  );
  const sent = state.letters.filter(
    (letter) => letter.authorId === state.currentUserId && !letter.deletedAt,
  );
  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="headline">Letters</AppText>
        <AppText>Private correspondence between the two of you.</AppText>
      </View>
      <PrimaryButton icon="compose" onPress={() => router.push('/new-letter' as never)}>
        Write a letter
      </PrimaryButton>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="title">Received</AppText>
        {incoming.length ? (
          incoming.map((letter) => (
            <PaperRow
              key={letter.id}
              icon="envelope"
              title={letter.status === 'read' ? letter.subject || 'A letter' : 'A letter is waiting'}
              detail={letter.status === 'read' ? letter.body : 'Open to read'}
              onPress={() => router.push(`/letters/${letter.id}` as never)}
              trailing={
                <StatusChip
                  label={letter.status === 'read' ? 'Read' : 'Unread'}
                  tone={letter.status === 'read' ? 'success' : 'rose'}
                />
              }
            />
          ))
        ) : (
          <AppText>No received letters yet.</AppText>
        )}
      </View>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="title">Sent and scheduled</AppText>
        {sent.length ? (
          sent.map((letter) => (
            <PaperRow
              key={letter.id}
              icon="envelope"
              title={letter.subject || 'Untitled letter'}
              detail={letter.body}
              onPress={() =>
                router.push(
                  (letter.status === 'draft'
                    ? `/new-letter?id=${letter.id}`
                    : `/letters/${letter.id}`) as never,
                )
              }
              trailing={
                <StatusChip
                  label={letter.status}
                  tone={letter.status === 'read' ? 'success' : letter.status === 'scheduled' ? 'warning' : 'rose'}
                />
              }
            />
          ))
        ) : (
          <AppText>No sent letters yet.</AppText>
        )}
      </View>
    </Screen>
  );
}
