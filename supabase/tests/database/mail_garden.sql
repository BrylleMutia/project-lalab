begin;
select plan(9);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-0000-0000-00000000001a', 'authenticated', 'authenticated', 'ma@lalab.test', '', now()),
  ('00000000-0000-0000-0000-00000000001b', 'authenticated', 'authenticated', 'mb@lalab.test', '', now()),
  ('00000000-0000-0000-0000-00000000001c', 'authenticated', 'authenticated', 'mc@lalab.test', '', now());

insert into public.profiles(id, display_name) values
  ('00000000-0000-0000-0000-00000000001a', 'Mail A'),
  ('00000000-0000-0000-0000-00000000001b', 'Mail B'),
  ('00000000-0000-0000-0000-00000000001c', 'Mail C');
insert into public.couples(id, name, status, created_by)
values ('10000000-0000-0000-0000-000000000010', 'Mail Garden', 'active', '00000000-0000-0000-0000-00000000001a');
insert into public.couple_members(couple_id, user_id) values
  ('10000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-00000000001a'),
  ('10000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-00000000001b');

insert into public.letters(
  id, workspace_id, author_id, recipient_id, body, status, sent_at
) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000010',
   '00000000-0000-0000-0000-00000000001a', '00000000-0000-0000-0000-00000000001b',
   'Draft secret', 'draft', null),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000010',
   '00000000-0000-0000-0000-00000000001a', '00000000-0000-0000-0000-00000000001b',
   'Released letter', 'sent', now());

insert into public.daily_reflections(
  id, workspace_id, author_id, feeling, felt_good
) values (
  '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000010',
  '00000000-0000-0000-0000-00000000001a', 'good', 'Private reflection'
);

insert into public.coach_consents(user_id, provider, policy_version, accepted_at)
values ('00000000-0000-0000-0000-00000000001a', 'deepseek', '2026-07-30', now());
insert into public.coach_threads(id, workspace_id, owner_id, mode, title)
values (
  '50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000010',
  '00000000-0000-0000-0000-00000000001a', 'understand', 'Private thread'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000001b', true);
select is((select count(*)::int from public.letters), 1, 'recipient sees released letter but not draft');
select is((select body from public.letters limit 1), 'Released letter', 'released content is readable');
select is((select count(*)::int from public.daily_reflections), 0, 'partner cannot fetch private feeling or reflection');
select is((select count(*)::int from public.coach_threads), 0, 'partner cannot fetch Coach thread');
select is((select count(*)::int from public.coach_consents), 0, 'partner cannot fetch Coach consent');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000001c', true);
select is((select count(*)::int from public.letters), 0, 'third account cannot infer letters');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000001a', true);
select is((select count(*)::int from public.letters), 2, 'author sees draft and released history');
select is((select count(*)::int from public.coach_threads), 1, 'Coach owner reads own thread');
select ok(
  (select bool_and(relrowsecurity) from pg_class
   where oid in (
     'public.letters'::regclass,
     'public.calendar_exports'::regclass,
     'public.coach_threads'::regclass,
     'public.coach_messages'::regclass
   )),
  'new exposed tables have RLS enabled'
);

select * from finish();
rollback;
