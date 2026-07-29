import { nextDailyReminder, nextWeeklyReminder } from '@/domain/reminders';
import type { NotificationPreferences } from '@/domain/types';

const preferences: NotificationPreferences = {
  plan: true,
  promise: true,
  reflection: true,
  checkIn: true,
  partnerActivity: true,
  detailedPreviews: false,
  dailyReflectionHour: 20,
  weeklyCheckInDay: 0,
  weeklyCheckInHour: 19,
};

describe('reminder computation', () => {
  it('schedules the daily reflection for the same day when still ahead', () => {
    const now = new Date(2026, 6, 30, 10, 0);
    const result = nextDailyReminder(preferences, now);
    expect(result.getDate()).toBe(30);
    expect(result.getHours()).toBe(20);
  });

  it('moves a passed daily reminder to tomorrow', () => {
    const now = new Date(2026, 6, 30, 21, 0);
    expect(nextDailyReminder(preferences, now).getDate()).toBe(31);
  });

  it('schedules Sunday at 7 PM using calendar setters so local DST rules apply', () => {
    const now = new Date(2026, 6, 30, 10, 0);
    const result = nextWeeklyReminder(preferences, now);
    expect(result.getDay()).toBe(0);
    expect(result.getHours()).toBe(19);
  });
});
