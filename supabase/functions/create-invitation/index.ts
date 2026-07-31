import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { userClient } = await requireUser(req);
    const body = await req.json().catch(() => ({}));
    const random = crypto.getRandomValues(new Uint8Array(18));
    const token = Array.from(random, (byte) => byte.toString(16).padStart(2, '0')).join('');
    const { data, error } = await userClient.rpc('create_couple_invitation', {
      raw_token: token,
      space_name: typeof body.name === 'string' ? body.name : 'Our Lalab',
    });
    if (error) throw error;
    const invitation = Array.isArray(data) ? data[0] : data;
    if (!invitation) throw new Error('The invitation could not be created.');
    if (!invitation.invitation_id) {
      return Response.json(
        {
          kind: 'existing_workspace',
          coupleId: invitation.couple_id,
          workspaceStatus: 'active',
        },
        { headers: corsHeaders },
      );
    }
    return Response.json(
      {
        kind: 'invitation',
        coupleId: invitation.couple_id,
        invitationId: invitation.invitation_id,
        expiresAt: invitation.expires_at,
        inviteUrl: `lalab://invite/${token}`,
        token,
      },
      { headers: corsHeaders },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Could not create invitation.' },
      { status: 400, headers: corsHeaders },
    );
  }
});
