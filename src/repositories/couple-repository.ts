import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type WorkspaceStatus = Database['public']['Enums']['workspace_status'];

export type CurrentMembership = {
  couple_id: string;
  left_at: string | null;
  couples: {
    id: string;
    name: string;
    status: WorkspaceStatus;
  };
};

export type CreateSpaceResult =
  | {
      kind: 'invitation';
      coupleId: string;
      invitationId: string;
      expiresAt: string;
      inviteUrl: string;
      token: string;
    }
  | {
      kind: 'existing_workspace';
      coupleId: string;
      workspaceStatus: Extract<WorkspaceStatus, 'awaiting_partner' | 'active'>;
    };

export function workspaceFromMembership(membership: CurrentMembership | null) {
  return membership?.couples ?? null;
}

async function functionErrorMessage(error: unknown, fallback: string) {
  if (error instanceof FunctionsHttpError) {
    const body = (await error.context.json().catch(() => null)) as { error?: unknown } | null;
    if (typeof body?.error === 'string' && body.error.trim()) return body.error;
  }
  if (error instanceof Error && error.message && !error.message.includes('non-2xx')) return error.message;
  return fallback;
}

export async function getCurrentMembership(): Promise<CurrentMembership | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('couple_members')
    .select('couple_id, left_at, couples!inner(id, name, status)')
    .is('left_at', null)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as CurrentMembership | null;
}

export async function createSpace(name = 'Our Lalab'): Promise<CreateSpaceResult> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('create-invitation', { body: { name } });
  if (error) {
    // A previous request may have committed before the app was closed or lost its
    // response. Recover the canonical membership instead of inviting the user to
    // create an impossible second workspace.
    const membership = await getCurrentMembership().catch(() => null);
    const workspace = workspaceFromMembership(membership);
    if (workspace && workspace.status !== 'archived') {
      return {
        kind: 'existing_workspace',
        coupleId: workspace.id,
        workspaceStatus: workspace.status,
      };
    }
    throw new Error(await functionErrorMessage(error, 'Lalab could not create the space. Please try again.'));
  }
  if (data?.error) throw new Error(data.error);
  if (data?.kind === 'existing_workspace') {
    return {
      kind: 'existing_workspace',
      coupleId: data.coupleId,
      workspaceStatus: data.workspaceStatus,
    };
  }
  return {
    kind: 'invitation',
    coupleId: data.coupleId,
    invitationId: data.invitationId,
    expiresAt: data.expiresAt,
    inviteUrl: data.inviteUrl,
    token: data.token,
  };
}

export async function acceptInvitation(token: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('accept-invitation', { body: { token } });
  if (error) throw new Error(await functionErrorMessage(error, 'This invitation could not be opened.'));
  if (data?.error) throw new Error(data.error);
  return data as { coupleId: string };
}

export async function revokeInvitation(invitationId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('invitations')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', invitationId);
  if (error) throw error;
}

export async function unlinkSpace(coupleId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('unlink', { body: { coupleId } });
  if (error) throw new Error(await functionErrorMessage(error, 'Lalab could not unlink this space.'));
  if (data?.error) throw new Error(data.error);
}

export async function deleteAccount() {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('delete-account');
  if (error) throw new Error(await functionErrorMessage(error, 'Lalab could not delete this account.'));
  if (data?.error) throw new Error(data.error);
}

export async function listArchives() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('archive_access')
    .select('couple_id, created_at, couples!inner(name, archived_at, status)')
    .is('deleted_at', null)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function readArchive(coupleId: string) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('relationship_items')
    .select('*')
    .eq('workspace_id', coupleId)
    .eq('visibility', 'shared')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function deleteArchiveAccess(coupleId: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('delete_archive_access', { target_couple: coupleId });
  if (error) throw error;
}
