begin;
select plan(11);

set local role postgres;
insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test', 'authenticated', 'authenticated', now()),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test', 'authenticated', 'authenticated', now()),
  ('44444444-4444-4444-4444-444444444444', 'unconfirmed@example.test', 'authenticated', 'authenticated', null)
on conflict (id) do nothing;

set local role postgres;
select set_config('request.jwt.claim.role', 'service_role', true);
insert into public.websites (id, name, url, domain, status, created_at)
select
  ('aaaaaaaa-aaaa-aaaa-aaaa-' || lpad(n::text, 12, '0'))::uuid,
  'Chess Test ' || n,
  'https://chess-test-' || n || '.example.com',
  'chess-test-' || n || '.example.com',
  'approved',
  now() - (n || ' hours')::interval
from generate_series(1, 11) n;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select lives_ok($$insert into public.likes(user_id, website_id) values ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-000000000001')$$, 'can add first like');
select throws_ok($$insert into public.likes(user_id, website_id) values ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-000000000001')$$, 'ALREADY_LIKED', 'cannot like same website twice');
select is((select likes_count from public.websites where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000001'), 1, 'insert increments likes_count');
select lives_ok($$insert into public.likes(user_id, website_id)
select '11111111-1111-1111-1111-111111111111', id from public.websites where id <> 'aaaaaaaa-aaaa-aaaa-aaaa-000000000001' order by id limit 9$$, 'can reach nine more likes');
select throws_ok($$insert into public.likes(user_id, website_id)
select '11111111-1111-1111-1111-111111111111', id from public.websites where id not in (select website_id from public.likes where user_id = '11111111-1111-1111-1111-111111111111') limit 1$$, 'MAX_LIKES_REACHED', 'cannot exceed 10 active likes');
select is((select count(*) from public.likes where user_id = '11111111-1111-1111-1111-111111111111')::int, 10, '10 active likes');

select lives_ok($$delete from public.likes where user_id = '11111111-1111-1111-1111-111111111111' and website_id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000002'$$, 'can remove like');
select lives_ok($$insert into public.likes select '11111111-1111-1111-1111-111111111111', id from public.websites where id not in (select website_id from public.likes where user_id = '11111111-1111-1111-1111-111111111111') limit 1$$, 'can add after removing another');
select is((select count(*) from public.likes where user_id = '11111111-1111-1111-1111-111111111111')::int, 10, 'remove/add keeps max');

select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', true);
select throws_ok($$insert into public.likes(user_id, website_id) values ('44444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-000000000003')$$, 'EMAIL_NOT_CONFIRMED', 'unconfirmed email cannot vote');
select ok(true, 'cleanup');
rollback;
