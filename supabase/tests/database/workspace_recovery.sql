begin;
select plan(7);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values (
  '00000000-0000-0000-0000-00000000000d',
  'authenticated',
  'authenticated',
  'recovery@lalab.test',
  '',
  now()
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', true);

select lives_ok(
  $$select public.create_couple_invitation('first-recovery-token-000001', 'Recovered Lalab')$$,
  'first create succeeds'
);
select lives_ok(
  $$select public.create_couple_invitation('second-recovery-token-00002', 'Recovered Lalab')$$,
  'retry while awaiting a partner succeeds'
);

reset role;

select is(
  (
    select count(*)::int
    from public.couples
    where created_by = '00000000-0000-0000-0000-00000000000d'
  ),
  1,
  'retry does not create a second couple'
);
select is(
  (
    select count(*)::int
    from public.invitations
    where created_by = '00000000-0000-0000-0000-00000000000d'
      and revoked_at is null
  ),
  1,
  'only the replacement invitation remains usable'
);
select is(
  (
    select count(*)::int
    from public.invitations
    where created_by = '00000000-0000-0000-0000-00000000000d'
      and revoked_at is not null
  ),
  1,
  'the unrecoverable invitation is revoked'
);

update public.couples
set status = 'active'
where created_by = '00000000-0000-0000-0000-00000000000d';

set local role authenticated;
select lives_ok(
  $$select public.create_couple_invitation('third-recovery-token-000003', 'Recovered Lalab')$$,
  'retry after activation returns the existing workspace'
);
reset role;

select is(
  (
    select count(*)::int
    from public.invitations
    where created_by = '00000000-0000-0000-0000-00000000000d'
  ),
  2,
  'active workspace retry creates no invitation'
);

select * from finish();
rollback;
