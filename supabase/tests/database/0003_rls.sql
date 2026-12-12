begin;
select plan(7);

set local role postgres;
insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'owner@example.test', 'authenticated', 'authenticated', now()),
  ('22222222-2222-2222-2222-222222222222', 'other@example.test', 'authenticated', 'authenticated', now()),
  ('33333333-3333-3333-3333-333333333333', 'admin@example.test', 'authenticated', 'authenticated', now())
on conflict (id) do nothing;

set local role postgres;
select set_config('request.jwt.claim.role', 'service_role', true);
update public.profiles set role = 'admin' where id = '33333333-3333-3333-3333-333333333333';
insert into public.websites (id, name, url, domain, status, owner_id) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-000000000001', 'Approved', 'https://approved-rls.example.com', 'approved-rls.example.com', 'approved', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-000000000002', 'Pending', 'https://pending-rls.example.com', 'pending-rls.example.com', 'pending', '11111111-1111-1111-1111-111111111111');

set local role anon;
select ok(exists(select 1 from public.websites where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000001'), 'anon reads approved');
select ok(not exists(select 1 from public.websites where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000002'), 'anon cannot read pending');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select ok(exists(select 1 from public.websites where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000002'), 'owner reads own pending');
select lives_ok($$insert into public.websites(owner_id,name,url,domain) values ('11111111-1111-1111-1111-111111111111','Mine','https://mine-rls.example.com','mine-rls.example.com')$$, 'owner inserts own');
select throws_ok($$insert into public.websites(owner_id,name,url,domain) values ('22222222-2222-2222-2222-222222222222','Other','https://other-rls.example.com','other-rls.example.com')$$, null, 'owner cannot insert for another');
select throws_ok($$update public.websites set status = 'approved' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000002'$$, 'STATUS_CHANGE_FORBIDDEN', 'owner cannot self-approve');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
select lives_ok($$update public.websites set status = 'approved' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000002'$$, 'admin can approve');
rollback;
