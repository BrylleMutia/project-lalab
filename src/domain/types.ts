export type Visibility = 'shared' | 'private';
export type RelationshipItemKind =
  | 'mention'
  | 'event'
  | 'bucket_item'
  | 'todo'
  | 'date_idea'
  | 'promise'
  | 'action'
  | 'profile_fact';
export type ItemStatus = 'open' | 'snoozed' | 'completed' | 'cancelled';
export type CheckInStatus = 'draft' | 'waiting_for_partner' | 'revealed' | 'completed';
export type WorkspaceStatus = 'awaiting_partner' | 'active' | 'archived';
export type SyncState = 'synced' | 'pending' | 'conflict' | 'failed';
export type NotificationCategory =
  | 'letter'
  | 'plan'
  | 'todo'
  | 'promise'
  | 'reflection'
  | 'check_in'
  | 'partner_activity';
export type DailyFeeling = 'amazing' | 'good' | 'okay' | 'tough' | 'hard';
export type BucketCategory = 'travel' | 'food' | 'event' | 'place' | 'activity' | 'other';
export type TodoAssigneeMode = 'unassigned' | 'person' | 'both';
export type LetterStatus = 'draft' | 'scheduled' | 'sent' | 'delivered' | 'read' | 'cancelled';
export type LetterAttachmentKind = 'photo' | 'memory_snapshot';
export type LetterMemorySource =
  | 'mention'
  | 'profile_fact'
  | 'bucket_item'
  | 'event'
  | 'completed_todo'
  | 'reflection_excerpt';
export type CalendarConnectionStatus = 'disconnected' | 'connected' | 'needs_reauth' | 'error';
export type CalendarExportStatus = 'not_exported' | 'exporting' | 'exported' | 'stale' | 'failed';
export type CoachMessageStatus = 'pending' | 'complete' | 'blocked' | 'failed';
export type CoachMode =
  | 'cool_down'
  | 'understand'
  | 'perspective'
  | 'prepare_message'
  | 'disagreement';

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
  assigneeMode?: TodoAssigneeMode;
  kind: RelationshipItemKind;
  bucketCategory?: BucketCategory;
  sourceItemId?: string;
  coverPath?: string;
  title: string;
  detail?: string;
  visibility: Visibility;
  status: ItemStatus;
  startsAt?: string;
  dueAt?: string;
  snoozedUntil?: string;
  completedAt?: string;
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
  feeling?: DailyFeeling;
  feltGood: string;
  needsAttention: string;
  nextIntention: string;
  createdAt: string;
  sharedExcerpt?: string;
  syncState: SyncState;
};

export type LetterAttachment = {
  id: string;
  letterId: string;
  kind: LetterAttachmentKind;
  storagePath?: string;
  memorySource?: LetterMemorySource;
  sourceRecordId?: string;
  snapshotTitle?: string;
  snapshotText?: string;
  createdAt: string;
};

export type Letter = {
  id: string;
  workspaceId: string;
  authorId: string;
  recipientId: string;
  subject?: string;
  body: string;
  status: LetterStatus;
  scheduledFor?: string;
  scheduledTimezone?: string;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  cancelledAt?: string;
  archivedAt?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  attachments: LetterAttachment[];
  syncState: SyncState;
};

export type CalendarConnection = {
  provider: 'google';
  status: CalendarConnectionStatus;
  accountLabel?: string;
  connectedAt?: string;
  updatedAt?: string;
};

export type CalendarExport = {
  id: string;
  userId: string;
  itemId: string;
  status: CalendarExportStatus;
  exportedVersion?: number;
  exportedAt?: string;
  errorCode?: string;
};

export type CoachConsent = {
  provider: 'deepseek';
  policyVersion: string;
  acceptedAt?: string;
  revokedAt?: string;
};

export type CoachMessageAttachment = {
  id: string;
  messageId: string;
  sourceType: LetterMemorySource;
  sourceRecordId?: string;
  snapshotTitle: string;
  snapshotText: string;
};

export type CoachMessage = {
  id: string;
  threadId: string;
  role: 'user' | 'assistant';
  content: string;
  status: CoachMessageStatus;
  attachments: CoachMessageAttachment[];
  createdAt: string;
  errorCode?: string;
};

export type CoachThread = {
  id: string;
  workspaceId: string;
  ownerId: string;
  mode: CoachMode;
  title: string;
  messages: CoachMessage[];
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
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
  letters: Letter[];
  reflections: DailyReflection[];
  checkIn: WeeklyCheckIn;
  calendarConnection: CalendarConnection;
  calendarExports: CalendarExport[];
  coachConsent: CoachConsent;
  coachThreads: CoachThread[];
  notificationPreferences: NotificationPreferences;
  biometricLockEnabled: boolean;
  hydrated: boolean;
};

export type CaptureInput = {
  kind: RelationshipItemKind;
  title: string;
  detail?: string;
  visibility: Visibility;
  bucketCategory?: BucketCategory;
  sourceItemId?: string;
  coverPath?: string;
  startsAt?: string;
  dueAt?: string;
  subjectId?: string;
  assigneeId?: string;
  assigneeMode?: TodoAssigneeMode;
};

export type LetterDraftInput = {
  id?: string;
  subject?: string;
  body: string;
  scheduledFor?: string;
  scheduledTimezone?: string;
  attachments?: LetterAttachment[];
};

export type CoachSendInput = {
  threadId: string;
  content: string;
  attachments?: CoachMessageAttachment[];
  idempotencyKey: string;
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
