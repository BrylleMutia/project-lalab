import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { userClient, adminClient, user } = await requireUser(req);
    const { data: active } = await userClient
      .from('couple_members')
      .select('couple_id')
      .is('left_at', null)
      .maybeSingle();
    if (active?.couple_id) {
      const { error } = await userClient.rpc('unlink_active_couple', { target_couple: active.couple_id });
      if (error) throw error;
    }
    const { data: archives } = await userClient
      .from('archive_access')
      .select('couple_id')
      .is('deleted_at', null);
    for (const archive of archives ?? []) {
      const { error } = await userClient.rpc('delete_archive_access', {
        target_couple: archive.couple_id,
      });
      if (error) throw error;
    }
    const { error } = await adminClient.auth.admin.deleteUser(user.id);
    if (error) throw error;
    return Response.json({ deleted: true }, { headers: corsHeaders });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Could not delete account.' },
      { status: 400, headers: corsHeaders },
    );
  }
});
