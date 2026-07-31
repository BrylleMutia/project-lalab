import { FunctionsHttpError } from '@supabase/supabase-js';

import type { CoachMessageAttachment, CoachMode } from '@/domain/types';
import { supabase } from '@/lib/supabase';

export const COACH_POLICY_VERSION = '2026-07-30';

export async function persistCoachConsent(userId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('coach_consents').upsert(
    {
      user_id: userId,
      provider: 'deepseek',
      policy_version: COACH_POLICY_VERSION,
      accepted_at: new Date().toISOString(),
      revoked_at: null,
    },
    { onConflict: 'user_id,provider' },
  );
  if (error) throw error;
}

export async function persistCoachRevocation(userId: string) {
  if (!supabase) return;
  const { error } = await supabase
    .from('coach_consents')
    .update({ revoked_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('provider', 'deepseek');
  if (error) throw error;
}

export async function deleteCoachThreadRecord(threadId: string) {
  if (!supabase) return;
  const { error } = await supabase
    .from('coach_threads')
    .update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', threadId);
  if (error) throw error;
}

export type CoachResponse = {
  reply: string;
  riskLevel: 'none' | 'elevated' | 'urgent';
  suggestedActions: string[];
};

export async function requestCoachResponse(input: {
  threadId: string;
  mode: CoachMode;
  content: string;
  attachments: CoachMessageAttachment[];
  idempotencyKey: string;
}): Promise<CoachResponse> {
  if (!supabase) throw new Error('Coach is unavailable without a Supabase connection.');
  const { data, error } = await supabase.functions.invoke('coach-respond', {
    body: {
      thread_id: input.threadId,
      mode: input.mode,
      content: input.content,
      attachments: input.attachments.map((attachment) => ({
        source_type: attachment.sourceType,
        source_record_id: attachment.sourceRecordId,
        snapshot_title: attachment.snapshotTitle,
        snapshot_text: attachment.snapshotText,
      })),
      idempotency_key: input.idempotencyKey,
    },
  });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const value = (await error.context.json().catch(() => null)) as { error?: string } | null;
      if (value?.error === 'not_configured') throw new Error('Coach is not configured yet.');
      if (value?.error === 'consent_required') {
        throw new Error('Accept the current Coach privacy disclosure before sending.');
      }
      if (value?.error === 'rate_limited' || value?.error === 'too_many_active') {
        throw new Error('Coach needs a short pause before another request.');
      }
      if (value?.error === 'timeout') throw new Error('Coach took too long to respond. Try again manually.');
    }
    const message = error.message.includes('non-2xx')
      ? 'Coach could not respond. Check the server configuration and try again.'
      : error.message;
    throw new Error(message);
  }
  if (!data || typeof data.reply !== 'string') throw new Error('Coach returned an invalid response.');
  return {
    reply: data.reply,
    riskLevel: data.risk_level,
    suggestedActions: Array.isArray(data.suggested_actions) ? data.suggested_actions : [],
  };
}
