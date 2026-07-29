import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { deleteArchiveAccess, listArchives } from '@/repositories/couple-repository';
import { useTheme } from '@/hooks/use-theme';

type Archive = Awaited<ReturnType<typeof listArchives>>[number];

export default function ArchivesScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [archives, setArchives] = React.useState<Archive[]>([]);

  React.useEffect(() => {
    listArchives().then(setArchives).catch(() => setArchives([]));
  }, []);

  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="headline">Former shared history</AppText>
        <AppText color={theme.textSecondary}>
          Each person controls their own read-only archive access independently.
        </AppText>
      </View>
      {archives.map((archive) => {
        const couple = archive.couples as unknown as { name: string; archived_at?: string };
        return (
          <PaperRow
            key={archive.couple_id}
            icon="envelope"
            title={couple.name}
            detail={couple.archived_at ? `Archived ${new Date(couple.archived_at).toLocaleDateString()}` : 'Read-only'}
            meta="Tap to read"
            onPress={() => router.push(`/archives/${archive.couple_id}` as never)}
            trailing={<StatusChip label="Read only" />}
          />
        );
      })}
      {!archives.length ? (
        <AppText color={theme.textSecondary}>You do not have any former Lalab archives.</AppText>
      ) : null}
      {archives.map((archive) => (
        <PaperRow
          key={`delete-${archive.couple_id}`}
          icon="lock"
          title="Delete my archive access"
          detail="This does not delete the other person’s archive. Shared data is purged only after both delete access."
          onPress={() =>
            Alert.alert('Delete your archive access?', 'This cannot be undone on this account.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete access',
                style: 'destructive',
                onPress: () =>
                  deleteArchiveAccess(archive.couple_id)
                    .then(() => setArchives((current) => current.filter((item) => item.couple_id !== archive.couple_id)))
                    .catch((error) =>
                      Alert.alert('Couldn’t delete access', error instanceof Error ? error.message : 'Try again.'),
                    ),
              },
            ])
          }
        />
      ))}
    </Screen>
  );
}
