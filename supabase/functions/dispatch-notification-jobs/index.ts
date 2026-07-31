import { clients } from '../_shared/client.ts';
import { corsHeaders } from '../_shared/cors.ts';

type NotificationJob = {
  id: string;
  recipient_id: string;
  destination: string;
  opaque_record_id: string | null;
  attempts: number;
};

function response(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

function constantTimeEqual(left: string, right: string) {
  const leftBytes = new TextEncoder().encode(left);
  const rightBytes = new TextEncoder().encode(right);
  if (leftBytes.length !== rightBytes.length) return false;
  let difference = 0;
  for (let index = 0; index < leftBytes.length; index += 1) {
    difference |= leftBytes[index] ^ rightBytes[index];
  }
  return difference === 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return response({ error: 'method_not_allowed' }, 405);

  const expectedSecret = Deno.env.get('NOTIFICATION_WORKER_SECRET') ?? '';
  const providedSecret = req.headers.get('x-lalab-worker-secret') ?? '';
  if (!expectedSecret || !constantTimeEqual(expectedSecret, providedSecret)) {
    return response({ error: 'unauthorized' }, 401);
  }

  try {
    const { adminClient } = clients(req);
    const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: candidates, error: candidateError } = await adminClient
      .from('notification_jobs')
      .select('id, recipient_id, destination, opaque_record_id, attempts')
      .is('delivered_at', null)
      .lte('available_at', new Date().toISOString())
      .or(`processing_at.is.null,processing_at.lt.${staleBefore}`)
      .order('created_at', { ascending: true })
      .limit(100);
    if (candidateError) throw candidateError;

    let delivered = 0;
    let deferred = 0;
    for (const candidate of (candidates ?? []) as NotificationJob[]) {
      const claimedAt = new Date().toISOString();
      const { data: claimed, error: claimError } = await adminClient
        .from('notification_jobs')
        .update({ processing_at: claimedAt, attempts: candidate.attempts + 1 })
        .eq('id', candidate.id)
        .eq('attempts', candidate.attempts)
        .is('delivered_at', null)
        .select('id')
        .maybeSingle();
      if (claimError) throw claimError;
      if (!claimed) continue;

      try {
        const { data: tokens, error: tokenError } = await adminClient
          .from('device_push_tokens')
          .select('expo_push_token')
          .eq('user_id', candidate.recipient_id)
          .eq('enabled', true);
        if (tokenError) throw tokenError;

        const messages = (tokens ?? []).map(({ expo_push_token }) => ({
          to: expo_push_token,
          sound: 'default',
          title: 'Lalab',
          body: 'You have something new in Lalab.',
          data: {
            destination: candidate.destination,
            recordId: candidate.opaque_record_id,
          },
        }));
        if (messages.length) {
          const push = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify(messages),
          });
          if (!push.ok) throw new Error('push_provider_unavailable');
        }

        const { error: deliveredError } = await adminClient
          .from('notification_jobs')
          .update({ delivered_at: new Date().toISOString(), processing_at: null })
          .eq('id', candidate.id)
          .eq('processing_at', claimedAt);
        if (deliveredError) throw deliveredError;
        delivered += 1;
      } catch {
        deferred += 1;
        await adminClient
          .from('notification_jobs')
          .update({ processing_at: null })
          .eq('id', candidate.id)
          .eq('processing_at', claimedAt);
      }
    }
    return response({ delivered, deferred });
  } catch {
    // Never return token values, destinations, opaque IDs, or provider response bodies.
    return response({ error: 'worker_failed' }, 500);
  }
});
