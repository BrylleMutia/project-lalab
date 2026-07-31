import type { CheckInInput, DailyReflection, Letter, RelationshipItem, WeeklyCheckIn } from '@/domain/types';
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
    assignee_mode: item.assigneeMode ?? null,
    kind: item.kind,
    bucket_category: item.bucketCategory ?? null,
    source_item_id: item.sourceItemId ?? null,
    cover_path: item.coverPath ?? null,
    title: item.title,
    detail: item.detail ?? null,
    visibility: item.visibility,
    status: item.status,
    starts_at: item.startsAt ?? null,
    due_at: item.dueAt ?? null,
    snoozed_until: item.snoozedUntil ?? null,
    completed_at: item.completedAt ?? null,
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
      feeling: reflection.feeling ?? null,
      felt_good: reflection.feltGood,
      needs_attention: reflection.needsAttention,
      next_intention: reflection.nextIntention,
      created_at: reflection.createdAt,
      updated_at: reflection.createdAt,
    });
    if (error) throw error;
    return true;
  }

  if (operation.tableName === 'letters') {
    const letter = operation.payload as Letter;
    if (operation.operation === 'delete') {
      const payload = operation.payload as { id: string; storagePaths?: string[] };
      if (payload.storagePaths?.length) {
        const { error: storageError } = await supabase.storage
          .from('letter-media')
          .remove(payload.storagePaths);
        if (storageError) throw storageError;
      }
      const { error: attachmentError } = await supabase
        .from('letter_attachments')
        .delete()
        .eq('letter_id', payload.id);
      if (attachmentError) throw attachmentError;
      const { error } = await supabase.from('letters').delete().eq('id', payload.id);
      if (error) throw error;
      return true;
    }
    if (letter.status === 'sent') {
      const { error } = await supabase.rpc('send_letter', { target_letter: letter.id });
      if (error) throw error;
      return true;
    }
    if (letter.status === 'scheduled') {
      const { error } = await supabase.rpc('schedule_letter', {
        target_letter: letter.id,
        release_at: letter.scheduledFor,
        author_timezone: letter.scheduledTimezone ?? 'UTC',
      });
      if (error) throw error;
      return true;
    }
    if (letter.status === 'cancelled') {
      const { error } = await supabase.rpc('cancel_scheduled_letter', { target_letter: letter.id });
      if (error) throw error;
      return true;
    }
    if (letter.status === 'read') {
      const { error } = await supabase.rpc('mark_letter_read', { target_letter: letter.id });
      if (error) throw error;
      return true;
    }
    if (letter.status === 'delivered') {
      const { error } = await supabase.rpc('acknowledge_letter_delivery', {
        target_letter: letter.id,
      });
      if (error) throw error;
      return true;
    }
    const { error } = await supabase.from('letters').upsert({
      id: letter.id,
      workspace_id: letter.workspaceId,
      author_id: letter.authorId,
      recipient_id: letter.recipientId,
      subject: letter.subject ?? null,
      body: letter.body,
      status: 'draft',
      version: letter.version,
      created_at: letter.createdAt,
      updated_at: letter.updatedAt,
    });
    if (error) throw error;
    if (letter.attachments.length) {
      const { error: attachmentError } = await supabase.from('letter_attachments').upsert(
        letter.attachments.map((attachment) => ({
          id: attachment.id,
          letter_id: letter.id,
          kind: attachment.kind,
          storage_path: attachment.storagePath ?? null,
          memory_source: attachment.memorySource ?? null,
          source_record_id: attachment.sourceRecordId ?? null,
          snapshot_title: attachment.snapshotTitle ?? null,
          snapshot_text: attachment.snapshotText ?? null,
          created_at: attachment.createdAt,
        })),
      );
      if (attachmentError) throw attachmentError;
    }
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
