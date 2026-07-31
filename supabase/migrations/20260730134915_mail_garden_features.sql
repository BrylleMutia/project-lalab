-- Lalab Mail Garden: letters, shared wishes/todos, calendar exports, and private Coach.
-- Exposed tables use explicit grants and independent RLS policies.

create extension if not exists pg_cron;

alter type public.relationship_item_kind add value if not exists 'bucket_item';
alter type public.relationship_item_kind add value if not exists 'todo';

alter table public.relationship_items
  add column if not exists bucket_category text
    check (bucket_category is null or bucket_category in ('travel', 'food', 'event', 'place', 'activity', 'other')),
  add column if not exists assignee_mode text
    check (assignee_mode is null or assignee_mode in ('unassigned', 'person', 'both')),
  add column if not exists source_item_id uuid references public.relationship_items(id) on delete set null,
  add column if not exists cover_path text,
  add column if not exists completed_at timestamptz;

alter table public.daily_reflections
  add column if not exists feeling text
    check (feeling is null or feeling in ('amazing', 'good', 'okay', 'tough', 'hard'));

alter table public.notification_jobs drop constraint if exists notification_jobs_category_check;
alter table public.notification_jobs
  add constraint notification_jobs_category_check
  check (category in ('letter', 'plan', 'todo', 'promise', 'reflection', 'check_in', 'partner_activity'));
alter table public.notification_jobs
  add column if not exists processing_at timestamptz,
  add column if not exists attempts integer not null default 0 check (attempts >= 0);
create index if not exists notification_jobs_pending
  on public.notification_jobs(available_at, created_at)
  where delivered_at is null;

create type public.letter_status as enum
  ('draft', 'scheduled', 'sent', 'delivered', 'read', 'cancelled');
create type public.letter_attachment_kind as enum ('photo', 'memory_snapshot');
create type public.letter_memory_source as enum
  ('mention', 'profile_fact', 'bucket_item', 'event', 'completed_todo', 'reflection_excerpt');
create type public.calendar_connection_status as enum
  ('disconnected', 'connected', 'needs_reauth', 'error');
create type public.calendar_export_status as enum
  ('not_exported', 'exporting', 'exported', 'stale', 'failed');
create type public.coach_message_status as enum ('pending', 'complete', 'blocked', 'failed');
create type public.coach_message_role as enum ('user', 'assistant');
create type public.coach_mode as enum
  ('cool_down', 'understand', 'perspective', 'prepare_message', 'disagreement');

create table public.letters (
  id uuid primary key,
  workspace_id uuid not null references public.couples(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  recipient_id uuid not null references auth.users(id),
  subject text check (subject is null or char_length(subject) <= 120),
  body text not null default '' check (char_length(body) <= 12000),
  status public.letter_status not null default 'draft',
  scheduled_for timestamptz,
  scheduled_timezone text,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  cancelled_at timestamptz,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (author_id <> recipient_id),
  check (
    (status = 'scheduled' and scheduled_for is not null)
    or status <> 'scheduled'
  ),
  check (
    status in ('draft', 'scheduled', 'cancelled')
    or sent_at is not null
  )
);

create index letters_workspace_updated on public.letters(workspace_id, updated_at desc);
create index letters_due_release on public.letters(scheduled_for)
  where status = 'scheduled' and deleted_at is null;

create table public.letter_attachments (
  id uuid primary key,
  letter_id uuid not null references public.letters(id) on delete cascade,
  kind public.letter_attachment_kind not null,
  storage_path text,
  memory_source public.letter_memory_source,
  source_record_id uuid,
  snapshot_title text check (snapshot_title is null or char_length(snapshot_title) <= 200),
  snapshot_text text check (snapshot_text is null or char_length(snapshot_text) <= 2000),
  created_at timestamptz not null default now(),
  check (
    (kind = 'photo' and storage_path is not null and memory_source is null)
    or
    (kind = 'memory_snapshot' and storage_path is null and memory_source is not null
      and snapshot_title is not null)
  )
);

create unique index one_letter_photo on public.letter_attachments(letter_id)
  where kind = 'photo';
create index letter_attachments_letter on public.letter_attachments(letter_id);

create table public.letter_member_state (
  letter_id uuid not null references public.letters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (letter_id, user_id)
);

create unique index letter_notification_once
  on public.notification_jobs(opaque_record_id, category)
  where category = 'letter' and opaque_record_id is not null;

create table public.calendar_connections (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider = 'google'),
  status public.calendar_connection_status not null default 'disconnected',
  account_label text check (account_label is null or char_length(account_label) <= 160),
  connected_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

create table private.google_calendar_credentials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  encrypted_refresh_token text not null,
  oauth_client_id text not null,
  scope text not null,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);
