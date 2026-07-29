import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { adminClient, user } = await requireUser(req);
    const { recipientId, destination, recordId } = await req.json();
    if (typeof recipientId !== 'string' || typeof destination !== 'string') {
      throw new Error('Recipient and destination are required.');
    }

    const { data: mine } = await adminClient
      .from('couple_members')
      .select('couple_id, couples!inner(status)')
      .eq('user_id', user.id)
      .is('left_at', null)
      .eq('couples.status', 'active')
      .maybeSingle();
    if (!mine?.couple_id) throw new Error('No active Lalab space.');
    const { data: partner } = await adminClient
      .from('couple_members')
      .select('user_id')
      .eq('couple_id', mine.couple_id)
      .eq('user_id', recipientId)
      .is('left_at', null)
      .maybeSingle();
    if (!partner) throw new Error('Recipient is not an active partner.');

    const { data: tokens, error } = await adminClient
      .from('device_push_tokens')
      .select('expo_push_token')
      .eq('user_id', recipientId)
      .eq('enabled', true);
    if (error) throw error;

    const messages = (tokens ?? []).map(({ expo_push_token }) => ({
      to: expo_push_token,
      sound: 'default',
      title: 'Lalab',
      body: 'You have something new in Lalab',
      data: { destination, recordId },
    }));
    if (messages.length) {
      const push = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(messages),
      });
      if (!push.ok) throw new Error('Push provider rejected the request.');
    }
    return Response.json({ delivered: messages.length }, { headers: corsHeaders });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Could not dispatch notification.' },
      { status: 400, headers: corsHeaders },
    );
  }
});
