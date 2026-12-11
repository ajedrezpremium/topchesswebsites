-- Strict Row Level Security.

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.sections enable row level security;
alter table public.websites enable row level security;
alter table public.website_sections enable row level security;
alter table public.likes enable row level security;
alter table public.rank_snapshots enable row level security;
alter table public.visits enable row level security;
alter table public.moderation_log enable row level security;
alter table public.embeddings enable row level security;
alter table public.app_settings enable row level security;

-- profiles ------------------------------------------------------------------
drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own
on public.profiles for insert
to authenticated
with check (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists profiles_admin_delete on public.profiles;
create policy profiles_admin_delete
on public.profiles for delete
to authenticated
using (public.is_admin());

-- reference data ------------------------------------------------------------
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read
on public.categories for select
to anon, authenticated
using (true);

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write
on public.categories for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists sections_public_read on public.sections;
create policy sections_public_read
on public.sections for select
to anon, authenticated
using (true);

drop policy if exists sections_admin_write on public.sections;
create policy sections_admin_write
on public.sections for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- websites ------------------------------------------------------------------
drop policy if exists websites_public_read_approved on public.websites;
create policy websites_public_read_approved
on public.websites for select
to anon, authenticated
using (status = 'approved');

drop policy if exists websites_owner_read_own on public.websites;
create policy websites_owner_read_own
on public.websites for select
to authenticated
using (owner_id = auth.uid());

drop policy if exists websites_admin_read_all on public.websites;
create policy websites_admin_read_all
on public.websites for select
to authenticated
using (public.is_admin());

drop policy if exists websites_owner_insert on public.websites;
create policy websites_owner_insert
on public.websites for insert
to authenticated
with check (owner_id = auth.uid());

drop policy if exists websites_owner_update on public.websites;
create policy websites_owner_update
on public.websites for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists websites_admin_update on public.websites;
create policy websites_admin_update
on public.websites for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists websites_owner_archive on public.websites;
create policy websites_owner_archive
on public.websites for delete
to authenticated
using (owner_id = auth.uid() or public.is_admin());

-- sections ------------------------------------------------------------------
drop policy if exists website_sections_public_read on public.website_sections;
create policy website_sections_public_read
on public.website_sections for select
to anon, authenticated
using (
  exists (
    select 1 from public.websites w
    where w.id = website_id
      and w.status = 'approved'
  )
);

drop policy if exists website_sections_owner_read on public.website_sections;
create policy website_sections_owner_read
on public.website_sections for select
to authenticated
using (
  exists (
    select 1 from public.websites w
    where w.id = website_id
      and (w.owner_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists website_sections_owner_insert on public.website_sections;
create policy website_sections_owner_insert
on public.website_sections for insert
to authenticated
with check (
  exists (
    select 1 from public.websites w
    where w.id = website_id
      and (w.owner_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists website_sections_owner_update on public.website_sections;
create policy website_sections_owner_update
on public.website_sections for update
to authenticated
using (
  exists (
    select 1 from public.websites w
    where w.id = website_id
      and (w.owner_id = auth.uid() or public.is_admin())
  )
)
with check (
  exists (
    select 1 from public.websites w
    where w.id = website_id
      and (w.owner_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists website_sections_owner_delete on public.website_sections;
create policy website_sections_owner_delete
on public.website_sections for delete
to authenticated
using (
  exists (
    select 1 from public.websites w
    where w.id = website_id
      and (w.owner_id = auth.uid() or public.is_admin())
  )
);

-- likes ---------------------------------------------------------------------
drop policy if exists likes_read_own on public.likes;
create policy likes_read_own
on public.likes for select
to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists likes_insert_own on public.likes;
create policy likes_insert_own
on public.likes for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.websites w
    where w.id = website_id
      and w.status = 'approved'
  )
);

drop policy if exists likes_delete_own on public.likes;
create policy likes_delete_own
on public.likes for delete
to authenticated
using (user_id = auth.uid() or public.is_admin());

-- rank snapshots ------------------------------------------------------------
drop policy if exists rank_snapshots_public_read on public.rank_snapshots;
create policy rank_snapshots_public_read
on public.rank_snapshots for select
to anon, authenticated
using (true);

drop policy if exists rank_snapshots_admin_write on public.rank_snapshots;
create policy rank_snapshots_admin_write
on public.rank_snapshots for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- visits --------------------------------------------------------------------
drop policy if exists visits_public_insert on public.visits;
create policy visits_public_insert
on public.visits for insert
to anon, authenticated
with check (
  exists (
    select 1 from public.websites w
    where w.id = website_id
      and w.status = 'approved'
  )
);

drop policy if exists visits_owner_read on public.visits;
create policy visits_owner_read
on public.visits for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.websites w
    where w.id = website_id
      and w.owner_id = auth.uid()
  )
);

-- moderation ----------------------------------------------------------------
drop policy if exists moderation_admin_read on public.moderation_log;
create policy moderation_admin_read
on public.moderation_log for select
to authenticated
using (public.is_admin());

drop policy if exists moderation_admin_insert on public.moderation_log;
create policy moderation_admin_insert
on public.moderation_log for insert
to authenticated
with check (public.is_admin());

-- embeddings ----------------------------------------------------------------
drop policy if exists embeddings_admin_all on public.embeddings;
create policy embeddings_admin_all
on public.embeddings for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- app settings --------------------------------------------------------------
drop policy if exists app_settings_admin_all on public.app_settings;
create policy app_settings_admin_all
on public.app_settings for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- RAG read helper. It returns only approved websites and is safe for agent retrieval.
create or replace function public.match_embeddings(
  query_embedding vector(768),
  match_threshold float default 0.45,
  match_count int default 8
)
returns table (
  website_id uuid,
  name text,
  url text,
  domain text,
  content text,
  similarity float,
  category_slug text,
  section_slugs text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select
    e.website_id,
    w.name,
    w.url,
    w.domain,
    e.content,
    1 - (e.embedding <=> query_embedding) as similarity,
    c.slug as category_slug,
    coalesce(
      (
        select array_agg(s.slug order by s.slug)
        from public.website_sections ws
        join public.sections s on s.id = ws.section_id
        where ws.website_id = w.id
      ),
      array[]::text[]
    ) as section_slugs
  from public.embeddings e
  join public.websites w on w.id = e.website_id
  left join public.categories c on c.id = w.category_id
  where w.status = 'approved'
    and e.embedding is not null
    and 1 - (e.embedding <=> query_embedding) > match_threshold
  order by e.embedding <=> query_embedding
  limit greatest(match_count, 1);
$$;
