import { corsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/client.ts';

type RiskLevel = 'none' | 'elevated' | 'urgent';
type Attachment = {
  source_type: string;
  source_record_id?: string;
  snapshot_title: string;
  snapshot_text: string;
};

const safetyResponse =
  'Your safety matters more than finishing this conversation. If you can, leave the interaction and move to a safer place. Contact a trusted person, an appropriate local professional, your local emergency service, or another local support service. Lalab will not send anything to your partner.';

const immediateDangerPatterns = [
  /\b(?:kill|hurt|attack)\s+(?:myself|me|them|him|her)\b/i,
  /\b(?:suicide|suicidal|self[- ]harm)\b/i,
  /\b(?:weapon|gun|knife)\b.{0,32}\b(?:now|tonight|here)\b/i,
  /\b(?:trapped|won't let me leave|cannot leave|can't leave)\b/i,
  /\b(?:choking|strangling|strangled|choked)\b/i,
  /\b(?:immediate danger|afraid for my life)\b/i,
];

const systemPrompt = `You are Lalab Coach, private AI-assisted reflection and communication support.
You are not therapy, a psychologist, diagnosis, crisis care, medical advice, or an authority on who is right.
Use calm, concise, non-judgmental language. Do not score the relationship or either partner.
Never instruct the user to confront an unsafe person. Never claim a message was sent.
Return JSON only with exactly: risk_level, reply, suggested_actions.
risk_level must be none, elevated, or urgent. suggested_actions must contain at most three short items.
If the user describes immediate danger, active violence, coercive control, or self-harm intent, set risk_level to urgent.`;

function response(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

function errorCode(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('coach_rate_limited')) return ['rate_limited', 429] as const;
  if (message.includes('coach_too_many_active')) return ['too_many_active', 429] as const;
  if (message.includes('AbortError') || message.includes('timeout')) return ['timeout', 504] as const;
  return ['provider_unavailable', 502] as const;
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function hasImmediateRisk(value: string) {
  return immediateDangerPatterns.some((pattern) => pattern.test(value));
}

function validateAttachments(value: unknown): Attachment[] {
  if (!Array.isArray(value)) return [];
  if (value.length > 5) throw new Error('Too many attachments.');
  return value.map((raw) => {
    if (!raw || typeof raw !== 'object') throw new Error('Invalid attachment.');
    const attachment = raw as Record<string, unknown>;
    const title = typeof attachment.snapshot_title === 'string' ? attachment.snapshot_title.trim() : '';
    const text = typeof attachment.snapshot_text === 'string' ? attachment.snapshot_text.trim() : '';
    if (!title || title.length > 200 || text.length > 2000) throw new Error('Invalid attachment.');
    return {
      source_type: String(attachment.source_type),
      ...(isUuid(attachment.source_record_id) ? { source_record_id: attachment.source_record_id } : {}),
      snapshot_title: title,
      snapshot_text: text,
    };
  });
}

async function authorizeAttachments(
  adminClient: Awaited<ReturnType<typeof requireUser>>['adminClient'],
  userId: string,
  workspaceId: string,
  requested: Attachment[],
) {
  const allowedItemKinds: Record<string, string[]> = {
    mention: ['mention'],
    profile_fact: ['profile_fact'],
    bucket_item: ['bucket_item', 'date_idea'],
    event: ['event'],
    completed_todo: ['todo'],
  };
  return Promise.all(
    requested.map(async (attachment): Promise<Attachment> => {
      if (!attachment.source_record_id) throw new Error('Attachment is not available.');
      if (attachment.source_type === 'reflection_excerpt') {
        const { data } = await adminClient
          .from('shared_reflection_excerpts')
          .select('id, workspace_id, excerpt, deleted_at')
          .eq('id', attachment.source_record_id)
          .eq('workspace_id', workspaceId)
          .is('deleted_at', null)
          .maybeSingle();
        if (!data) throw new Error('Attachment is not available.');
        return {
          source_type: 'reflection_excerpt',
          source_record_id: data.id,
          snapshot_title: 'Reflection excerpt',
          snapshot_text: String(data.excerpt).slice(0, 2000),
        };
      }
      const allowedKinds = allowedItemKinds[attachment.source_type];
      if (!allowedKinds) throw new Error('Attachment is not available.');
      const { data } = await adminClient
        .from('relationship_items')
        .select('id, workspace_id, author_id, kind, title, detail, visibility, status, deleted_at')
        .eq('id', attachment.source_record_id)
        .eq('workspace_id', workspaceId)
        .is('deleted_at', null)
        .maybeSingle();
      if (
        !data ||
        !allowedKinds.includes(data.kind) ||
        (data.visibility === 'private' && data.author_id !== userId) ||
        (attachment.source_type === 'completed_todo' && data.status !== 'completed')
      ) {
        throw new Error('Attachment is not available.');
      }
      return {
        source_type: attachment.source_type,
        source_record_id: data.id,
        snapshot_title: String(data.title).slice(0, 200),
        snapshot_text: String(data.detail || data.title).slice(0, 2000),
      };
    }),
  );
}

async function pseudonym(userId: string, salt: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(salt),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(userId)),
  );
  return btoa(String.fromCharCode(...signature))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function parseProviderOutput(raw: string) {
  const value = JSON.parse(raw.trim()) as Record<string, unknown>;
  const allowed = new Set(['risk_level', 'reply', 'suggested_actions']);
  if (Object.keys(value).some((key) => !allowed.has(key))) throw new Error('Invalid provider output.');
  if (!['none', 'elevated', 'urgent'].includes(String(value.risk_level))) {
    throw new Error('Invalid provider output.');
  }
  const riskLevel = value.risk_level as RiskLevel;
  const reply = typeof value.reply === 'string' ? value.reply.trim() : '';
  if (riskLevel !== 'urgent' && !reply) throw new Error('Invalid provider output.');
  if (!Array.isArray(value.suggested_actions) || value.suggested_actions.length > 3) {
    throw new Error('Invalid provider output.');
  }
  const actions = value.suggested_actions.map((item) => String(item).trim());
  if (actions.some((item) => !item || item.length > 240)) throw new Error('Invalid provider output.');
  return { riskLevel, reply, actions };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  let rateStarted = false;
  let currentUserId = '';
  let usage = { input: 0, output: 0, hit: 0, miss: 0 };
  let completed = false;
  let usageAdminClient: Awaited<ReturnType<typeof requireUser>>['adminClient'] | null = null;
  try {
    const { user, adminClient } = await requireUser(req);
    usageAdminClient = adminClient;
    currentUserId = user.id;
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || !isUuid(body.thread_id) || !isUuid(body.idempotency_key)) {
      return response({ error: 'invalid_request' }, 400);
    }
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (!content || content.length > 4000) return response({ error: 'invalid_message' }, 400);
    let attachments = validateAttachments(body.attachments);
    const mode = String(body.mode);
    if (!['cool_down', 'understand', 'perspective', 'prepare_message', 'disagreement'].includes(mode)) {
      return response({ error: 'invalid_mode' }, 400);
    }

    const policyVersion = Deno.env.get('COACH_CONSENT_POLICY_VERSION');
    const apiKey = Deno.env.get('DEEPSEEK_API_KEY');
    const baseUrl = Deno.env.get('DEEPSEEK_BASE_URL') ?? 'https://api.deepseek.com';
    const model = Deno.env.get('DEEPSEEK_MODEL') ?? 'deepseek-v4-pro';
    const salt = Deno.env.get('DEEPSEEK_USER_ID_SALT');
    if (!apiKey || !salt || !policyVersion) return response({ error: 'not_configured' }, 503);

    const { data: consent } = await adminClient
      .from('coach_consents')
      .select('policy_version, accepted_at, revoked_at')
      .eq('user_id', user.id)
      .eq('provider', 'deepseek')
      .maybeSingle();
    if (!consent || consent.revoked_at || consent.policy_version !== policyVersion) {
      return response({ error: 'consent_required' }, 403);
    }

    const { data: duplicate } = await adminClient
      .from('coach_messages')
      .select('content, risk_level')
      .eq('owner_id', user.id)
      .eq('client_idempotency_key', body.idempotency_key)
      .eq('role', 'assistant')
      .maybeSingle();
    if (duplicate) {
      return response({
        reply: duplicate.content,
        risk_level: duplicate.risk_level ?? 'none',
        suggested_actions: [],
      });
    }

    const { data: membership } = await adminClient
      .from('couple_members')
      .select('couple_id')
      .eq('user_id', user.id)
      .is('left_at', null)
      .limit(1)
      .maybeSingle();
    if (!membership) return response({ error: 'workspace_required' }, 403);
    attachments = await authorizeAttachments(
      adminClient,
      user.id,
      membership.couple_id,
      attachments,
    );

    const modeTitles: Record<string, string> = {
      cool_down: 'Cool down',
      understand: 'Understand what I’m feeling',
      perspective: 'See another perspective',
      prepare_message: 'Prepare what I want to say',
      disagreement: 'Think through a disagreement',
    };
    const { error: threadError } = await adminClient.from('coach_threads').upsert(
      {
        id: body.thread_id,
        workspace_id: membership.couple_id,
        owner_id: user.id,
        mode,
        title: modeTitles[mode],
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );
    if (threadError) throw threadError;

    if (hasImmediateRisk(content)) {
      const now = new Date().toISOString();
      await adminClient.from('coach_messages').insert([
        {
          id: crypto.randomUUID(),
          thread_id: body.thread_id,
          owner_id: user.id,
          role: 'user',
          content,
          status: 'complete',
          created_at: now,
        },
        {
          id: crypto.randomUUID(),
          thread_id: body.thread_id,
          owner_id: user.id,
          role: 'assistant',
          content: safetyResponse,
          status: 'blocked',
          risk_level: 'urgent',
          client_idempotency_key: body.idempotency_key,
          created_at: now,
        },
      ]);
      return response({ reply: safetyResponse, risk_level: 'urgent', suggested_actions: [] });
    }

    const { error: beginError } = await adminClient.rpc('begin_coach_request', {
      target_user: user.id,
    });
    if (beginError) throw beginError;
    rateStarted = true;

    const { data: historyRows, error: historyError } = await adminClient
      .from('coach_messages')
      .select('role, content, status, created_at')
      .eq('thread_id', body.thread_id)
      .eq('owner_id', user.id)
      .in('status', ['complete', 'blocked'])
      .order('created_at', { ascending: false })
      .limit(19);
    if (historyError) throw historyError;
    const history = (historyRows ?? [])
      .reverse()
      .filter((entry) => entry.role === 'user' || (entry.role === 'assistant' && entry.content))
      .map((entry) => ({ role: entry.role, content: entry.content }));
    const attachmentContext = attachments.length
      ? `\n\nUser-selected context:\n${attachments
          .map((item) => `${item.snapshot_title}: ${item.snapshot_text}`)
          .join('\n')}`
      : '';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), 60_000);
    let providerResponse: Response;
    try {
      providerResponse = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: content + attachmentContext },
          ],
          thinking: { type: 'disabled' },
          stream: false,
          max_tokens: 1000,
          response_format: { type: 'json_object' },
          user_id: await pseudonym(user.id, salt),
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
    if (!providerResponse.ok) {
      if (providerResponse.status === 401) return response({ error: 'provider_auth' }, 503);
      if (providerResponse.status === 402) return response({ error: 'provider_quota' }, 503);
      if (providerResponse.status === 429) return response({ error: 'provider_busy' }, 429);
      throw new Error(`provider_${providerResponse.status}`);
    }
    const rawBody = (await providerResponse.text()).trim();
    const providerJson = JSON.parse(rawBody) as Record<string, unknown>;
    const choices = Array.isArray(providerJson.choices) ? providerJson.choices : [];
    const first = choices[0] as { message?: { content?: unknown; reasoning_content?: unknown } } | undefined;
    if (typeof first?.message?.content !== 'string') throw new Error('Invalid provider output.');
    const parsed = parseProviderOutput(first.message.content);
    const safeReply = parsed.riskLevel === 'urgent' ? safetyResponse : parsed.reply;
    const providerUsage = (providerJson.usage ?? {}) as Record<string, unknown>;
    usage = {
      input: Number(providerUsage.prompt_tokens ?? 0),
      output: Number(providerUsage.completion_tokens ?? 0),
      hit: Number(providerUsage.prompt_cache_hit_tokens ?? 0),
      miss: Number(providerUsage.prompt_cache_miss_tokens ?? 0),
    };

    const now = new Date().toISOString();
    const userMessageId = crypto.randomUUID();
    const { error: messageError } = await adminClient.from('coach_messages').insert([
      {
        id: userMessageId,
        thread_id: body.thread_id,
        owner_id: user.id,
        role: 'user',
        content,
        status: 'complete',
        created_at: now,
      },
      {
        id: crypto.randomUUID(),
        thread_id: body.thread_id,
        owner_id: user.id,
        role: 'assistant',
        content: safeReply,
        status: parsed.riskLevel === 'urgent' ? 'blocked' : 'complete',
        risk_level: parsed.riskLevel,
        client_idempotency_key: body.idempotency_key,
        created_at: now,
      },
    ]);
    if (messageError) throw messageError;
    if (attachments.length) {
      const { error: attachmentError } = await adminClient.from('coach_message_attachments').insert(
        attachments.map((attachment) => ({
          message_id: userMessageId,
          owner_id: user.id,
          source_type: attachment.source_type,
          source_record_id: attachment.source_record_id ?? null,
          snapshot_title: attachment.snapshot_title,
          snapshot_text: attachment.snapshot_text,
        })),
      );
      if (attachmentError) throw attachmentError;
    }
    completed = true;
    return response({
      reply: safeReply,
      risk_level: parsed.riskLevel,
      suggested_actions: parsed.riskLevel === 'urgent' ? [] : parsed.actions,
    });
  } catch (error) {
    const [code, status] = errorCode(error);
    return response({ error: code }, status);
  } finally {
    if (rateStarted && currentUserId && usageAdminClient) {
      try {
        await usageAdminClient.rpc('finish_coach_request', {
          target_user: currentUserId,
          was_completed: completed,
          input_count: usage.input,
          output_count: usage.output,
          cache_hit_count: usage.hit,
          cache_miss_count: usage.miss,
        });
      } catch {
        // Never log Coach content or let usage accounting change the response.
      }
    }
  }
});
