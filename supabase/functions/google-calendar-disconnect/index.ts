import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { user, adminClient } = await requireUser(req);
    const { error } = await adminClient.rpc('delete_google_calendar_credential', {
      target_user: user.id,
    });
    if (error) throw error;
    await adminClient
      .from('calendar_connections')
      .update({ status: 'disconnected', updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('provider', 'google');
    return Response.json({ status: 'disconnected' }, { headers: corsHeaders });
  } catch {
    return Response.json({ error: 'disconnect_failed' }, { status: 500, headers: corsHeaders });
  }
});
