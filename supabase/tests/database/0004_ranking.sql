begin;
select plan(5);

set local role postgres;
insert into auth.users (id, email, aud, role, email_confirmed_at) values ('11111111-1111-1111-1111-111111111111', 'a@example.test', 'authenticated', 'authenticated', now()) on conflict (id) do nothing;

set local role postgres;
select set_config('request.jwt.claim.role', 'service_role', true);
insert into public.websites (id,name,url,domain,status,created_at,traffic_rank) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-000000000001','Older','https://older-rank.example.com','older-rank.example.com','approved',now() - interval '3 days',null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-000000000002','Newer','https://newer-rank.example.com','newer-rank.example.com','approved',now() - interval '1 day',100),
  ('aaaaaaaa-aaaa-aaaa-aaaa-000000000003','Middle','https://middle-rank.example.com','middle-rank.example.com','approved',now() - interval '2 days',500);

select is((select id::text from public.ranking order by position limit 1), 'aaaaaaaa-aaaa-aaaa-aaaa-000000000002', 'tie breaks by popularity rank asc');
select is((select position from public.ranking where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000002'), 1, 'position starts at 1');
select is((select position from public.ranking where id = 'aaaaaaaa-aaaa-aaaa-aaaa-000000000001'), 3, 'unranked traffic goes last');
select is((select count(*) from public.ranking where id in ('aaaaaaaa-aaaa-aaaa-aaaa-000000000001','aaaaaaaa-aaaa-aaaa-aaaa-000000000002','aaaaaaaa-aaaa-aaaa-aaaa-000000000003'))::int, 3, 'all approved listed');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
insert into public.likes(user_id,website_id) values ('11111111-1111-1111-1111-111111111111','aaaaaaaa-aaaa-aaaa-aaaa-000000000003');
select is((select id::text from public.ranking order by position limit 1), 'aaaaaaaa-aaaa-aaaa-aaaa-000000000003', 'likes always outrank popularity');
rollback;
