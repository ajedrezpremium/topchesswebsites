-- Voting integrity, max 10 active likes, basic abuse prevention, protected fields.

create or replace function public.max_likes_per_user()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select (value #>> '{}')::integer
      from public.app_settings
      where key = 'max_likes_per_user'
    ),
    10
  );
$$;

create or replace function public.check_like_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  active_likes integer;
  recent_likes integer;
  max_likes integer;
begin
  if exists (
    select 1 from public.likes
    where user_id = new.user_id
      and website_id = new.website_id
  ) then
    raise exception 'ALREADY_LIKED' using errcode = 'unique_violation';
  end if;

  max_likes := public.max_likes_per_user();

  select count(*) into active_likes
  from public.likes
  where user_id = new.user_id;

  if active_likes >= max_likes then
    raise exception 'MAX_LIKES_REACHED'
      using errcode = 'check_violation',
            hint = 'Remove another like first.';
  end if;

  select count(*) into recent_likes
  from public.likes
  where user_id = new.user_id
    and created_at > now() - interval '1 minute';

  if recent_likes >= 30 then
    raise exception 'RATE_LIMITED' using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists likes_check_limit on public.likes;
create trigger likes_check_limit
before insert on public.likes
for each row execute function public.check_like_limit();

create or replace function public.sync_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_website_id uuid;
begin
  target_website_id := coalesce(new.website_id, old.website_id);
  update public.websites
  set likes_count = (
    select count(*)::integer
    from public.likes
    where website_id = target_website_id
  )
  where id = target_website_id;
  return coalesce(new, old);
end;
$$;

drop trigger if exists likes_sync_count_insert on public.likes;
create trigger likes_sync_count_insert
after insert on public.likes
for each row execute function public.sync_likes_count();

drop trigger if exists likes_sync_count_delete on public.likes;
create trigger likes_sync_count_delete
after delete on public.likes
for each row execute function public.sync_likes_count();

create or replace function public.recalculate_likes_count(target_website_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  actual integer;
begin
  select count(*)::integer into actual from public.likes where website_id = target_website_id;
  update public.websites set likes_count = actual where id = target_website_id;
  return actual;
end;
$$;

create or replace function public.protect_website_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  admin boolean;
  service boolean;
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;

  admin := public.is_admin();
  service := auth.role() = 'service_role';

  if admin or service then
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id then
    raise exception 'OWNER_CHANGE_FORBIDDEN' using errcode = 'check_violation';
  end if;
  if new.status is distinct from old.status then
    raise exception 'STATUS_CHANGE_FORBIDDEN' using errcode = 'check_violation';
  end if;
  if new.verified is distinct from old.verified then
    raise exception 'VERIFIED_CHANGE_FORBIDDEN' using errcode = 'check_violation';
  end if;
  if new.likes_count is distinct from old.likes_count then
    raise exception 'LIKES_COUNT_CHANGE_FORBIDDEN' using errcode = 'check_violation';
  end if;
  if new.domain is distinct from old.domain then
    -- Owners may change URL/domain but ownership verification must be earned again.
    new.verified := old.verified; -- placeholder; domain checks are applied separately by app trigger below.
  end if;
  return new;
end;
$$;

drop trigger if exists websites_protect_fields on public.websites;
create trigger websites_protect_fields
before update on public.websites
for each row execute function public.protect_website_fields();

create or replace function public.reset_verification_on_domain_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.domain is distinct from old.domain or new.url is distinct from old.url then
    if not public.is_admin() and auth.role() <> 'service_role' then
      new.verified := false;
      new.verified_at := null;
      new.verification_method := null;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists websites_reset_verification on public.websites;
create trigger websites_reset_verification
before update on public.websites
for each row execute function public.reset_verification_on_domain_change();

-- Owners cannot smuggle privileged fields at INSERT time. Service role + admins can seed verified/approved sites.
create or replace function public.prepare_website_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() and auth.role() <> 'service_role' then
    new.status := 'pending';
    new.verified := false;
    new.verified_at := null;
    new.verification_method := null;
    new.likes_count := 0;
    new.is_down := false;
    new.last_checked_at := null;
    new.last_http_status := null;
  end if;
  new.domain := lower(trim(new.domain));
  return new;
end;
$$;

drop trigger if exists websites_prepare_insert on public.websites;
create trigger websites_prepare_insert
before insert on public.websites
for each row execute function public.prepare_website_insert();
