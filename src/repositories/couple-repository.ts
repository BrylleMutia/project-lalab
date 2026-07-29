import { supabase } from '@/lib/supabase';

export async function getCurrentMembership() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('couple_members')
    .select('couple_id, left_at, couples!inner(id, name, status)')
    .is('left_at', null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createSpace(name = 'Our Lalab') {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('create-invitation', { body: { name } });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as {
    coupleId: string;
    invitationId: string;
    expiresAt: string;
    inviteUrl: string;
    token: string;
  };
}

export async function acceptInvitation(token: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('accept-invitation', { body: { token } });
  if (error) throw error;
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
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
}

export async function deleteAccount() {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('delete-account');
  if (error) throw error;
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
