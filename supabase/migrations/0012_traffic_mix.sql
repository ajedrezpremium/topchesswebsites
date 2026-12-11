-- Traffic popularity mix: keep the per-list ranks that compose traffic_rank.
-- Informational only: the public ranking order remains likes_count based.

alter table public.websites
  add column if not exists traffic_sources jsonb;

comment on column public.websites.traffic_sources is
  'Per-list popularity ranks {tranco, majestic, umbrella, radar, openpagerank} composing traffic_rank (geometric mean).';

drop view if exists public.ranking;

create view public.ranking
with (security_invoker = true)
as
with base as (
  select
    w.id,
    w.owner_id,
    w.name,
    w.url,
    w.domain,
    w.description_i18n,
    w.logo_url,
    w.category_id,
    w.country,
    w.languages,
    w.status,
    w.verified,
    w.likes_count,
    w.traffic_rank,
    w.traffic_sources,
    w.traffic_source,
    w.traffic_checked_at,
    w.traffic_visits_monthly,
    w.created_at,
    w.updated_at,
    w.is_down,
    w.last_checked_at,
    w.last_http_status,
    c.slug as category_slug,
    c.name_i18n as category_name,
    coalesce(
      (
        select array_agg(s.slug order by s.slug)
        from public.website_sections ws
        join public.sections s on s.id = ws.section_id
        where ws.website_id = w.id
      ),
      array[]::text[]
    ) as section_slugs,
    coalesce(
      (
        select array_agg(s.slug order by s.slug)
        from public.website_sections ws
        join public.sections s on s.id = ws.section_id
        where ws.website_id = w.id
      ),
      array[]::text[]
    ) as sections
  from public.websites w
  left join public.categories c on c.id = w.category_id
),
ranked as (
  select
    base.*,
    row_number() over (order by likes_count desc, created_at asc, name asc)::integer as position,
    coalesce(
      (
        select count(*)::integer
        from public.likes l
        where l.website_id = base.id
          and l.created_at >= now() - interval '7 days'
      ),
      0
    ) as likes_week,
    coalesce(
      (
        select count(*)::integer
        from public.likes l
        where l.website_id = base.id
          and l.created_at >= now() - interval '30 days'
      ),
      0
    ) as likes_month,
    coalesce(
      (
        select count(*)::integer
        from public.visits v
        where v.website_id = base.id
      ),
      0
    ) as visits_count,
    array_to_string(languages, ',') as language_sort,
    array_to_string(
      (
        select array_agg(s.slug order by s.slug)
        from public.website_sections ws
        join public.sections s on s.id = ws.section_id
        where ws.website_id = base.id
      ),
      ','
    ) as sections_sort,
    coalesce(description_i18n ->> 'es', description_i18n ->> 'en', '') as description_sort
  from base
)
select
  ranked.*,
  previous.position as previous_position,
  previous.position as position_7d,
  case
    when previous.position is null then null
    else previous.position - ranked.position
  end as position_change
from ranked
left join lateral (
  select rs.position
  from public.rank_snapshots rs
  where rs.website_id = ranked.id
    and rs.snapshot_date <= current_date - 7
  order by rs.snapshot_date desc
  limit 1
) previous on true;

comment on view public.ranking is 'Living ranking ordered by likes. traffic_rank is a free-list popularity mix (Tranco, Majestic, Umbrella, Radar, Open PageRank), informational only and never changing the position.';
grant select on public.ranking to anon, authenticated, service_role;
