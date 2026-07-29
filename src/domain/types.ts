export type Visibility = 'shared' | 'private';
export type RelationshipItemKind =
  | 'mention'
  | 'event'
  | 'date_idea'
  | 'promise'
  | 'action'
  | 'profile_fact';
export type ItemStatus = 'open' | 'snoozed' | 'completed' | 'cancelled';
export type CheckInStatus = 'draft' | 'waiting_for_partner' | 'revealed' | 'completed';
export type WorkspaceStatus = 'awaiting_partner' | 'active' | 'archived';
export type SyncState = 'synced' | 'pending' | 'conflict' | 'failed';
export type NotificationCategory =
  | 'plan'
  | 'promise'
  | 'reflection'
  | 'check_in'
  | 'partner_activity';

export type MemberProfile = {
  id: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  favorites: string[];
  preferences: string[];
  stressors: string[];
  preferredSupport: string[];
  importantPeople: string[];
};

export type Workspace = {
  id: string;
  status: WorkspaceStatus;
  name: string;
  memberIds: string[];
  inviteCode?: string;
  inviteExpiresAt?: string;
};

export type RelationshipItem = {
  id: string;
  workspaceId: string;
  authorId: string;
  subjectId?: string;
  assigneeId?: string;
  kind: RelationshipItemKind;
  title: string;
  detail?: string;
  visibility: Visibility;
  status: ItemStatus;
  startsAt?: string;
  dueAt?: string;
  snoozedUntil?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  syncState: SyncState;
};

export type DailyReflection = {
  id: string;
  workspaceId: string;
  authorId: string;
  feltGood: string;
  needsAttention: string;
  nextIntention: string;
  createdAt: string;
  sharedExcerpt?: string;
  syncState: SyncState;
};

export type CheckInResponse = {
  authorId: string;
  feltGood: string;
  needsAttention: string;
  nextWeek: string;
  submittedAt?: string;
};

export type WeeklyCheckIn = {
  id: string;
  workspaceId: string;
  weekOf: string;
  status: CheckInStatus;
  responses: Record<string, CheckInResponse>;
  revealedAt?: string;
  nextStep?: string;
  nextStepCompletedAt?: string;
  version: number;
};

export type NotificationPreferences = {
  plan: boolean;
  promise: boolean;
  reflection: boolean;
  checkIn: boolean;
  partnerActivity: boolean;
  detailedPreviews: boolean;
  dailyReflectionHour: number;
  weeklyCheckInDay: number;
  weeklyCheckInHour: number;
};

export type SyncConflict<T> = {
  id: string;
  local: T;
  remote: T;
  detectedAt: string;
};

export type LalabState = {
  currentUserId: string;
  workspace: Workspace;
  profiles: MemberProfile[];
  items: RelationshipItem[];
  reflections: DailyReflection[];
  checkIn: WeeklyCheckIn;
  notificationPreferences: NotificationPreferences;
  biometricLockEnabled: boolean;
  hydrated: boolean;
};

export type CaptureInput = {
  kind: RelationshipItemKind;
  title: string;
  detail?: string;
  visibility: Visibility;
  startsAt?: string;
  dueAt?: string;
  subjectId?: string;
  assigneeId?: string;
};

export type ReflectionInput = Pick<
  DailyReflection,
  'feltGood' | 'needsAttention' | 'nextIntention'
>;

export type CheckInInput = Omit<CheckInResponse, 'authorId' | 'submittedAt'>;

export type ThoughtfulAction = {
  sourceItemId?: string;
  title: string;
  reason: string;
  priority: 'promise' | 'event' | 'idea' | 'fallback';
};
