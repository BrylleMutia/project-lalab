import type { NotificationPreferences } from '@/domain/types';

export function nextDailyReminder(
  preferences: NotificationPreferences,
  now = new Date(),
): Date {
  const next = new Date(now);
  next.setHours(preferences.dailyReflectionHour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next;
}

export function nextWeeklyReminder(
  preferences: NotificationPreferences,
  now = new Date(),
): Date {
  const next = new Date(now);
  const dayOffset = (preferences.weeklyCheckInDay - now.getDay() + 7) % 7;
  next.setDate(now.getDate() + dayOffset);
  next.setHours(preferences.weeklyCheckInHour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 7);
  return next;
}
