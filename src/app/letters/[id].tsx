import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, SecondaryButton, StatusChip, TextButton } from '@/components/controls';
import { BotanicalSprig } from '@/components/mail-garden';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';
import { getLetterPhotoUrl } from '@/repositories/media-repository';

export default function LetterReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { state, markLetterRead, cancelLetter } = useLalab();
  const letter = state.letters.find((item) => item.id === id);
  const [photoUrl, setPhotoUrl] = React.useState<string>();
  const photo = letter?.attachments.find((item) => item.kind === 'photo');

  React.useEffect(() => {
    if (letter && letter.recipientId === state.currentUserId && letter.status !== 'read') {
      markLetterRead(letter.id).catch(() => undefined);
    }
  }, [letter, markLetterRead, state.currentUserId]);

  React.useEffect(() => {
    if (!photo?.storagePath) return;
    getLetterPhotoUrl(photo.storagePath)
      .then((value) => setPhotoUrl(value ?? undefined))
      .catch(() => undefined);
  }, [photo?.storagePath]);

  if (!letter) {
    return (
      <Screen>
        <AppText variant="headline">This letter isn’t available</AppText>
        <AppText color={theme.textSecondary}>
          It may be archived, deleted, or unavailable to this account.
        </AppText>
        <SecondaryButton onPress={() => router.replace('/letters' as never)}>Back to letters</SecondaryButton>
      </Screen>
    );
  }

  const author = state.profiles.find((profile) => profile.id === letter.authorId);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: Spacing.xs }}>
          <StatusChip label={letter.status} tone={letter.status === 'read' ? 'success' : 'rose'} />
          <AppText color={theme.textSecondary}>
            From {author?.displayName ?? 'Your person'}
          </AppText>
        </View>
        <BotanicalSprig align="right" size={74} />
      </View>
      <View
        style={{
          minHeight: 430,
          padding: Spacing.xxl,
          gap: Spacing.xl,
          borderRadius: Radius.lg,
          backgroundColor: theme.paper,
          boxShadow: `0 10px 24px ${theme.shadow}`,
        }}>
        <AppText variant="headline">{letter.subject || 'A letter for you'}</AppText>
        <AppText variant="letter">{letter.body}</AppText>
        {photoUrl ? (
          <Image
            source={photoUrl}
            accessibilityLabel="Photo attached to the letter"
            contentFit="cover"
            style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.md }}
          />
        ) : null}
        {letter.attachments
          .filter((item) => item.kind === 'memory_snapshot')
          .map((memory) => (
            <View
              key={memory.id}
              style={{ padding: Spacing.lg, gap: Spacing.xs, borderRadius: Radius.md, backgroundColor: theme.roseWash }}>
              <AppText variant="bodyStrong">{memory.snapshotTitle}</AppText>
              <AppText color={theme.textSecondary}>{memory.snapshotText}</AppText>
            </View>
          ))}
      </View>
      <View style={{ gap: Spacing.xs }}>
        {letter.sentAt ? <AppText color={theme.textSecondary}>Sent {new Date(letter.sentAt).toLocaleString()}</AppText> : null}
        {letter.deliveredAt ? <AppText color={theme.textSecondary}>Delivered {new Date(letter.deliveredAt).toLocaleString()}</AppText> : null}
        {letter.readAt ? <AppText color={theme.textSecondary}>Read {new Date(letter.readAt).toLocaleString()}</AppText> : null}
        {letter.scheduledFor ? <AppText color={theme.textSecondary}>Scheduled for {new Date(letter.scheduledFor).toLocaleString()}</AppText> : null}
      </View>
      {letter.status === 'scheduled' && letter.authorId === state.currentUserId ? (
        <>
          <PrimaryButton onPress={() => router.push(`/new-letter?id=${letter.id}` as never)}>
            Edit or reschedule
          </PrimaryButton>
          <TextButton
            destructive
            onPress={() =>
              Alert.alert('Cancel scheduled letter?', 'The recipient has not been able to access it.', [
                { text: 'Keep scheduled', style: 'cancel' },
                {
                  text: 'Cancel letter',
                  style: 'destructive',
                  onPress: () => cancelLetter(letter.id).catch(() => undefined),
                },
              ])
            }>
            Cancel scheduled letter
          </TextButton>
        </>
      ) : null}
    </Screen>
  );
}
