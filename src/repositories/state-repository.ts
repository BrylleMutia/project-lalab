import type {
  CheckInResponse,
  CoachMessage,
  CoachThread,
  DailyReflection,
  Letter,
  LetterAttachment,
  LalabState,
  MemberProfile,
  RelationshipItem,
  WeeklyCheckIn,
} from '@/domain/types';
import * as Crypto from 'expo-crypto';
import { createEmptyState } from '@/data/empty-state';
import { supabase } from '@/lib/supabase';
import { getCurrentMembership } from '@/repositories/couple-repository';

type Row = Record<string, unknown>;

function asString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

export async function pullCanonicalState(userId: string, email = ''): Promise<LalabState | null> {
  if (!supabase) return null;
  const membership = await getCurrentMembership();
  if (!membership) return null;
  const couple = membership.couples as unknown as Row;
  const workspaceId = asString(membership.couple_id);

  await supabase.from('profiles').upsert(
    {
      id: userId,
      display_name: email.split('@')[0] || 'You',
    },
    { onConflict: 'id', ignoreDuplicates: true },
  );

  const [
    { data: memberRows, error: memberError },
    { data: itemRows, error: itemError },
    { data: reflectionRows, error: reflectionError },
    { data: checkInRows, error: checkInError },
    { data: letterRows, error: letterError },
    { data: calendarConnectionRows, error: calendarConnectionError },
    { data: calendarExportRows, error: calendarExportError },
    { data: consentRows, error: consentError },
    { data: coachThreadRows, error: coachThreadError },
  ] = await Promise.all([
    supabase.from('couple_members').select('user_id').eq('couple_id', workspaceId),
    supabase.from('relationship_items').select('*').eq('workspace_id', workspaceId).order('updated_at', { ascending: false }),
    supabase.from('daily_reflections').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
    supabase.from('check_ins').select('*').eq('workspace_id', workspaceId).order('week_of', { ascending: false }).limit(1),
    supabase.from('letters').select('*, letter_attachments(*)').eq('workspace_id', workspaceId).order('updated_at', { ascending: false }),
    supabase.from('calendar_connections').select('*').eq('user_id', userId).eq('provider', 'google').limit(1),
    supabase.from('calendar_exports').select('*').eq('user_id', userId),
    supabase.from('coach_consents').select('*').eq('user_id', userId).eq('provider', 'deepseek').limit(1),
    supabase.from('coach_threads').select('*, coach_messages(*, coach_message_attachments(*))').eq('owner_id', userId).is('deleted_at', null).order('updated_at', { ascending: false }),
  ]);
  if (
    memberError ||
    itemError ||
    reflectionError ||
    checkInError ||
    letterError ||
    calendarConnectionError ||
    calendarExportError ||
    consentError ||
    coachThreadError
  ) {
    throw (
      memberError ??
      itemError ??
      reflectionError ??
      checkInError ??
      letterError ??
      calendarConnectionError ??
      calendarExportError ??
      consentError ??
      coachThreadError
    );
  }

  const memberIds = (memberRows ?? []).map((row) => asString(row.user_id)).filter(Boolean);
  const { data: profileRows, error: profileError } = await supabase.from('profiles').select('*').in('id', memberIds);
  if (profileError) throw profileError;

  const profiles: MemberProfile[] = (profileRows ?? []).map((row) => ({
    id: asString(row.id),
    displayName: asString(row.display_name, 'Partner'),
    email: row.id === userId ? email : '',
    ...(row.avatar_path ? { avatarUrl: asString(row.avatar_path) } : {}),
    favorites: Array.isArray(row.favorites) ? (row.favorites as string[]) : [],
    preferences: Array.isArray(row.preferences) ? (row.preferences as string[]) : [],
    stressors: Array.isArray(row.stressors) ? (row.stressors as string[]) : [],
    preferredSupport: Array.isArray(row.preferred_support) ? (row.preferred_support as string[]) : [],
    importantPeople: Array.isArray(row.important_people) ? (row.important_people as string[]) : [],
  }));

  const items: RelationshipItem[] = (itemRows ?? []).map((row) => ({
    id: asString(row.id),
    workspaceId: asString(row.workspace_id),
    authorId: asString(row.author_id),
    ...(row.subject_id ? { subjectId: asString(row.subject_id) } : {}),
    ...(row.assignee_id ? { assigneeId: asString(row.assignee_id) } : {}),
    ...(row.assignee_mode
      ? {
          assigneeMode: row.assignee_mode as NonNullable<
            RelationshipItem['assigneeMode']
          >,
        }
      : {}),
    kind: row.kind as RelationshipItem['kind'],
    ...(row.bucket_category
      ? {
          bucketCategory: row.bucket_category as NonNullable<
            RelationshipItem['bucketCategory']
          >,
        }
      : {}),
    ...(row.source_item_id ? { sourceItemId: asString(row.source_item_id) } : {}),
    ...(row.cover_path ? { coverPath: asString(row.cover_path) } : {}),
    title: asString(row.title),
    ...(row.detail ? { detail: asString(row.detail) } : {}),
    visibility: row.visibility as RelationshipItem['visibility'],
    status: row.status as RelationshipItem['status'],
    ...(row.starts_at ? { startsAt: asString(row.starts_at) } : {}),
    ...(row.due_at ? { dueAt: asString(row.due_at) } : {}),
    ...(row.snoozed_until ? { snoozedUntil: asString(row.snoozed_until) } : {}),
    ...(row.completed_at ? { completedAt: asString(row.completed_at) } : {}),
    version: Number(row.version),
    createdAt: asString(row.created_at),
    updatedAt: asString(row.updated_at),
    ...(row.deleted_at ? { deletedAt: asString(row.deleted_at) } : {}),
    syncState: 'synced',
  }));

  const reflections: DailyReflection[] = (reflectionRows ?? []).map((row) => ({
    id: asString(row.id),
    workspaceId: asString(row.workspace_id),
    authorId: asString(row.author_id),
    ...(row.feeling
      ? { feeling: row.feeling as NonNullable<DailyReflection['feeling']> }
      : {}),
    feltGood: asString(row.felt_good),
    needsAttention: asString(row.needs_attention),
    nextIntention: asString(row.next_intention),
    createdAt: asString(row.created_at),
    syncState: 'synced',
  }));

  let letters: Letter[] = (letterRows ?? []).map((row) => {
    const attachmentRows = Array.isArray(row.letter_attachments)
      ? (row.letter_attachments as Row[])
      : [];
    const attachments: LetterAttachment[] = attachmentRows.map((attachment) => ({
      id: asString(attachment.id),
      letterId: asString(attachment.letter_id),
      kind: attachment.kind as LetterAttachment['kind'],
      ...(attachment.storage_path ? { storagePath: asString(attachment.storage_path) } : {}),
      ...(attachment.memory_source
        ? {
            memorySource: attachment.memory_source as NonNullable<
              LetterAttachment['memorySource']
            >,
          }
        : {}),
      ...(attachment.source_record_id ? { sourceRecordId: asString(attachment.source_record_id) } : {}),
      ...(attachment.snapshot_title ? { snapshotTitle: asString(attachment.snapshot_title) } : {}),
      ...(attachment.snapshot_text ? { snapshotText: asString(attachment.snapshot_text) } : {}),
      createdAt: asString(attachment.created_at),
    }));
    return {
      id: asString(row.id),
      workspaceId: asString(row.workspace_id),
      authorId: asString(row.author_id),
      recipientId: asString(row.recipient_id),
      ...(row.subject ? { subject: asString(row.subject) } : {}),
      body: asString(row.body),
      status: row.status as Letter['status'],
      ...(row.scheduled_for ? { scheduledFor: asString(row.scheduled_for) } : {}),
      ...(row.scheduled_timezone ? { scheduledTimezone: asString(row.scheduled_timezone) } : {}),
      ...(row.sent_at ? { sentAt: asString(row.sent_at) } : {}),
      ...(row.delivered_at ? { deliveredAt: asString(row.delivered_at) } : {}),
      ...(row.read_at ? { readAt: asString(row.read_at) } : {}),
      ...(row.cancelled_at ? { cancelledAt: asString(row.cancelled_at) } : {}),
      version: Number(row.version),
      createdAt: asString(row.created_at),
      updatedAt: asString(row.updated_at),
      ...(row.deleted_at ? { deletedAt: asString(row.deleted_at) } : {}),
      attachments,
      syncState: 'synced',
    };
  });
  const newlyDelivered = letters.filter(
    (letter) => letter.recipientId === userId && letter.status === 'sent',
  );
  if (newlyDelivered.length) {
    const deliveredAt = new Date().toISOString();
    await Promise.all(
      newlyDelivered.map((letter) =>
        supabase!.rpc('acknowledge_letter_delivery', { target_letter: letter.id }),
      ),
    );
    const deliveredIds = new Set(newlyDelivered.map((letter) => letter.id));
    letters = letters.map((letter) =>
      deliveredIds.has(letter.id)
        ? {
            ...letter,
            status: 'delivered',
            deliveredAt,
            updatedAt: deliveredAt,
          }
        : letter,
    );
  }

  const coachThreads: CoachThread[] = (coachThreadRows ?? []).map((row) => {
    const messageRows = Array.isArray(row.coach_messages) ? (row.coach_messages as Row[]) : [];
    const messages: CoachMessage[] = messageRows
      .map((message) => {
        const attachments = Array.isArray(message.coach_message_attachments)
          ? (message.coach_message_attachments as Row[])
          : [];
        return {
          id: asString(message.id),
          threadId: asString(message.thread_id),
          role: message.role as CoachMessage['role'],
          content: asString(message.content),
          status: message.status as CoachMessage['status'],
          attachments: attachments.map((attachment) => ({
            id: asString(attachment.id),
            messageId: asString(attachment.message_id),
            sourceType: attachment.source_type as NonNullable<
              LetterAttachment['memorySource']
            >,
            ...(attachment.source_record_id
              ? { sourceRecordId: asString(attachment.source_record_id) }
              : {}),
            snapshotTitle: asString(attachment.snapshot_title),
            snapshotText: asString(attachment.snapshot_text),
          })),
          createdAt: asString(message.created_at),
          ...(message.error_code ? { errorCode: asString(message.error_code) } : {}),
        };
      })
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return {
      id: asString(row.id),
      workspaceId: asString(row.workspace_id),
      ownerId: asString(row.owner_id),
      mode: row.mode as CoachThread['mode'],
      title: asString(row.title),
      messages,
      createdAt: asString(row.created_at),
      updatedAt: asString(row.updated_at),
      ...(row.deleted_at ? { deletedAt: asString(row.deleted_at) } : {}),
    };
  });

  const currentCheckIn = checkInRows?.[0] as Row | undefined;
  let checkIn: WeeklyCheckIn;
  if (currentCheckIn) {
    const { data: responseRows, error } = await supabase
      .from('check_in_responses')
      .select('*')
      .eq('check_in_id', asString(currentCheckIn.id));
    if (error) throw error;
    const responses: Record<string, CheckInResponse> = {};
    for (const row of responseRows ?? []) {
      const authorId = asString(row.author_id);
      responses[authorId] = {
        authorId,
        feltGood: asString(row.felt_good),
        needsAttention: asString(row.needs_attention),
        nextWeek: asString(row.next_week),
        ...(row.submitted_at ? { submittedAt: asString(row.submitted_at) } : {}),
      };
    }
    checkIn = {
      id: asString(currentCheckIn.id),
      workspaceId,
      weekOf: asString(currentCheckIn.week_of),
      status: currentCheckIn.status as WeeklyCheckIn['status'],
      responses,
      ...(currentCheckIn.revealed_at ? { revealedAt: asString(currentCheckIn.revealed_at) } : {}),
      ...(currentCheckIn.next_step ? { nextStep: asString(currentCheckIn.next_step) } : {}),
      ...(currentCheckIn.next_step_completed_at
        ? { nextStepCompletedAt: asString(currentCheckIn.next_step_completed_at) }
        : {}),
      version: Number(currentCheckIn.version),
    };
  } else {
    checkIn = createEmptyState(userId, email).checkIn;
    checkIn.id = Crypto.randomUUID();
    checkIn.workspaceId = workspaceId;
  }

  const base = createEmptyState(userId, email);
  return {
    ...base,
    workspace: {
      id: workspaceId,
      name: asString(couple.name, 'Our Lalab'),
      status: couple.status as LalabState['workspace']['status'],
      memberIds,
    },
    profiles: profiles.length ? profiles : base.profiles,
    items,
    letters,
    reflections,
    checkIn,
    calendarConnection: calendarConnectionRows?.[0]
      ? {
          provider: 'google',
          status: calendarConnectionRows[0].status as LalabState['calendarConnection']['status'],
          ...(calendarConnectionRows[0].account_label
            ? { accountLabel: asString(calendarConnectionRows[0].account_label) }
            : {}),
          ...(calendarConnectionRows[0].connected_at
            ? { connectedAt: asString(calendarConnectionRows[0].connected_at) }
            : {}),
          updatedAt: asString(calendarConnectionRows[0].updated_at),
        }
      : base.calendarConnection,
    calendarExports: (calendarExportRows ?? []).map((row) => ({
      id: asString(row.id),
      userId: asString(row.user_id),
      itemId: asString(row.item_id),
      status: row.status as LalabState['calendarExports'][number]['status'],
      ...(row.exported_version ? { exportedVersion: Number(row.exported_version) } : {}),
      ...(row.exported_at ? { exportedAt: asString(row.exported_at) } : {}),
      ...(row.error_code ? { errorCode: asString(row.error_code) } : {}),
    })),
    coachConsent: consentRows?.[0]
      ? {
          provider: 'deepseek',
          policyVersion: asString(consentRows[0].policy_version),
          acceptedAt: asString(consentRows[0].accepted_at),
          ...(consentRows[0].revoked_at ? { revokedAt: asString(consentRows[0].revoked_at) } : {}),
        }
      : base.coachConsent,
    coachThreads,
    hydrated: true,
  };
}

