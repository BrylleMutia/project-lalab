import type { LalabState } from '@/domain/types';

export function createEmptyState(userId: string, email = ''): LalabState {
  return {
    currentUserId: userId,
    workspace: {
      id: 'unpaired',
      status: 'awaiting_partner',
      name: 'Our Lalab',
      memberIds: [userId],
    },
    profiles: [
      {
        id: userId,
        displayName: email.split('@')[0] || 'You',
        email,
        favorites: [],
        preferences: [],
        stressors: [],
        preferredSupport: [],
        importantPeople: [],
      },
    ],
    items: [],
    reflections: [],
    checkIn: {
      id: 'not-created',
      workspaceId: 'unpaired',
      weekOf: new Date().toISOString(),
      status: 'draft',
      responses: {},
      version: 1,
    },
    notificationPreferences: {
      plan: true,
      promise: true,
      reflection: true,
      checkIn: true,
      partnerActivity: true,
      detailedPreviews: false,
      dailyReflectionHour: 20,
      weeklyCheckInDay: 0,
      weeklyCheckInHour: 19,
    },
    biometricLockEnabled: false,
    hydrated: false,
  };
}
