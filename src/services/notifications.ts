import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

import type { NotificationPreferences, RelationshipItem } from '@/domain/types';
import { nextDailyReminder, nextWeeklyReminder } from '@/domain/reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission() {
  if (process.env.EXPO_OS === 'android') {
    await Notifications.setNotificationChannelAsync('lalab-general', {
      name: 'Lalab reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 180],
      lightColor: '#A62F58',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleRelationshipRituals(preferences: NotificationPreferences) {
  const granted = await requestNotificationPermission();
  if (!granted) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (preferences.reflection) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'A quiet moment for Lalab',
        body: 'Take a few minutes to reflect.',
        data: { url: '/reflection' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: nextDailyReminder(preferences) },
    });
  }

  if (preferences.checkIn) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Your weekly Lalab check-in',
        body: 'Answer privately. Open together.',
        data: { url: '/check-in' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: nextWeeklyReminder(preferences) },
    });
  }
  return true;
}

export async function getExpoPushToken() {
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) return null;
  const granted = await requestNotificationPermission();
  if (!granted) return null;
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

export async function scheduleItemReminder(
  item: RelationshipItem,
  preferences: NotificationPreferences,
) {
  const target = item.startsAt ?? item.dueAt;
  if (!target) return false;
  const reminderAt = new Date(new Date(target).getTime() - 24 * 60 * 60 * 1000);
  if (reminderAt.getTime() <= Date.now()) return false;
  const allowed = await requestNotificationPermission();
  if (!allowed) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lalab',
      body: preferences.detailedPreviews ? item.title : 'You have something coming up in Lalab',
      data: { destination: `lalab://plans/${item.id}`, recordId: item.id },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminderAt },
  });
  return true;
}
