-- Explicit table privileges. RLS still decides which rows/operations are allowed.
-- Without these grants PostgreSQL rejects before RLS policies are evaluated.

grant usage on schema public to anon, authenticated, service_role;

grant select on public.categories, public.sections to anon, authenticated;
grant select on public.websites to anon, authenticated;
grant select on public.website_sections to anon, authenticated;
grant select on public.ranking to anon, authenticated;
grant select on public.rank_snapshots to anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant insert, update, delete on public.websites to authenticated;
grant select, insert, update, delete on public.website_sections to authenticated;
grant select, insert, delete on public.likes to authenticated;
grant insert on public.visits to anon, authenticated;
grant select on public.visits to authenticated;
grant select, insert on public.moderation_log to authenticated;
grant select, insert, update, delete on public.embeddings to authenticated;
grant select, insert, update, delete on public.app_settings to authenticated;

grant select, insert, update, delete on public.agent_conversations to authenticated;
grant select, insert, update, delete on public.agent_messages to authenticated;

grant all privileges on public.profiles, public.categories, public.sections, public.websites, public.website_sections, public.likes, public.rank_snapshots, public.visits, public.moderation_log, public.embeddings, public.app_settings to service_role;
grant all privileges on public.agent_conversations, public.agent_messages to service_role;
grant select on public.ranking to service_role;

-- Keep sensitive helpers callable only where intended; functions have internal checks.
grant execute on function public.max_likes_per_user() to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.snapshot_rankings(date) to service_role;
grant execute on function public.get_rank_snapshots(uuid, integer) to anon, authenticated, service_role;
grant execute on function public.match_embeddings(vector, float, int) to anon, authenticated, service_role;
