-- TopChessWebsites · schema V1.0
-- Safe to run on Supabase Postgres. All app keys stay server-side.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists vector;

do $$ begin
  create type public.user_role as enum ('visitor', 'user', 'owner', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.website_status as enum ('pending', 'approved', 'rejected', 'spam', 'archived');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'user',
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_i18n jsonb not null default '{}'::jsonb,
  piece text not null default 'pawn'
    check (piece in ('pawn', 'knight', 'bishop', 'rook', 'queen', 'king')),
  created_at timestamptz not null default now()
);

create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_i18n jsonb not null default '{}'::jsonb,
  piece text not null default 'pawn'
    check (piece in ('pawn', 'knight', 'bishop', 'rook', 'queen', 'king')),
  created_at timestamptz not null default now()
);

create table if not exists public.websites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(trim(name)) between 1 and 120),
  url text not null check (url ~* '^https?://'),
  domain text not null unique check (domain = lower(domain)),
  description_i18n jsonb not null default '{}'::jsonb,
  logo_url text,
  category_id uuid references public.categories (id) on delete set null,
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  languages text[] not null default array['en']::text[] check (cardinality(languages) >= 1),
  status public.website_status not null default 'pending',
  verified boolean not null default false,
  verified_at timestamptz,
  verification_token text not null default encode(gen_random_bytes(18), 'hex'),
  verification_method text check (verification_method in ('meta', 'well-known', 'dns') or verification_method is null),
  likes_count integer not null default 0 check (likes_count >= 0),
  is_down boolean not null default false,
  last_checked_at timestamptz,
  last_http_status integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists websites_status_likes_created_idx
  on public.websites (status, likes_count desc, created_at asc);
create index if not exists websites_domain_idx on public.websites (domain);
create index if not exists websites_category_idx on public.websites (category_id);
create index if not exists websites_country_idx on public.websites (country);
create index if not exists websites_created_idx on public.websites (created_at desc);
create index if not exists websites_name_trgm_idx on public.websites using gin (name gin_trgm_ops);
create index if not exists websites_languages_idx on public.websites using gin (languages);

create table if not exists public.website_sections (
  website_id uuid not null references public.websites (id) on delete cascade,
  section_id uuid not null references public.sections (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (website_id, section_id)
);

create index if not exists website_sections_section_idx on public.website_sections (section_id);

create table if not exists public.likes (
  user_id uuid not null references auth.users (id) on delete cascade,
  website_id uuid not null references public.websites (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, website_id)
);

create index if not exists likes_website_idx on public.likes (website_id);
create index if not exists likes_user_created_idx on public.likes (user_id, created_at desc);
create index if not exists likes_created_idx on public.likes (created_at desc);

create table if not exists public.rank_snapshots (
  website_id uuid not null references public.websites (id) on delete cascade,
  position integer not null check (position >= 1),
  likes integer not null check (likes >= 0),
  snapshot_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (website_id, snapshot_date)
);

create index if not exists rank_snapshots_date_idx on public.rank_snapshots (snapshot_date);
create index if not exists rank_snapshots_website_date_idx on public.rank_snapshots (website_id, snapshot_date desc);

create table if not exists public.visits (
  id bigserial primary key,
  website_id uuid not null references public.websites (id) on delete cascade,
  visited_at timestamptz not null default now(),
  session_hash text,
  referrer text,
  locale text,
  country text check (country is null or country ~ '^[A-Z]{2}$')
);

create index if not exists visits_website_date_idx on public.visits (website_id, visited_at desc);
create index if not exists visits_date_idx on public.visits (visited_at desc);

create table if not exists public.moderation_log (
  id bigserial primary key,
  website_id uuid references public.websites (id) on delete set null,
  admin_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('approve', 'reject', 'spam', 'restore', 'archive', 'verify', 'unverify', 'note', 'link_down', 'link_up')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists moderation_log_website_idx on public.moderation_log (website_id, created_at desc);

create table if not exists public.embeddings (
  id uuid primary key default gen_random_uuid(),
  website_id uuid not null references public.websites (id) on delete cascade,
  content text not null,
  embedding vector(768),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists embeddings_website_idx on public.embeddings (website_id);
-- pgvector index; safe once enough rows exist. Exact scan also works in demo.
create index if not exists embeddings_embedding_hnsw_idx
  on public.embeddings using hnsw (embedding vector_cosine_ops);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values ('max_likes_per_user', to_jsonb(10))
on conflict (key) do nothing;

-- Keep public schema clean.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists websites_set_updated_at on public.websites;
create trigger websites_set_updated_at
before update on public.websites
for each row execute function public.set_updated_at();

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
before update on public.app_settings
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      new.raw_user_meta_data ->> 'user_name',
      split_part(coalesce(new.email, 'chess-lover'), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  if new.role is distinct from old.role and not public.is_admin() then
    if auth.role() = 'service_role' then
      return new;
    end if;
    raise exception 'ROLE_CHANGE_FORBIDDEN' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
before update on public.profiles
for each row execute function public.protect_profile_role();
