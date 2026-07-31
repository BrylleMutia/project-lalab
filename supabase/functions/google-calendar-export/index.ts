import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';
import { decryptToken, googleSecrets } from '../_shared/google-calendar.ts';

async function accessToken(refreshToken: string, clientId: string, clientSecret: string) {
  const parameters = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    grant_type: 'refresh_token',
  });
  if (clientSecret) parameters.set('client_secret', clientSecret);
  const result = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: parameters,
  });
  if (!result.ok) throw new Error(result.status === 400 || result.status === 401 ? 'google_reauth' : 'google_unavailable');
  const value = (await result.json()) as Record<string, unknown>;
  if (typeof value.access_token !== 'string') throw new Error('google_unavailable');
  return value.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { user, adminClient } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const itemId = typeof body.item_id === 'string' ? body.item_id : '';
    const secrets = googleSecrets();
    if (!itemId) {
      return Response.json({ error: 'invalid_request' }, { status: 400, headers: corsHeaders });
    }

    const { data: item } = await adminClient
      .from('relationship_items')
      .select('id, workspace_id, author_id, title, detail, visibility, starts_at, due_at, version, deleted_at')
      .eq('id', itemId)
      .maybeSingle();
    if (!item || item.deleted_at || (!item.starts_at && !item.due_at)) {
      return Response.json({ error: 'item_unavailable' }, { status: 404, headers: corsHeaders });
    }
    const { data: membership } = await adminClient
      .from('couple_members')
      .select('couple_id, couples!inner(status)')
      .eq('couple_id', item.workspace_id)
      .eq('user_id', user.id)
      .is('left_at', null)
      .maybeSingle();
    const workspace = membership?.couples as unknown as { status?: string } | null;
    const authorized =
      workspace?.status === 'active' &&
      (item.visibility === 'shared' || item.author_id === user.id);
    if (!authorized) return Response.json({ error: 'item_unavailable' }, { status: 404, headers: corsHeaders });

    const { data: credentialRows, error: credentialError } = await adminClient.rpc(
      'read_google_calendar_credential',
      { target_user: user.id },
    );
    if (credentialError) throw credentialError;
    const credential = Array.isArray(credentialRows) ? credentialRows[0] : credentialRows;
    if (
      !credential?.encrypted_refresh_token ||
      !credential.oauth_client_id ||
      !secrets.clientIds.includes(credential.oauth_client_id)
    ) {
      throw new Error('google_reauth');
    }
    const refreshToken = await decryptToken(
      credential.encrypted_refresh_token,
      secrets.encryptionSecret,
    );
    let token: string;
    try {
      token = await accessToken(
        refreshToken,
        credential.oauth_client_id,
        secrets.clientSecret,
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'google_reauth') {
        await adminClient
          .from('calendar_connections')
          .update({ status: 'needs_reauth', updated_at: new Date().toISOString() })
          .eq('user_id', user.id)
          .eq('provider', 'google');
      }
      throw error;
    }

    const start = new Date(item.starts_at ?? item.due_at);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const event = {
      summary: item.title,
      description: item.detail ?? '',
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
      extendedProperties: { private: { lalabItemId: item.id } },
    };
    const { data: mapping } = await adminClient
      .from('calendar_exports')
      .select('id, external_event_id')
      .eq('user_id', user.id)
      .eq('item_id', item.id)
      .maybeSingle();
    const base = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
    let googleResponse: Response;
    if (mapping?.external_event_id) {
      googleResponse = await fetch(`${base}/${encodeURIComponent(mapping.external_event_id)}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
      if (googleResponse.status === 404) {
        googleResponse = await fetch(base, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
        });
      }
    } else {
      googleResponse = await fetch(base, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
    }
    if (!googleResponse.ok) {
      if (googleResponse.status === 401 || googleResponse.status === 403) throw new Error('google_reauth');
      throw new Error('google_export_failed');
    }
    const googleEvent = (await googleResponse.json()) as Record<string, unknown>;
    if (typeof googleEvent.id !== 'string') throw new Error('google_export_failed');
    const { error: exportError } = await adminClient.from('calendar_exports').upsert(
      {
        id: mapping?.id ?? crypto.randomUUID(),
        user_id: user.id,
        item_id: item.id,
        external_event_id: googleEvent.id,
        status: 'exported',
        exported_version: item.version,
        exported_at: new Date().toISOString(),
        error_code: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,item_id' },
    );
    if (exportError) throw exportError;
    return Response.json({ status: 'exported' }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    const code = message.includes('google_not_configured')
      ? 'not_configured'
      : message.includes('google_reauth')
        ? 'needs_reauth'
        : 'export_failed';
    return Response.json(
      { error: code },
      { status: code === 'not_configured' ? 503 : code === 'needs_reauth' ? 401 : 500, headers: corsHeaders },
    );
  }
});