export async function submitServerCheckIn(
  checkIn: WeeklyCheckIn,
  response: Omit<CheckInResponse, 'authorId' | 'submittedAt'>,
) {
  if (!supabase) return;
  const { error: checkInError } = await supabase.from('check_ins').upsert(
    {
      id: checkIn.id,
      workspace_id: checkIn.workspaceId,
      week_of: checkIn.weekOf.slice(0, 10),
      status: 'draft',
      version: 1,
    },
    { onConflict: 'workspace_id,week_of', ignoreDuplicates: true },
  );
  if (checkInError) throw checkInError;
  const { data: canonical, error: canonicalError } = await supabase
    .from('check_ins')
    .select('id')
    .eq('workspace_id', checkIn.workspaceId)
    .eq('week_of', checkIn.weekOf.slice(0, 10))
    .single();
  if (canonicalError) throw canonicalError;
  const { error } = await supabase.rpc('submit_check_in_response', {
    target_check_in: canonical.id,
    response_felt_good: response.feltGood,
    response_needs_attention: response.needsAttention,
    response_next_week: response.nextWeek,
  });
  if (error) throw error;
}

export async function withdrawServerCheckIn(checkInId: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('withdraw_check_in_response', { target_check_in: checkInId });
  if (error) throw error;
}

export async function setServerCheckInNextStep(checkInId: string, value: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('set_check_in_next_step', {
    target_check_in: checkInId,
    value,
  });
  if (error) throw error;
}

export async function completeServerCheckIn(checkInId: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('complete_check_in', { target_check_in: checkInId });
  if (error) throw error;
}
