import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';
import { encryptToken, googleSecrets } from '../_shared/google-calendar.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { user, adminClient } = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const code = typeof body.code === 'string' ? body.code : '';
    const codeVerifier = typeof body.code_verifier === 'string' ? body.code_verifier : '';
    const redirectUri = typeof body.redirect_uri === 'string' ? body.redirect_uri : '';
    const clientId = typeof body.client_id === 'string' ? body.client_id : '';
    const secrets = googleSecrets();
    if (!code || !codeVerifier || !redirectUri || !secrets.clientIds.includes(clientId)) {
      return Response.json({ error: 'invalid_request' }, { status: 400, headers: corsHeaders });
    }
    const parameters = new URLSearchParams({
      code,
      client_id: clientId,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });
    if (secrets.clientSecret) parameters.set('client_secret', secrets.clientSecret);
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: parameters,
    });
    if (!tokenResponse.ok) {
      return Response.json({ error: 'google_authorization_failed' }, { status: 400, headers: corsHeaders });
    }
    const token = (await tokenResponse.json()) as Record<string, unknown>;
    if (typeof token.refresh_token !== 'string') {
      return Response.json({ error: 'google_refresh_token_missing' }, { status: 400, headers: corsHeaders });
    }
    const scope = typeof token.scope === 'string' ? token.scope : '';
    if (!scope.includes('https://www.googleapis.com/auth/calendar.events.owned')) {
      return Response.json({ error: 'calendar_scope_missing' }, { status: 400, headers: corsHeaders });
    }
    const expiresAt = new Date(Date.now() + Number(token.expires_in ?? 3600) * 1000).toISOString();
    const { error: credentialError } = await adminClient.rpc('store_google_calendar_credential', {
      target_user: user.id,
      encrypted_token: await encryptToken(token.refresh_token, secrets.encryptionSecret),
      connected_client_id: clientId,
      granted_scope: scope,
      token_expires_at: expiresAt,
    });
    if (credentialError) throw credentialError;
    const { error: connectionError } = await adminClient.from('calendar_connections').upsert({
      user_id: user.id,
      provider: 'google',
      status: 'connected',
      account_label: 'Google Calendar',
      connected_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (connectionError) throw connectionError;
    return Response.json({ status: 'connected', accountLabel: 'Google Calendar' }, { headers: corsHeaders });
  } catch (error) {
    const code = error instanceof Error && error.message.includes('google_not_configured')
      ? 'not_configured'
      : 'exchange_failed';
    return Response.json({ error: code }, { status: code === 'not_configured' ? 503 : 500, headers: corsHeaders });
  }
});
