-- Creating a space can succeed even if the mobile client is closed before it
-- receives the response. Retrying must therefore recover the canonical space:
-- rotate the unrecoverable one-time token while awaiting a partner, or return
-- the already-active space without attempting a duplicate membership.
create or replace function public.create_couple_invitation(
  raw_token text,
  space_name text default 'Our Lalab'
)
returns table(couple_id uuid, invitation_id uuid, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  existing_couple uuid;
  existing_status public.workspace_status;
  existing_creator uuid;
  created_couple uuid;
  created_invitation uuid;
  expiry timestamptz := now() + interval '24 hours';
begin
  if caller is null then
    raise exception 'Authentication required.';
  end if;
  if raw_token is null or length(raw_token) < 20 then
    raise exception 'A secure invitation token is required.';
  end if;

  select c.id, c.status, c.created_by
  into existing_couple, existing_status, existing_creator
  from public.couple_members cm
  join public.couples c on c.id = cm.couple_id
  where cm.user_id = caller
    and cm.left_at is null
  limit 1
  for update of c;

  if existing_couple is not null then
    if existing_status = 'active' then
      return query
      select existing_couple, null::uuid, null::timestamptz;
      return;
    end if;

    if existing_status <> 'awaiting_partner' or existing_creator <> caller then
      raise exception 'The existing Lalab space cannot create an invitation.';
    end if;

    -- The raw value of the earlier token is intentionally not stored. Revoke it
    -- and issue a fresh one that this device can safely display and share.
    update public.invitations
    set revoked_at = now()
    where public.invitations.couple_id = existing_couple
      and accepted_at is null
      and revoked_at is null;

    insert into public.invitations(couple_id, created_by, token_hash, expires_at)
    values (
      existing_couple,
      caller,
      encode(extensions.digest(raw_token, 'sha256'), 'hex'),
      expiry
    )
    returning id into created_invitation;

    return query
    select existing_couple, created_invitation, expiry;
    return;
  end if;

  insert into public.couples(name, created_by)
  values (coalesce(nullif(btrim(space_name), ''), 'Our Lalab'), caller)
  returning id into created_couple;

  insert into public.couple_members(couple_id, user_id)
  values (created_couple, caller);

  insert into public.invitations(couple_id, created_by, token_hash, expires_at)
  values (
    created_couple,
    caller,
    encode(extensions.digest(raw_token, 'sha256'), 'hex'),
    expiry
  )
  returning id into created_invitation;

  return query
  select created_couple, created_invitation, expiry;
end;
$$;

revoke all on function public.create_couple_invitation(text, text) from public, anon;
grant execute on function public.create_couple_invitation(text, text) to authenticated;
