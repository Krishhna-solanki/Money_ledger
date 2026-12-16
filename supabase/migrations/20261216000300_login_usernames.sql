create table ledger_private.login_usernames (
  username text primary key check (username ~ '^[a-z0-9_]{3,24}$'),
  user_id uuid not null unique references auth.users(id) on delete cascade
);
alter table ledger_private.login_usernames enable row level security;

revoke all on table ledger_private.login_usernames from public, anon, authenticated;

create function ledger_private.register_signup_username()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  requested text := lower(btrim(new.raw_user_meta_data ->> 'money_khata_username'));
begin
  if requested is not null then
    insert into ledger_private.login_usernames (username, user_id) values (requested, new.id);
  end if;
  return new;
end;
$$;
revoke all on function ledger_private.register_signup_username() from public, anon, authenticated;
create trigger register_signup_username after insert on auth.users
for each row execute function ledger_private.register_signup_username();

create function public.get_my_login_username()
returns text language sql stable security definer set search_path = '' as $$
  select username from ledger_private.login_usernames where user_id = (select auth.uid());
$$;

create function public.set_my_login_username(p_username text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  requested text := lower(btrim(p_username));
begin
  if not exists (select 1 from auth.users where id = actor and email_confirmed_at is not null and email is not null) then
    raise exception 'A verified email account is required' using errcode = '42501';
  end if;
  if requested is null or requested !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'Invalid username' using errcode = '22023';
  end if;
  insert into ledger_private.login_usernames (username, user_id) values (requested, actor)
    on conflict (user_id) do nothing;
  if not exists (select 1 from ledger_private.login_usernames where user_id = actor and username = requested) then
    raise exception 'A username is already assigned' using errcode = '23505';
  end if;
  return requested;
end;
$$;

create function public.resolve_username_for_login(p_username text)
returns text language sql stable security definer set search_path = '' as $$
  select u.email from ledger_private.login_usernames l join auth.users u on u.id = l.user_id
  where l.username = lower(btrim(p_username)) and u.email_confirmed_at is not null;
$$;

revoke all on function public.get_my_login_username(), public.set_my_login_username(text)
  from public, anon, authenticated;
grant execute on function public.get_my_login_username(), public.set_my_login_username(text) to authenticated;
revoke all on function public.resolve_username_for_login(text) from public, anon, authenticated;
grant execute on function public.resolve_username_for_login(text) to service_role;
