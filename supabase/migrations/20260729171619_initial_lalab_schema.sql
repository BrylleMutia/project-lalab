-- Lalab's canonical schema. All user-facing tables use RLS and explicit grants.
create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.workspace_status as enum ('awaiting_partner', 'active', 'archived');
create type public.visibility as enum ('shared', 'private');
create type public.relationship_item_kind as enum ('mention', 'event', 'date_idea', 'promise', 'action', 'profile_fact');
create type public.item_status as enum ('open', 'snoozed', 'completed', 'cancelled');
create type public.check_in_status as enum ('draft', 'waiting_for_partner', 'revealed', 'completed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_path text,
  favorites text[] not null default '{}',
  preferences text[] not null default '{}',
  stressors text[] not null default '{}',
  preferred_support text[] not null default '{}',
  important_people text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our Lalab' check (char_length(name) between 1 and 80),
  status public.workspace_status not null default 'awaiting_partner',
  archived_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  display_name_snapshot text,
  primary key (couple_id, user_id)
);

create unique index one_active_couple_per_user
  on public.couple_members(user_id) where left_at is null;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  check (expires_at <= created_at + interval '24 hours 1 minute')
);

create table public.archive_access (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (couple_id, user_id)
);

create table public.relationship_items (
  id uuid primary key,
  workspace_id uuid not null references public.couples(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  subject_id uuid references auth.users(id),
  assignee_id uuid references auth.users(id),
  kind public.relationship_item_kind not null,
  title text not null check (char_length(title) between 1 and 140),
  detail text check (char_length(detail) <= 10000),
  visibility public.visibility not null default 'shared',
  status public.item_status not null default 'open',
  starts_at timestamptz,
  due_at timestamptz,
  snoozed_until timestamptz,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (visibility <> 'private' or author_id is not null)
);

create index relationship_items_workspace_updated
  on public.relationship_items(workspace_id, updated_at desc);
create index relationship_items_author_private
  on public.relationship_items(author_id, updated_at desc) where visibility = 'private';

create table public.daily_reflections (
  id uuid primary key,
  workspace_id uuid not null references public.couples(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  felt_good text not null default '',
  needs_attention text not null default '',
  next_intention text not null default '',
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.shared_reflection_excerpts (
  id uuid primary key,
  workspace_id uuid not null references public.couples(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  source_reflection_id uuid not null references public.daily_reflections(id),
  excerpt text not null check (char_length(excerpt) between 1 and 2000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.check_ins (
  id uuid primary key,
  workspace_id uuid not null references public.couples(id) on delete cascade,
  week_of date not null,
  status public.check_in_status not null default 'draft',
  revealed_at timestamptz,
  next_step text,
  next_step_completed_at timestamptz,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, week_of),
  check ((status in ('draft', 'waiting_for_partner') and revealed_at is null) or status in ('revealed', 'completed'))
);

create table public.check_in_responses (
  check_in_id uuid not null references public.check_ins(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  felt_good text not null,
  needs_attention text not null,
  next_week text not null,
  submitted_at timestamptz,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (check_in_id, author_id)
);

create table public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null check (platform in ('ios', 'android')),
  timezone text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.couples(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('plan', 'promise', 'reflection', 'check_in', 'partner_activity')),
  destination text not null,
  opaque_record_id uuid,
  available_at timestamptz not null default now(),
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.idempotency_keys (
  user_id uuid not null references auth.users(id) on delete cascade,
  key uuid not null,
  operation text not null,
  response jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table public.deletion_tombstones (
  id uuid primary key,
  workspace_id uuid not null references public.couples(id) on delete cascade,
  table_name text not null,
  deleted_by uuid not null references auth.users(id),
  deleted_at timestamptz not null default now()
);

create or replace function private.is_active_member(target_couple uuid, target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.couple_members cm
    join public.couples c on c.id = cm.couple_id
    where cm.couple_id = target_couple
      and cm.user_id = target_user
      and cm.left_at is null
      and c.status in ('awaiting_partner', 'active')
  );
$$;

create or replace function private.has_archive(target_couple uuid, target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.archive_access aa
    where aa.couple_id = target_couple and aa.user_id = target_user and aa.deleted_at is null
  );
$$;

create or replace function private.workspace_is_writable(target_couple uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active_member(target_couple, auth.uid())
    and exists (select 1 from public.couples c where c.id = target_couple and c.status <> 'archived');
$$;

revoke all on all functions in schema private from public, anon, authenticated;

create or replace function public.enforce_couple_member_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.left_at is null and (
    select count(*) from public.couple_members
    where couple_id = new.couple_id and left_at is null and user_id <> new.user_id
  ) >= 2 then
    raise exception 'This Lalab space already has two active members.';
  end if;
  return new;
end;
$$;

create trigger couple_member_limit
before insert or update of left_at on public.couple_members
for each row execute function public.enforce_couple_member_limit();

revoke all on function public.enforce_couple_member_limit() from public, anon, authenticated;

create or replace function public.create_couple_invitation(raw_token text, space_name text default 'Our Lalab')
returns table(couple_id uuid, invitation_id uuid, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  created_couple uuid;
  created_invitation uuid;
  expiry timestamptz := now() + interval '24 hours';
begin
  if caller is null then raise exception 'Authentication required.'; end if;
  if exists (select 1 from public.couple_members where user_id = caller and left_at is null) then
    raise exception 'This account already has an active Lalab space.';
  end if;

  insert into public.couples(name, created_by)
  values (coalesce(nullif(btrim(space_name), ''), 'Our Lalab'), caller)
  returning id into created_couple;

  insert into public.couple_members(couple_id, user_id)
  values (created_couple, caller);

  insert into public.invitations(couple_id, created_by, token_hash, expires_at)
  values (created_couple, caller, encode(extensions.digest(raw_token, 'sha256'), 'hex'), expiry)
  returning id into created_invitation;

  return query select created_couple, created_invitation, expiry;
end;
$$;

revoke all on function public.create_couple_invitation(text, text) from public, anon;
grant execute on function public.create_couple_invitation(text, text) to authenticated;

create or replace function public.accept_couple_invitation(raw_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation_row public.invitations%rowtype;
  caller uuid := auth.uid();
  result_couple uuid;
begin
  if caller is null then raise exception 'Authentication required.'; end if;

  select * into invitation_row
  from public.invitations
  where token_hash = encode(extensions.digest(raw_token, 'sha256'), 'hex')
  for update;

  if invitation_row.id is null
     or invitation_row.revoked_at is not null
     or invitation_row.accepted_at is not null
     or invitation_row.expires_at <= now() then
    raise exception 'Invitation is invalid or expired.';
  end if;

  if exists (
    select 1 from public.couple_members where user_id = caller and left_at is null
  ) then
    raise exception 'This account already has an active Lalab space.';
  end if;

  insert into public.couple_members(couple_id, user_id)
  values (invitation_row.couple_id, caller);

  update public.invitations
  set accepted_at = now(), accepted_by = caller
  where id = invitation_row.id;

  update public.couples set status = 'active', updated_at = now()
  where id = invitation_row.couple_id;

  result_couple := invitation_row.couple_id;
  return result_couple;
end;
$$;

revoke all on function public.accept_couple_invitation(text) from public, anon;
grant execute on function public.accept_couple_invitation(text) to authenticated;

create or replace function public.unlink_active_couple(target_couple uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.is_active_member(target_couple, auth.uid()) then
    raise exception 'Not authorized.';
  end if;

  update public.couples
  set status = 'archived', archived_at = now(), updated_at = now()
  where id = target_couple and status <> 'archived';

  insert into public.archive_access(couple_id, user_id)
  select couple_id, user_id from public.couple_members
  where couple_id = target_couple and left_at is null
  on conflict (couple_id, user_id) do update set deleted_at = null;

  update public.couple_members cm
  set display_name_snapshot = p.display_name
  from public.profiles p
  where cm.couple_id = target_couple and cm.user_id = p.id and cm.left_at is null;

  update public.couple_members
  set left_at = now()
  where couple_id = target_couple and left_at is null;

  update public.invitations set revoked_at = coalesce(revoked_at, now())
  where couple_id = target_couple and accepted_at is null;

  update public.device_push_tokens d
  set enabled = false, updated_at = now()
  where exists (
    select 1 from public.archive_access a
    where a.couple_id = target_couple and a.user_id = d.user_id
  );
end;
$$;

revoke all on function public.unlink_active_couple(uuid) from public, anon;
grant execute on function public.unlink_active_couple(uuid) to authenticated;

create or replace function public.delete_archive_access(target_couple uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.archive_access set deleted_at = now()
  where couple_id = target_couple and user_id = auth.uid() and deleted_at is null;
  if not found then raise exception 'Archive access not found.'; end if;

  if not exists (
    select 1 from public.archive_access where couple_id = target_couple and deleted_at is null
  ) then
    delete from public.couples where id = target_couple and status = 'archived';
  end if;
end;
$$;

revoke all on function public.delete_archive_access(uuid) from public, anon;
grant execute on function public.delete_archive_access(uuid) to authenticated;

create or replace function public.submit_check_in_response(
  target_check_in uuid,
  response_felt_good text,
  response_needs_attention text,
  response_next_week text
)
returns public.check_ins
language plpgsql
security definer
set search_path = ''
as $$
declare
  check_in_row public.check_ins%rowtype;
  member_count integer;
  response_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required.'; end if;
  select * into check_in_row from public.check_ins where id = target_check_in for update;
  if check_in_row.id is null or not private.workspace_is_writable(check_in_row.workspace_id) then
    raise exception 'Check-in not found or not writable.';
  end if;
  if check_in_row.status in ('revealed', 'completed') then
    raise exception 'This check-in has already been revealed.';
  end if;

  insert into public.check_in_responses(
    check_in_id, author_id, felt_good, needs_attention, next_week, submitted_at
  ) values (
    target_check_in, auth.uid(), response_felt_good, response_needs_attention, response_next_week, now()
  )
  on conflict (check_in_id, author_id) do update set
    felt_good = excluded.felt_good,
    needs_attention = excluded.needs_attention,
    next_week = excluded.next_week,
    submitted_at = excluded.submitted_at,
    version = public.check_in_responses.version + 1,
    updated_at = now();

  select count(*) into member_count from public.couple_members
  where couple_id = check_in_row.workspace_id and left_at is null;
  select count(*) into response_count from public.check_in_responses
  where check_in_id = target_check_in and submitted_at is not null;

  update public.check_ins
  set status = case when member_count = 2 and response_count = 2 then 'revealed'::public.check_in_status
                    else 'waiting_for_partner'::public.check_in_status end,
      revealed_at = case when member_count = 2 and response_count = 2 then now() else null end,
      version = version + 1,
      updated_at = now()
  where id = target_check_in
  returning * into check_in_row;

  return check_in_row;
end;
$$;

revoke all on function public.submit_check_in_response(uuid, text, text, text) from public, anon;
grant execute on function public.submit_check_in_response(uuid, text, text, text) to authenticated;

create or replace function public.withdraw_check_in_response(target_check_in uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  check_in_row public.check_ins%rowtype;
begin
  select * into check_in_row from public.check_ins where id = target_check_in for update;
  if check_in_row.id is null or not private.workspace_is_writable(check_in_row.workspace_id) then
    raise exception 'Check-in not found or not writable.';
  end if;
  if check_in_row.status in ('revealed', 'completed') then
    raise exception 'Revealed responses cannot be withdrawn.';
  end if;
  delete from public.check_in_responses
  where check_in_id = target_check_in and author_id = auth.uid();
  update public.check_ins
  set status = 'draft', version = version + 1, updated_at = now()
  where id = target_check_in;
end;
$$;

create or replace function public.set_check_in_next_step(target_check_in uuid, value text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.check_ins
  set next_step = nullif(btrim(value), ''), version = version + 1, updated_at = now()
  where id = target_check_in
    and status = 'revealed'
    and private.workspace_is_writable(workspace_id);
  if not found then raise exception 'Revealed check-in not found or not writable.'; end if;
end;
$$;

create or replace function public.complete_check_in(target_check_in uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.check_ins
  set status = 'completed', next_step_completed_at = now(), version = version + 1, updated_at = now()
  where id = target_check_in
    and status = 'revealed'
    and next_step is not null
    and private.workspace_is_writable(workspace_id);
  if not found then raise exception 'A revealed check-in with a next step is required.'; end if;
end;
$$;

revoke all on function public.withdraw_check_in_response(uuid) from public, anon;
revoke all on function public.set_check_in_next_step(uuid, text) from public, anon;
revoke all on function public.complete_check_in(uuid) from public, anon;
grant execute on function public.withdraw_check_in_response(uuid) to authenticated;
grant execute on function public.set_check_in_next_step(uuid, text) to authenticated;
grant execute on function public.complete_check_in(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.invitations enable row level security;
alter table public.archive_access enable row level security;
alter table public.relationship_items enable row level security;
alter table public.daily_reflections enable row level security;
alter table public.shared_reflection_excerpts enable row level security;
alter table public.check_ins enable row level security;
alter table public.check_in_responses enable row level security;
alter table public.device_push_tokens enable row level security;
alter table public.notification_jobs enable row level security;
alter table public.idempotency_keys enable row level security;
alter table public.deletion_tombstones enable row level security;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('profile-images', 'profile-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy profile_images_select on storage.objects for select to authenticated using (
  bucket_id = 'profile-images' and (
    (storage.foldername(name))[1] = auth.uid()::text or exists (
      select 1 from public.couple_members mine
      join public.couple_members theirs on theirs.couple_id = mine.couple_id
      join public.couples c on c.id = mine.couple_id
      where mine.user_id = auth.uid() and mine.left_at is null
        and theirs.user_id::text = (storage.foldername(name))[1]
        and theirs.left_at is null and c.status = 'active'
    )
  )
);
create policy profile_images_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'profile-images' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy profile_images_update on storage.objects for update to authenticated
  using (bucket_id = 'profile-images' and owner_id = auth.uid()::text)
  with check (bucket_id = 'profile-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy profile_images_delete on storage.objects for delete to authenticated using (
  bucket_id = 'profile-images' and owner_id = auth.uid()::text
);

create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from public.couple_members mine
    join public.couple_members theirs on theirs.couple_id = mine.couple_id
    join public.couples c on c.id = mine.couple_id
    where mine.user_id = auth.uid() and mine.left_at is null
      and theirs.user_id = profiles.id and theirs.left_at is null and c.status = 'active'
  )
);
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_delete on public.profiles for delete to authenticated using (id = auth.uid());

create policy couples_select on public.couples for select to authenticated using (
  private.is_active_member(id, auth.uid()) or private.has_archive(id, auth.uid())
);
create policy couples_insert on public.couples for insert to authenticated with check (created_by = auth.uid());
create policy couples_update on public.couples for update to authenticated
  using (private.workspace_is_writable(id)) with check (private.workspace_is_writable(id));

create policy members_select on public.couple_members for select to authenticated using (
  private.is_active_member(couple_id, auth.uid()) or private.has_archive(couple_id, auth.uid())
);
create policy members_insert_creator on public.couple_members for insert to authenticated with check (
  user_id = auth.uid() and exists (
    select 1 from public.couples c where c.id = couple_id and c.created_by = auth.uid()
  )
);

create policy invitations_select on public.invitations for select to authenticated using (created_by = auth.uid());
create policy invitations_insert on public.invitations for insert to authenticated with check (
  created_by = auth.uid() and private.is_active_member(couple_id, auth.uid())
);
create policy invitations_update on public.invitations for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy archive_access_select on public.archive_access for select to authenticated using (user_id = auth.uid());

create policy items_select on public.relationship_items for select to authenticated using (
  (visibility = 'private' and author_id = auth.uid())
  or (visibility = 'shared' and (
    private.is_active_member(workspace_id, auth.uid()) or private.has_archive(workspace_id, auth.uid())
  ))
);
create policy items_insert on public.relationship_items for insert to authenticated with check (
  author_id = auth.uid() and private.workspace_is_writable(workspace_id)
);
create policy items_update on public.relationship_items for update to authenticated using (
  private.workspace_is_writable(workspace_id)
  and (visibility = 'shared' or author_id = auth.uid())
) with check (
  private.workspace_is_writable(workspace_id)
  and (visibility = 'shared' or author_id = auth.uid())
  and not (visibility = 'private' and author_id <> auth.uid())
);
create policy items_delete on public.relationship_items for delete to authenticated using (
  private.workspace_is_writable(workspace_id)
  and (visibility = 'shared' or author_id = auth.uid())
);

create policy reflections_select on public.daily_reflections for select to authenticated using (author_id = auth.uid());
create policy reflections_insert on public.daily_reflections for insert to authenticated with check (
  author_id = auth.uid() and private.workspace_is_writable(workspace_id)
);
create policy reflections_update on public.daily_reflections for update to authenticated
  using (author_id = auth.uid() and private.workspace_is_writable(workspace_id))
  with check (author_id = auth.uid() and private.workspace_is_writable(workspace_id));
create policy reflections_delete on public.daily_reflections for delete to authenticated
  using (author_id = auth.uid() and private.workspace_is_writable(workspace_id));

create policy excerpts_select on public.shared_reflection_excerpts for select to authenticated using (
  private.is_active_member(workspace_id, auth.uid()) or private.has_archive(workspace_id, auth.uid())
);
create policy excerpts_insert on public.shared_reflection_excerpts for insert to authenticated with check (
  author_id = auth.uid() and private.workspace_is_writable(workspace_id)
  and exists (
    select 1 from public.daily_reflections r
    where r.id = source_reflection_id and r.author_id = auth.uid()
  )
);
create policy excerpts_update on public.shared_reflection_excerpts for update to authenticated
  using (author_id = auth.uid() and private.workspace_is_writable(workspace_id))
  with check (author_id = auth.uid() and private.workspace_is_writable(workspace_id));
create policy excerpts_delete on public.shared_reflection_excerpts for delete to authenticated
  using (author_id = auth.uid() and private.workspace_is_writable(workspace_id));

create policy check_ins_select on public.check_ins for select to authenticated using (
  private.is_active_member(workspace_id, auth.uid()) or
  (status in ('revealed', 'completed') and private.has_archive(workspace_id, auth.uid()))
);
create policy check_ins_insert on public.check_ins for insert to authenticated with check (
  private.workspace_is_writable(workspace_id)
);
create policy check_ins_update on public.check_ins for update to authenticated
  using (private.workspace_is_writable(workspace_id))
  with check (private.workspace_is_writable(workspace_id));

create policy responses_select on public.check_in_responses for select to authenticated using (
  author_id = auth.uid() or exists (
    select 1 from public.check_ins ci
    where ci.id = check_in_id and ci.status in ('revealed', 'completed')
      and (private.is_active_member(ci.workspace_id, auth.uid()) or private.has_archive(ci.workspace_id, auth.uid()))
  )
);
create policy responses_insert on public.check_in_responses for insert to authenticated with check (
  author_id = auth.uid() and exists (
    select 1 from public.check_ins ci where ci.id = check_in_id and private.workspace_is_writable(ci.workspace_id)
  )
);
create policy responses_update on public.check_in_responses for update to authenticated using (
  author_id = auth.uid() and submitted_at is null and exists (
    select 1 from public.check_ins ci where ci.id = check_in_id
      and ci.status in ('draft', 'waiting_for_partner') and private.workspace_is_writable(ci.workspace_id)
  )
) with check (author_id = auth.uid());
create policy responses_delete on public.check_in_responses for delete to authenticated using (
  author_id = auth.uid() and exists (
    select 1 from public.check_ins ci where ci.id = check_in_id
      and ci.status in ('draft', 'waiting_for_partner') and private.workspace_is_writable(ci.workspace_id)
  )
);

create policy push_tokens_all on public.device_push_tokens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy jobs_select on public.notification_jobs for select to authenticated using (recipient_id = auth.uid());
create policy idempotency_all on public.idempotency_keys for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tombstones_select on public.deletion_tombstones for select to authenticated using (
  private.is_active_member(workspace_id, auth.uid()) or private.has_archive(workspace_id, auth.uid())
);
create policy tombstones_insert on public.deletion_tombstones for insert to authenticated with check (
  deleted_by = auth.uid() and private.workspace_is_writable(workspace_id)
);

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update on public.couples to authenticated;
grant select, insert on public.couple_members to authenticated;
grant select, insert, update on public.invitations to authenticated;
grant select on public.archive_access to authenticated;
grant select, insert, update, delete on public.relationship_items to authenticated;
grant select, insert, update, delete on public.daily_reflections to authenticated;
grant select, insert, update, delete on public.shared_reflection_excerpts to authenticated;
grant select, insert, update on public.check_ins to authenticated;
grant select, insert, update, delete on public.check_in_responses to authenticated;
grant select, insert, update, delete on public.device_push_tokens to authenticated;
grant select on public.notification_jobs to authenticated;
grant select, insert, update, delete on public.idempotency_keys to authenticated;
grant select, insert on public.deletion_tombstones to authenticated;

alter publication supabase_realtime add table
  public.relationship_items,
  public.shared_reflection_excerpts,
  public.check_ins,
  public.check_in_responses,
  public.deletion_tombstones;
