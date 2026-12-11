-- Optional in-database daily scheduling. Vercel Cron also calls /api/cron/rank-snapshot.
-- Supabase projects with pg_cron enabled can run this block.

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    begin
      create extension if not exists pg_cron;
    exception when insufficient_privilege or undefined_file then
      raise notice 'pg_cron available but could not be enabled; use Vercel Cron.';
    end;

    if exists (select 1 from pg_extension where extname = 'pg_cron') then
      perform cron.unschedule(jobid)
      from cron.job
      where jobname in ('topchesswebsites-rank-snapshots', 'topchesswebsites-link-check');

      perform cron.schedule(
        'topchesswebsites-rank-snapshots',
        '15 3 * * *',
        'select public.snapshot_rankings(current_date);'
      );
    end if;
  end if;
end $$;
