import { router, useLocalSearchParams } from 'expo-router';
import { Alert, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PrimaryButton, SecondaryButton, StatusChip } from '@/components/controls';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLalab } from '@/providers/lalab-provider';
import { exportCalendarItem } from '@/services/google-calendar';

export default function CalendarItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { state } = useLalab();
  const item = state.items.find((entry) => entry.id === id && !entry.deletedAt);
  if (!item) {
    return (
      <Screen>
        <AppText variant="headline">This calendar item isn’t available</AppText>
        <AppText color={theme.textSecondary}>
          It may be private, archived, deleted, or unavailable to this account.
        </AppText>
        <SecondaryButton onPress={() => router.replace('/(tabs)/calendar' as never)}>Back to calendar</SecondaryButton>
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ gap: Spacing.sm }}>
        <StatusChip label={item.visibility === 'private' ? 'Personal' : 'Shared'} tone="rose" />
        <AppText variant="headline">{item.title}</AppText>
        {item.detail ? <AppText color={theme.textSecondary}>{item.detail}</AppText> : null}
      </View>
      <PaperRow
        icon="calendar"
        title={item.startsAt ? new Date(item.startsAt).toLocaleString() : 'No start time'}
        detail={item.sourceItemId ? 'Linked to its original bucket-list wish' : undefined}
      />
      <View style={{ gap: Spacing.sm }}>
        <AppText variant="title">Export preview</AppText>
        <AppText color={theme.textSecondary}>
          Lalab sends this title, time, and detail to your connected Google account only after you confirm.
          It does not read unrelated Google events, and your partner’s account is unaffected.
        </AppText>
      </View>
      <PrimaryButton
        disabled={state.calendarConnection.status !== 'connected'}
        onPress={() =>
          Alert.alert(
            'Export this event?',
            'Only the previewed title, time, and detail are sent to your connected Google account.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Export',
                onPress: () =>
                  exportCalendarItem(item.id)
                    .then(() => Alert.alert('Exported', 'This Lalab event is now in your Google Calendar.'))
                    .catch((error) =>
                      Alert.alert(
                        'Couldn’t export',
                        error instanceof Error ? error.message : 'Please try again.',
                      ),
                    ),
              },
            ],
          )
        }>
        Export to my Google Calendar
      </PrimaryButton>
    </Screen>
  );
}
