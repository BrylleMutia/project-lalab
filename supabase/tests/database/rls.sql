begin;
select plan(8);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'a@lalab.test', '', now()),
  ('00000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'b@lalab.test', '', now()),
  ('00000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'c@lalab.test', '', now());

insert into public.profiles(id, display_name) values
  ('00000000-0000-0000-0000-00000000000a', 'A'),
  ('00000000-0000-0000-0000-00000000000b', 'B'),
  ('00000000-0000-0000-0000-00000000000c', 'C');

insert into public.couples(id, name, status, created_by)
values ('10000000-0000-0000-0000-000000000001', 'Test Lalab', 'active', '00000000-0000-0000-0000-00000000000a');
insert into public.couple_members(couple_id, user_id) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');

insert into public.relationship_items(id, workspace_id, author_id, kind, title, visibility)
values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'mention', 'Shared', 'shared'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'mention', 'Private', 'private');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
select is((select count(*)::int from public.relationship_items), 1, 'partner sees shared item only');
select is((select count(*)::int from public.profiles), 2, 'partner sees both active profiles');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', true);
select is((select count(*)::int from public.relationship_items), 0, 'third account sees no relationship items');
select is((select count(*)::int from public.profiles), 1, 'third account sees only own profile');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
select lives_ok(
  $$update public.profiles set display_name = 'A updated' where id = '00000000-0000-0000-0000-00000000000a'$$,
  'subject can update own profile'
);
select is(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000b'),
  'B',
  'partner profile remains unchanged'
);

reset role;
select lives_ok(
  $$select public.unlink_active_couple('10000000-0000-0000-0000-000000000001')$$,
  'unlink RPC is defined'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.daily_reflections'::regclass),
  'private reflection table has RLS enabled'
);

select * from finish();
rollback;
