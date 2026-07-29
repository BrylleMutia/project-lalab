import { createClient } from 'jsr:@supabase/supabase-js@2';

export function clients(req: Request) {
  const url = Deno.env.get('SUPABASE_URL');
  const publishableKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !publishableKey || !serviceKey) throw new Error('Supabase function secrets are missing.');

  const authorization = req.headers.get('Authorization') ?? '';
  const userClient = createClient(url, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const adminClient = createClient(url, serviceKey, { auth: { persistSession: false } });
  return { userClient, adminClient };
}

export async function requireUser(req: Request) {
  const result = clients(req);
  const {
    data: { user },
    error,
  } = await result.userClient.auth.getUser();
  if (error || !user) throw new Error('Authentication required.');
  return { ...result, user };
}
