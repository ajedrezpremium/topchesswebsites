create or replace function public.promote_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.owner_id is not null then
    update public.profiles
    set role = 'owner'
    where id = new.owner_id
      and role = 'user';
  end if;
  return new;
end;
$$;

drop trigger if exists websites_promote_owner on public.websites;
create trigger websites_promote_owner
after insert on public.websites
for each row execute function public.promote_owner();
