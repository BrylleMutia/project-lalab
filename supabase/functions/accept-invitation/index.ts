import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { userClient } = await requireUser(req);
    const { token } = await req.json();
    if (typeof token !== 'string' || token.length < 20) throw new Error('Invitation token is missing.');
    const { data, error } = await userClient.rpc('accept_couple_invitation', { raw_token: token });
    if (error) throw error;
    return Response.json({ coupleId: data }, { headers: corsHeaders });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Could not accept invitation.' },
      { status: 400, headers: corsHeaders },
    );
  }
});
