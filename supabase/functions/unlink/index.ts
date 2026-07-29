import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { userClient } = await requireUser(req);
    const { coupleId } = await req.json();
    const { error } = await userClient.rpc('unlink_active_couple', { target_couple: coupleId });
    if (error) throw error;
    return Response.json({ archived: true }, { headers: corsHeaders });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Could not unlink this space.' },
      { status: 400, headers: corsHeaders },
    );
  }
});
