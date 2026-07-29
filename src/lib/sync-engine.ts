import type { CheckInInput, DailyReflection, RelationshipItem, WeeklyCheckIn } from '@/domain/types';
import {
  listOutbox,
  markOutboxAttempt,
  removeOutbox,
  type OutboxOperation,
} from '@/lib/local-database';
import { supabase } from '@/lib/supabase';
import { submitServerCheckIn } from '@/repositories/state-repository';

function toServerItem(item: RelationshipItem) {
  return {
    id: item.id,
    workspace_id: item.workspaceId,
    author_id: item.authorId,
    subject_id: item.subjectId ?? null,
    assignee_id: item.assigneeId ?? null,
    kind: item.kind,
    title: item.title,
    detail: item.detail ?? null,
    visibility: item.visibility,
    status: item.status,
    starts_at: item.startsAt ?? null,
    due_at: item.dueAt ?? null,
    snoozed_until: item.snoozedUntil ?? null,
    version: item.version,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
    deleted_at: item.deletedAt ?? null,
  };
}

async function flushOperation(operation: OutboxOperation) {
  if (!supabase) return false;

  if (operation.tableName === 'daily_reflections') {
    const reflection = operation.payload as DailyReflection;
    const { error } = await supabase.from('daily_reflections').upsert({
      id: reflection.id,
      workspace_id: reflection.workspaceId,
      author_id: reflection.authorId,
      felt_good: reflection.feltGood,
      needs_attention: reflection.needsAttention,
      next_intention: reflection.nextIntention,
      created_at: reflection.createdAt,
      updated_at: reflection.createdAt,
    });
    if (error) throw error;
    return true;
  }

  if (operation.tableName === 'check_ins') {
    const payload = operation.payload as { checkIn: WeeklyCheckIn; response: CheckInInput };
    await submitServerCheckIn(payload.checkIn, payload.response);
    return true;
  }

  if (operation.tableName !== 'relationship_items') return false;

  if (operation.operation === 'delete') {
    const payload = operation.payload as Pick<RelationshipItem, 'id' | 'deletedAt'>;
    const { error } = await supabase
      .from('relationship_items')
      .update({ deleted_at: payload.deletedAt ?? new Date().toISOString() })
      .eq('id', payload.id);
    if (error) throw error;
    return true;
  }

  const item = operation.payload as RelationshipItem;
  if (item.version === 1) {
    const { error } = await supabase.from('relationship_items').upsert(toServerItem(item), {
      onConflict: 'id',
      ignoreDuplicates: true,
    });
    if (error) throw error;
  } else {
    const { data, error } = await supabase
      .from('relationship_items')
      .update(toServerItem(item))
      .eq('id', item.id)
      .eq('version', item.version - 1)
      .select('id');
    if (error) throw error;
    if (!data?.length) {
      throw new Error('Version conflict: the server copy changed while this edit was pending.');
    }
  }
  return true;
}

export async function flushOutbox() {
  if (!supabase) return { completed: 0, failed: 0 };
  const operations = await listOutbox();
  let completed = 0;
  let failed = 0;

  for (const operation of operations) {
    try {
      if (await flushOperation(operation)) {
        await removeOutbox(operation.id);
        completed += 1;
      }
    } catch {
      await markOutboxAttempt(operation.id);
      failed += 1;
    }
  }
  return { completed, failed };
}