revoke all on private.google_calendar_credentials from public, anon, authenticated;

create or replace function public.store_google_calendar_credential(
  target_user uuid,
  encrypted_token text,
  connected_client_id text,
  granted_scope text,
  token_expires_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.google_calendar_credentials(
    user_id, encrypted_refresh_token, oauth_client_id, scope, expires_at
  ) values (
    target_user, encrypted_token, connected_client_id, granted_scope, token_expires_at
  )
  on conflict (user_id) do update set
    encrypted_refresh_token = excluded.encrypted_refresh_token,
    oauth_client_id = excluded.oauth_client_id,
    scope = excluded.scope,
    expires_at = excluded.expires_at,
    updated_at = now();
end;
$$;

create or replace function public.read_google_calendar_credential(target_user uuid)
returns table(encrypted_refresh_token text, oauth_client_id text, scope text, expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.encrypted_refresh_token, c.oauth_client_id, c.scope, c.expires_at
  from private.google_calendar_credentials c
  where c.user_id = target_user;
$$;

create or replace function public.delete_google_calendar_credential(target_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.google_calendar_credentials where user_id = target_user;
$$;
revoke all on function public.store_google_calendar_credential(uuid, text, text, text, timestamptz)
  from public, anon, authenticated;
revoke all on function public.read_google_calendar_credential(uuid)
  from public, anon, authenticated;
revoke all on function public.delete_google_calendar_credential(uuid)
  from public, anon, authenticated;
grant execute on function public.store_google_calendar_credential(uuid, text, text, text, timestamptz)
  to service_role;
grant execute on function public.read_google_calendar_credential(uuid) to service_role;
grant execute on function public.delete_google_calendar_credential(uuid) to service_role;

create table public.calendar_exports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.relationship_items(id) on delete cascade,
  external_event_id text,
  status public.calendar_export_status not null default 'not_exported',
  exported_version integer,
  exported_at timestamptz,
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_id)
);

create table public.coach_consents (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider = 'deepseek'),
  policy_version text not null check (char_length(policy_version) between 1 and 80),
  accepted_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

create table public.coach_threads (
  id uuid primary key,
  workspace_id uuid not null references public.couples(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  mode public.coach_mode not null,
  title text not null check (char_length(title) between 1 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index coach_threads_owner_updated on public.coach_threads(owner_id, updated_at desc);

create table public.coach_messages (
  id uuid primary key,
  thread_id uuid not null references public.coach_threads(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  role public.coach_message_role not null,
  content text not null default '' check (char_length(content) <= 12000),
  status public.coach_message_status not null,
  risk_level text check (risk_level is null or risk_level in ('none', 'elevated', 'urgent')),
  error_code text,
  client_idempotency_key uuid,
  created_at timestamptz not null default now(),
  unique (owner_id, client_idempotency_key)
);
create index coach_messages_thread_created on public.coach_messages(thread_id, created_at);

create table public.coach_message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.coach_messages(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  source_type public.letter_memory_source not null,
  source_record_id uuid,
  snapshot_title text not null check (char_length(snapshot_title) between 1 and 200),
  snapshot_text text not null check (char_length(snapshot_text) <= 2000),
  created_at timestamptz not null default now()
);

create table private.coach_usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  completed_generations integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cache_hit_tokens bigint not null default 0,
  cache_miss_tokens bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

create table private.coach_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rolling_window_started_at timestamptz not null default now(),
  completed_in_window integer not null default 0,
  active_requests integer not null default 0,
  updated_at timestamptz not null default now()
);
revoke all on private.coach_usage_daily, private.coach_rate_limits from public, anon, authenticated;

create or replace function public.begin_coach_request(target_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_row private.coach_rate_limits%rowtype;
begin
  insert into private.coach_rate_limits(user_id)
  values (target_user)
  on conflict (user_id) do nothing;

  select * into current_row
  from private.coach_rate_limits
  where user_id = target_user
  for update;

  if current_row.rolling_window_started_at <= now() - interval '1 hour' then
    update private.coach_rate_limits
    set rolling_window_started_at = now(), completed_in_window = 0,
        active_requests = 0, updated_at = now()
    where user_id = target_user;
    current_row.completed_in_window := 0;
    current_row.active_requests := 0;
  end if;
  if current_row.completed_in_window >= 30 then
    raise exception 'coach_rate_limited';
  end if;
  if current_row.active_requests >= 2 then
    raise exception 'coach_too_many_active';
  end if;
  update private.coach_rate_limits
  set active_requests = active_requests + 1, updated_at = now()
  where user_id = target_user;
end;
$$;

create or replace function public.finish_coach_request(
  target_user uuid,
  was_completed boolean,
  input_count bigint default 0,
  output_count bigint default 0,
  cache_hit_count bigint default 0,
  cache_miss_count bigint default 0
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update private.coach_rate_limits
  set active_requests = greatest(0, active_requests - 1),
      completed_in_window = completed_in_window + case when was_completed then 1 else 0 end,
      updated_at = now()
  where user_id = target_user;

  if was_completed then
    insert into private.coach_usage_daily(
      user_id, usage_date, completed_generations, input_tokens, output_tokens,
      cache_hit_tokens, cache_miss_tokens
    ) values (
      target_user, current_date, 1, greatest(input_count, 0), greatest(output_count, 0),
      greatest(cache_hit_count, 0), greatest(cache_miss_count, 0)
    )
    on conflict (user_id, usage_date) do update set
      completed_generations = private.coach_usage_daily.completed_generations + 1,
      input_tokens = private.coach_usage_daily.input_tokens + excluded.input_tokens,
      output_tokens = private.coach_usage_daily.output_tokens + excluded.output_tokens,
      cache_hit_tokens = private.coach_usage_daily.cache_hit_tokens + excluded.cache_hit_tokens,
      cache_miss_tokens = private.coach_usage_daily.cache_miss_tokens + excluded.cache_miss_tokens,
      updated_at = now();
  end if;
end;
$$;
revoke all on function public.begin_coach_request(uuid) from public, anon, authenticated;
revoke all on function public.finish_coach_request(uuid, boolean, bigint, bigint, bigint, bigint)
  from public, anon, authenticated;
grant execute on function public.begin_coach_request(uuid) to service_role;
grant execute on function public.finish_coach_request(uuid, boolean, bigint, bigint, bigint, bigint)
  to service_role;

create or replace function private.letter_can_read(target_letter uuid, target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.letters l
    where l.id = target_letter and (
      l.author_id = target_user
      or (
        l.recipient_id = target_user
        and l.status in ('sent', 'delivered', 'read')
        and (private.is_active_member(l.workspace_id, target_user)
          or private.has_archive(l.workspace_id, target_user))
      )
    )
  );
$$;
revoke all on function private.letter_can_read(uuid, uuid) from public, anon, authenticated;
grant execute on function private.letter_can_read(uuid, uuid) to authenticated;

create or replace function public.schedule_letter(
  target_letter uuid,
  release_at timestamptz,
  author_timezone text
)
returns public.letters
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.letters%rowtype;
begin
  select * into result
  from public.letters
  where id = target_letter and author_id = auth.uid()
  for update;
  if result.id is null then
    raise exception 'Letter is not available for scheduling.';
  end if;
  if result.status = 'scheduled'
    and result.scheduled_for = release_at
    and coalesce(result.scheduled_timezone, '') = coalesce(author_timezone, '') then
    return result;
  end if;

  update public.letters
  set status = 'scheduled',
      scheduled_for = release_at,
      scheduled_timezone = nullif(author_timezone, ''),
      version = version + 1,
      updated_at = now()
  where id = target_letter
    and author_id = auth.uid()
    and status in ('draft', 'scheduled')
    and private.workspace_is_writable(workspace_id)
  returning * into result;
  if result.id is null then raise exception 'Letter is not available for scheduling.'; end if;
  return result;
end;
$$;

create or replace function public.cancel_scheduled_letter(target_letter uuid)
returns public.letters
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.letters%rowtype;
begin
  select * into result
  from public.letters
  where id = target_letter and author_id = auth.uid()
  for update;
  if result.status = 'cancelled' then return result; end if;

  update public.letters
  set status = 'cancelled', cancelled_at = now(), version = version + 1, updated_at = now()
  where id = target_letter and author_id = auth.uid() and status = 'scheduled'
    and private.workspace_is_writable(workspace_id)
  returning * into result;
  if result.id is null then raise exception 'Scheduled letter is not available.'; end if;
  return result;
end;
$$;

create or replace function public.send_letter(target_letter uuid)
returns public.letters
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.letters%rowtype;
begin
  select * into result
  from public.letters
  where id = target_letter and author_id = auth.uid()
  for update;
  if result.status in ('sent', 'delivered', 'read') then return result; end if;

  update public.letters
  set status = 'sent',
      sent_at = coalesce(sent_at, now()),
      scheduled_for = null,
      version = version + 1,
      updated_at = now()
  where id = target_letter
    and author_id = auth.uid()
    and status in ('draft', 'scheduled')
    and char_length(btrim(body)) > 0
    and private.workspace_is_writable(workspace_id)
  returning * into result;
  if result.id is null then raise exception 'Letter is not available for sending.'; end if;

  insert into public.letter_member_state(letter_id, user_id)
  values (result.id, result.author_id), (result.id, result.recipient_id)
  on conflict (letter_id, user_id) do nothing;

  insert into public.notification_jobs(
    workspace_id, recipient_id, category, destination, opaque_record_id
  ) values (
    result.workspace_id,
    result.recipient_id,
    'letter',
    'lalab://letters/' || result.id::text,
    result.id
  ) on conflict do nothing;
  return result;
end;
$$;

create or replace function public.release_due_letters(batch_size integer default 100)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  released integer := 0;
  due_letter public.letters%rowtype;
begin
  for due_letter in
    select * from public.letters
    where status = 'scheduled' and scheduled_for <= now() and deleted_at is null
    order by scheduled_for
    for update skip locked
    limit greatest(1, least(batch_size, 500))
  loop
    update public.letters
    set status = 'sent', sent_at = now(), version = version + 1, updated_at = now()
    where id = due_letter.id;
    insert into public.letter_member_state(letter_id, user_id)
    values (due_letter.id, due_letter.author_id), (due_letter.id, due_letter.recipient_id)
    on conflict (letter_id, user_id) do nothing;
    insert into public.notification_jobs(
      workspace_id, recipient_id, category, destination, opaque_record_id
    ) values (
      due_letter.workspace_id,
      due_letter.recipient_id,
      'letter',
      'lalab://letters/' || due_letter.id::text,
      due_letter.id
    ) on conflict do nothing;
    released := released + 1;
  end loop;
  return released;
end;
$$;

create or replace function public.acknowledge_letter_delivery(target_letter uuid)
returns public.letters
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.letters%rowtype;
begin
  update public.letters
  set status = case when status = 'sent' then 'delivered'::public.letter_status else status end,
      delivered_at = coalesce(delivered_at, now()),
      version = case when status = 'sent' then version + 1 else version end,
      updated_at = now()
  where id = target_letter and recipient_id = auth.uid()
    and status in ('sent', 'delivered', 'read')
  returning * into result;
  if result.id is null then raise exception 'Letter is not available.'; end if;
  return result;
end;
$$;

create or replace function public.mark_letter_read(target_letter uuid)
returns public.letters
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.letters%rowtype;
begin
  update public.letters
  set status = 'read',
      delivered_at = coalesce(delivered_at, now()),
      read_at = coalesce(read_at, now()),
      version = case when status = 'read' then version else version + 1 end,
      updated_at = now()
  where id = target_letter and recipient_id = auth.uid()
    and status in ('sent', 'delivered', 'read')
  returning * into result;
  if result.id is null then raise exception 'Letter is not available.'; end if;
  return result;
end;
$$;

create or replace function public.archive_letter_for_member(target_letter uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.letter_member_state
  set archived_at = now(), updated_at = now()
  where letter_id = target_letter and user_id = auth.uid()
    and private.letter_can_read(target_letter, auth.uid());
  if not found then raise exception 'Letter is not available.'; end if;
end;
$$;

revoke all on function public.schedule_letter(uuid, timestamptz, text) from public, anon;
revoke all on function public.cancel_scheduled_letter(uuid) from public, anon;
revoke all on function public.send_letter(uuid) from public, anon;
revoke all on function public.release_due_letters(integer) from public, anon, authenticated;
revoke all on function public.acknowledge_letter_delivery(uuid) from public, anon;
revoke all on function public.mark_letter_read(uuid) from public, anon;
revoke all on function public.archive_letter_for_member(uuid) from public, anon;
grant execute on function public.schedule_letter(uuid, timestamptz, text) to authenticated;
grant execute on function public.cancel_scheduled_letter(uuid) to authenticated;
grant execute on function public.send_letter(uuid) to authenticated;
grant execute on function public.release_due_letters(integer) to service_role;
grant execute on function public.acknowledge_letter_delivery(uuid) to authenticated;
grant execute on function public.mark_letter_read(uuid) to authenticated;
grant execute on function public.archive_letter_for_member(uuid) to authenticated;

-- Supabase Cron overwrites a job with the same permanent name, keeping this
-- migration idempotent across branch resets while preserving one-minute release granularity.
select cron.schedule(
  'lalab-release-due-letters',
  '* * * * *',
  $$select public.release_due_letters(100);$$
);

-- Unlinking cancels every technically unreleased letter before archive mode.
create or replace function public.cancel_scheduled_letters_before_archive()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'archived' and old.status <> 'archived' then
    update public.letters
    set status = 'cancelled', cancelled_at = now(), version = version + 1, updated_at = now()
    where workspace_id = new.id and status = 'scheduled';
  end if;
  return new;
end;
$$;
create trigger cancel_scheduled_letters_on_archive
before update of status on public.couples
for each row execute function public.cancel_scheduled_letters_before_archive();
revoke all on function public.cancel_scheduled_letters_before_archive() from public, anon, authenticated;

alter table public.letters enable row level security;
alter table public.letter_attachments enable row level security;
alter table public.letter_member_state enable row level security;
alter table public.calendar_connections enable row level security;
alter table public.calendar_exports enable row level security;
alter table public.coach_consents enable row level security;
alter table public.coach_threads enable row level security;
alter table public.coach_messages enable row level security;
alter table public.coach_message_attachments enable row level security;

create policy letters_select on public.letters for select to authenticated using (
  author_id = auth.uid()
  or (
    recipient_id = auth.uid()
    and status in ('sent', 'delivered', 'read')
    and (private.is_active_member(workspace_id, auth.uid())
      or private.has_archive(workspace_id, auth.uid()))
  )
);
create policy letters_insert on public.letters for insert to authenticated with check (
  author_id = auth.uid()
  and status = 'draft'
  and private.workspace_is_writable(workspace_id)
  and exists (
    select 1 from public.couple_members cm
    where cm.couple_id = workspace_id and cm.user_id = recipient_id and cm.left_at is null
  )
);
create policy letters_update on public.letters for update to authenticated using (
  author_id = auth.uid() and status in ('draft', 'scheduled')
  and private.workspace_is_writable(workspace_id)
) with check (
  author_id = auth.uid() and status in ('draft', 'scheduled')
  and private.workspace_is_writable(workspace_id)
);
create policy letters_delete on public.letters for delete to authenticated using (
  author_id = auth.uid() and status = 'draft' and private.workspace_is_writable(workspace_id)
);

create policy letter_attachments_select on public.letter_attachments for select to authenticated using (
  private.letter_can_read(letter_id, auth.uid())
);
create policy letter_attachments_insert on public.letter_attachments for insert to authenticated with check (
  exists (
    select 1 from public.letters l
    where l.id = letter_id and l.author_id = auth.uid() and l.status in ('draft', 'scheduled')
      and private.workspace_is_writable(l.workspace_id)
  )
);
create policy letter_attachments_update on public.letter_attachments for update to authenticated using (
  exists (
    select 1 from public.letters l
    where l.id = letter_id and l.author_id = auth.uid() and l.status in ('draft', 'scheduled')
      and private.workspace_is_writable(l.workspace_id)
  )
) with check (
  exists (
    select 1 from public.letters l
    where l.id = letter_id and l.author_id = auth.uid() and l.status in ('draft', 'scheduled')
      and private.workspace_is_writable(l.workspace_id)
  )
);
create policy letter_attachments_delete on public.letter_attachments for delete to authenticated using (
  exists (
    select 1 from public.letters l
    where l.id = letter_id and l.author_id = auth.uid() and l.status in ('draft', 'scheduled')
      and private.workspace_is_writable(l.workspace_id)
  )
);

create policy letter_member_state_select on public.letter_member_state for select to authenticated using (
  user_id = auth.uid()
);
create policy letter_member_state_insert on public.letter_member_state for insert to authenticated with check (
  user_id = auth.uid() and private.letter_can_read(letter_id, auth.uid())
);
create policy letter_member_state_update on public.letter_member_state for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy letter_member_state_delete on public.letter_member_state for delete to authenticated
  using (user_id = auth.uid());

create policy calendar_connections_select on public.calendar_connections for select to authenticated
  using (user_id = auth.uid());
create policy calendar_connections_insert on public.calendar_connections for insert to authenticated
  with check (user_id = auth.uid());
create policy calendar_connections_update on public.calendar_connections for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy calendar_connections_delete on public.calendar_connections for delete to authenticated
  using (user_id = auth.uid());

create policy calendar_exports_select on public.calendar_exports for select to authenticated
  using (user_id = auth.uid());
create policy calendar_exports_insert on public.calendar_exports for insert to authenticated
  with check (user_id = auth.uid());
create policy calendar_exports_update on public.calendar_exports for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy calendar_exports_delete on public.calendar_exports for delete to authenticated
  using (user_id = auth.uid());

create policy coach_consents_select on public.coach_consents for select to authenticated
  using (user_id = auth.uid());
create policy coach_consents_insert on public.coach_consents for insert to authenticated
  with check (user_id = auth.uid());
create policy coach_consents_update on public.coach_consents for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy coach_consents_delete on public.coach_consents for delete to authenticated
  using (user_id = auth.uid());

create policy coach_threads_select on public.coach_threads for select to authenticated
  using (owner_id = auth.uid());
create policy coach_threads_insert on public.coach_threads for insert to authenticated with check (
  owner_id = auth.uid() and private.is_active_member(workspace_id, auth.uid())
);
create policy coach_threads_update on public.coach_threads for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy coach_threads_delete on public.coach_threads for delete to authenticated
  using (owner_id = auth.uid());

create policy coach_messages_select on public.coach_messages for select to authenticated
  using (owner_id = auth.uid());
create policy coach_messages_insert on public.coach_messages for insert to authenticated with check (
  owner_id = auth.uid() and exists (
    select 1 from public.coach_threads t where t.id = thread_id and t.owner_id = auth.uid()
  )
);
create policy coach_messages_update on public.coach_messages for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy coach_messages_delete on public.coach_messages for delete to authenticated
  using (owner_id = auth.uid());

create policy coach_attachments_select on public.coach_message_attachments for select to authenticated
  using (owner_id = auth.uid());
create policy coach_attachments_insert on public.coach_message_attachments for insert to authenticated with check (
  owner_id = auth.uid() and exists (
    select 1 from public.coach_messages m where m.id = message_id and m.owner_id = auth.uid()
  )
);
create policy coach_attachments_update on public.coach_message_attachments for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy coach_attachments_delete on public.coach_message_attachments for delete to authenticated
  using (owner_id = auth.uid());

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values
  ('letter-media', 'letter-media', false, 10485760, array['image/jpeg', 'image/png', 'image/heic', 'image/heif']),
  ('bucket-media', 'bucket-media', false, 10485760, array['image/jpeg', 'image/png', 'image/heic', 'image/heif'])
on conflict (id) do nothing;

create policy letter_media_select on storage.objects for select to authenticated using (
  bucket_id = 'letter-media' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1 from public.letter_attachments a
      join public.letters l on l.id = a.letter_id
      where a.storage_path = name and a.kind = 'photo'
        and l.recipient_id = auth.uid() and l.status in ('sent', 'delivered', 'read')
        and (private.is_active_member(l.workspace_id, auth.uid())
          or private.has_archive(l.workspace_id, auth.uid()))
    )
  )
);
create policy letter_media_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'letter-media' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy letter_media_update on storage.objects for update to authenticated
  using (bucket_id = 'letter-media' and owner_id = auth.uid()::text)
  with check (bucket_id = 'letter-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy letter_media_delete on storage.objects for delete to authenticated using (
  bucket_id = 'letter-media' and owner_id = auth.uid()::text
);

create policy bucket_media_select on storage.objects for select to authenticated using (
  bucket_id = 'bucket-media' and exists (
    select 1 from public.relationship_items i
    where i.cover_path = name and i.kind::text = 'bucket_item'
      and (
        (i.visibility = 'private' and i.author_id = auth.uid())
        or (
          i.visibility = 'shared'
          and (private.is_active_member(i.workspace_id, auth.uid())
            or private.has_archive(i.workspace_id, auth.uid()))
        )
      )
  )
);
create policy bucket_media_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'bucket-media' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy bucket_media_update on storage.objects for update to authenticated
  using (bucket_id = 'bucket-media' and owner_id = auth.uid()::text)
  with check (bucket_id = 'bucket-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy bucket_media_delete on storage.objects for delete to authenticated using (
  bucket_id = 'bucket-media' and owner_id = auth.uid()::text
);

revoke all on
  public.letters,
  public.letter_attachments,
  public.letter_member_state,
  public.calendar_connections,
  public.calendar_exports,
  public.coach_consents,
  public.coach_threads,
  public.coach_messages,
  public.coach_message_attachments
from anon, authenticated;

grant select, insert, update, delete on public.letters to authenticated;
grant select, insert, update, delete on public.letter_attachments to authenticated;
grant select, insert, update, delete on public.letter_member_state to authenticated;
grant select, insert, update, delete on public.calendar_connections to authenticated;
grant select, insert, update, delete on public.calendar_exports to authenticated;
grant select, insert, update, delete on public.coach_consents to authenticated;
grant select, insert, update, delete on public.coach_threads to authenticated;
grant select, insert, update, delete on public.coach_messages to authenticated;
grant select, insert, update, delete on public.coach_message_attachments to authenticated;

alter publication supabase_realtime add table
  public.letters,
  public.letter_member_state,
  public.calendar_exports;
