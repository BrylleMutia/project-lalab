import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, Switch, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton, SectionHeader, StatusChip, TextButton } from '@/components/controls';
import { Field } from '@/components/form';
import { PaperRow } from '@/components/paper';
import { Screen } from '@/components/screen';
import { Radius, Spacing } from '@/constants/theme';
import { requestNotificationPermission, scheduleRelationshipRituals } from '@/services/notifications';
import { useAuth } from '@/providers/auth-provider';
import { useLalab } from '@/providers/lalab-provider';
import { useTheme } from '@/hooks/use-theme';
import { deleteAccount, unlinkSpace } from '@/repositories/couple-repository';
import { disableThisUserPushTokens, registerThisDevice } from '@/repositories/device-repository';
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
} from '@/services/google-calendar';

function Setting({
  label,
  detail,
  value,
  onValueChange,
}: {
  label: string;
  detail: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        minHeight: 64,
        padding: Spacing.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.lg,
        borderRadius: Radius.md,
        backgroundColor: theme.paper,
      }}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="bodyStrong">{label}</AppText>
        <AppText variant="caption" color={theme.textSecondary}>
          {detail}
        </AppText>
      </View>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: theme.primary }} />
    </View>
  );
}

export default function UsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { isDemo, signOut } = useAuth();
  const {
    state,
    currentProfile,
    partnerProfile,
    updateCurrentProfile,
    updateNotificationPreferences,
    setBiometricLockEnabled,
    refresh,
  } = useLalab();
  const [name, setName] = React.useState(currentProfile.displayName);
  const [favorites, setFavorites] = React.useState(currentProfile.favorites.join(', '));
  const [preferences, setPreferences] = React.useState(currentProfile.preferences.join(', '));
  const [stressors, setStressors] = React.useState(currentProfile.stressors.join(', '));
  const [support, setSupport] = React.useState(currentProfile.preferredSupport.join(', '));
  const [people, setPeople] = React.useState(currentProfile.importantPeople.join(', '));
  const [dailyHour, setDailyHour] = React.useState(String(state.notificationPreferences.dailyReflectionHour));
  const [weeklyDay, setWeeklyDay] = React.useState(String(state.notificationPreferences.weeklyCheckInDay));
  const [weeklyHour, setWeeklyHour] = React.useState(String(state.notificationPreferences.weeklyCheckInHour));

  const commaList = (value: string) =>
    value
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

  async function toggleReminder(kind: 'reflection' | 'checkIn', enabled: boolean) {
    if (enabled) {
      const allowed = await requestNotificationPermission();
      if (!allowed) {
        Alert.alert('Notifications are off', 'You can enable Lalab notifications in device settings.');
        return;
      }
      await scheduleRelationshipRituals({
        ...state.notificationPreferences,
        [kind]: enabled,
      });
    }
    updateNotificationPreferences({ [kind]: enabled });
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
        <BrandMark size={58} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="headline">{state.workspace.name}</AppText>
          <AppText color={theme.textSecondary}>
            {currentProfile.displayName} & {partnerProfile?.displayName ?? 'waiting for partner'}
          </AppText>
        </View>
        <StatusChip label={isDemo ? 'On-device demo' : state.workspace.status} tone="rose" />
      </View>

      {!isDemo && state.workspace.status === 'awaiting_partner' ? (
        <PaperRow
          icon="envelope"
          title="Partner invitation"
          detail="Open or replace the one-time invitation for your partner."
          meta="Waiting for your partner"
          onPress={() => router.push('/pairing')}
        />
      ) : null}

      <View style={{ gap: Spacing.md }}>
        <SectionHeader title="Your profile" />
        <Field label="Display name" value={name} onChangeText={setName} />
        <Field label="Favorites" value={favorites} onChangeText={setFavorites} hint="Separate items with commas." />
        <Field label="Preferences" value={preferences} onChangeText={setPreferences} hint="Separate items with commas." />
        <Field label="Stressors" value={stressors} onChangeText={setStressors} hint="Separate items with commas." />
        <Field label="Preferred support" value={support} onChangeText={setSupport} hint="Separate items with commas." />
        <Field label="Important people" value={people} onChangeText={setPeople} hint="Separate items with commas." />
        <PrimaryButton
          onPress={() =>
            updateCurrentProfile({
              displayName: name.trim() || currentProfile.displayName,
              favorites: commaList(favorites),
              preferences: commaList(preferences),
              stressors: commaList(stressors),
              preferredSupport: commaList(support),
              importantPeople: commaList(people),
            })
          }>
          Save profile
        </PrimaryButton>
        <PaperRow
          icon="people"
          title="Preferred support"
          detail={currentProfile.preferredSupport.join(' · ')}
          meta="Only you can edit your self-authored profile"
        />
      </View>

      <View style={{ gap: Spacing.md }}>
        <SectionHeader title="Reminders & privacy" />
        <Setting
          label="Plans"
          detail="Local reminders default to 24 hours before"
          value={state.notificationPreferences.plan}
          onValueChange={(plan) => updateNotificationPreferences({ plan })}
        />
        <Setting
          label="Promises"
          detail="Remind you about promises assigned to you"
          value={state.notificationPreferences.promise}
          onValueChange={(promise) => updateNotificationPreferences({ promise })}
        />
        <Setting
          label="Daily reflection"
          detail={`Local hour ${state.notificationPreferences.dailyReflectionHour}:00`}
          value={state.notificationPreferences.reflection}
          onValueChange={(value) => toggleReminder('reflection', value).catch(() => undefined)}
        />
        <Field
          label="Daily reflection hour"
          value={dailyHour}
          onChangeText={setDailyHour}
          keyboardType="number-pad"
          hint="Local hour from 0–23; default is 20 (8:00 PM)."
        />
        <Setting
          label="Weekly check-in"
          detail={`Day ${state.notificationPreferences.weeklyCheckInDay} at ${state.notificationPreferences.weeklyCheckInHour}:00`}
          value={state.notificationPreferences.checkIn}
          onValueChange={(value) => toggleReminder('checkIn', value).catch(() => undefined)}
        />
        <Field
          label="Weekly day"
          value={weeklyDay}
          onChangeText={setWeeklyDay}
          keyboardType="number-pad"
          hint="0 is Sunday through 6 for Saturday."
        />
        <Field
          label="Weekly hour"
          value={weeklyHour}
          onChangeText={setWeeklyHour}
          keyboardType="number-pad"
          hint="Local hour from 0–23; default is 19 (7:00 PM)."
        />
        <PrimaryButton
          onPress={() => {
            const nextDaily = Number(dailyHour);
            const nextDay = Number(weeklyDay);
            const nextWeekly = Number(weeklyHour);
            if (
              !Number.isInteger(nextDaily) ||
              nextDaily < 0 ||
              nextDaily > 23 ||
              !Number.isInteger(nextDay) ||
              nextDay < 0 ||
              nextDay > 6 ||
              !Number.isInteger(nextWeekly) ||
              nextWeekly < 0 ||
              nextWeekly > 23
            ) {
              Alert.alert('Check reminder times', 'Use whole hours 0–23 and a weekly day 0–6.');
              return;
            }
            const next = {
              ...state.notificationPreferences,
              dailyReflectionHour: nextDaily,
              weeklyCheckInDay: nextDay,
              weeklyCheckInHour: nextWeekly,
            };
            updateNotificationPreferences(next);
            scheduleRelationshipRituals(next).catch(() => undefined);
          }}>
          Save reminder times
        </PrimaryButton>
        <Setting
          label="Partner activity"
          detail="Generic push text with an authorized in-app destination"
          value={state.notificationPreferences.partnerActivity}
          onValueChange={(partnerActivity) => {
            updateNotificationPreferences({ partnerActivity });
            if (partnerActivity) registerThisDevice().catch(() => undefined);
            else disableThisUserPushTokens().catch(() => undefined);
          }}
        />
        <Setting
          label="Detailed previews"
          detail="Off keeps lock-screen text generic"
          value={state.notificationPreferences.detailedPreviews}
          onValueChange={(detailedPreviews) => updateNotificationPreferences({ detailedPreviews })}
        />
        <Setting
          label="App lock"
          detail="Use device credentials or biometrics after leaving Lalab"
          value={state.biometricLockEnabled}
          onValueChange={setBiometricLockEnabled}
        />
      </View>

      <View style={{ gap: Spacing.md }}>
        <SectionHeader title="Connections & Coach privacy" />
        <PaperRow
          icon="calendar"
          title="Google Calendar"
          detail={
            state.calendarConnection.status === 'connected'
              ? 'Connected · explicit one-way export only'
              : 'Connect your own account without importing unrelated events'
          }
          meta={state.calendarConnection.status}
          onPress={() => {
            if (state.calendarConnection.status === 'connected') {
              Alert.alert(
                'Disconnect Google Calendar?',
                'Lalab stops future exports. Existing Google events remain in your calendar.',
                [
                  { text: 'Keep connected', style: 'cancel' },
                  {
                    text: 'Disconnect',
                    style: 'destructive',
                    onPress: () =>
                      disconnectGoogleCalendar()
                        .then(refresh)
                        .catch((error) =>
                          Alert.alert(
                            'Couldn’t disconnect',
                            error instanceof Error ? error.message : 'Please try again.',
                          ),
                        ),
                  },
                ],
              );
            } else {
              connectGoogleCalendar()
                .then((connected) => (connected ? refresh() : undefined))
                .catch((error) =>
                  Alert.alert(
                    'Couldn’t connect',
                    error instanceof Error ? error.message : 'Please try again.',
                  ),
                );
            }
          }}
        />
        <PaperRow
          icon="lock"
          title="DeepSeek Coach"
          detail={
            state.coachConsent.acceptedAt && !state.coachConsent.revokedAt
              ? 'Enabled for this account · consent can be revoked in Coach'
              : 'Optional · disabled until you accept the current disclosure'
          }
          meta="Private per user"
          onPress={() => router.push('/(tabs)/coach' as never)}
        />
      </View>

      <View style={{ gap: Spacing.md }}>
        <SectionHeader title="Space & archives" />
        <PaperRow
          icon="lock"
          title="Private material"
          detail="Daily reflections, unrevealed check-ins, and Papa Jack sessions stay author-only."
        />
        <PaperRow
          icon="clock"
          title="Sync status"
          detail="Retry failed changes or review both copies after a concurrent edit."
          onPress={() => router.push('/sync-status' as never)}
        />
        {!isDemo ? (
          <PaperRow
            icon="envelope"
            title="Read-only archives"
            detail="Former shared history that only you can delete from your account."
            onPress={() => router.push('/archives' as never)}
          />
        ) : null}
        <TextButton
          destructive
          onPress={() => {
            if (isDemo) {
              Alert.alert(
                'Demo mode',
                'Unlinking is intentionally disabled in the on-device demo. Connect Supabase to verify the archive transition.',
              );
              return;
            }
            Alert.alert(
              'Unlink this Lalab?',
              'Shared history becomes read-only for both people immediately. Live sharing, writes, pushes, and Realtime updates stop.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Unlink',
                  style: 'destructive',
                  onPress: () =>
                    unlinkSpace(state.workspace.id)
                      .then(() => router.replace('/pairing'))
                      .catch((error) =>
                        Alert.alert('Couldn’t unlink', error instanceof Error ? error.message : 'Try again.'),
                      ),
                },
              ],
            );
          }}>
          Unlink and keep an archive
        </TextButton>
        {!isDemo ? (
          <>
            <TextButton destructive onPress={() => signOut().catch(() => undefined)}>
              Sign out
            </TextButton>
            <TextButton
              destructive
              onPress={() =>
                Alert.alert(
                  'Delete your Lalab account?',
                  'Active sharing is safely archived first, then your account and your own archive access are permanently removed.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete account',
                      style: 'destructive',
                      onPress: () =>
                        deleteAccount()
                          .then(() => signOut())
                          .then(() => router.replace('/sign-in'))
                          .catch((error) =>
                            Alert.alert('Couldn’t delete account', error instanceof Error ? error.message : 'Try again.'),
                          ),
                    },
                  ],
                )
              }>
              Delete account
            </TextButton>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
