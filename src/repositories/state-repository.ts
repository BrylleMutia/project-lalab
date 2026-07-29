import type {
  CheckInResponse,
  DailyReflection,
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
  ] = await Promise.all([
    supabase.from('couple_members').select('user_id').eq('couple_id', workspaceId),
    supabase.from('relationship_items').select('*').eq('workspace_id', workspaceId).order('updated_at', { ascending: false }),
    supabase.from('daily_reflections').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
    supabase.from('check_ins').select('*').eq('workspace_id', workspaceId).order('week_of', { ascending: false }).limit(1),
  ]);
  if (memberError || itemError || reflectionError || checkInError) {
    throw memberError ?? itemError ?? reflectionError ?? checkInError;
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
    kind: row.kind as RelationshipItem['kind'],
    title: asString(row.title),
    ...(row.detail ? { detail: asString(row.detail) } : {}),
    visibility: row.visibility as RelationshipItem['visibility'],
    status: row.status as RelationshipItem['status'],
    ...(row.starts_at ? { startsAt: asString(row.starts_at) } : {}),
    ...(row.due_at ? { dueAt: asString(row.due_at) } : {}),
    ...(row.snoozed_until ? { snoozedUntil: asString(row.snoozed_until) } : {}),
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
    feltGood: asString(row.felt_good),
    needsAttention: asString(row.needs_attention),
    nextIntention: asString(row.next_intention),
    createdAt: asString(row.created_at),
    syncState: 'synced',
  }));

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
    reflections,
    checkIn,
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
