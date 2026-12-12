-- Anti-abuse: votes only from accounts with a confirmed email.
-- Unconfirmed throwaway accounts cannot like even if they bypass the app.

create or replace function public.check_like_identity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from auth.users u
    where u.id = new.user_id
      and (u.email_confirmed_at is not null or u.confirmed_at is not null)
  ) then
    raise exception 'EMAIL_NOT_CONFIRMED'
      using errcode = 'check_violation',
            hint = 'Confirm your email before voting.';
  end if;
  return new;
end;
$$;

drop trigger if exists likes_check_identity on public.likes;
create trigger likes_check_identity
before insert on public.likes
for each row execute function public.check_like_identity();
