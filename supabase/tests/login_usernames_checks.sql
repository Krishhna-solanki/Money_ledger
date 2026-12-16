begin;
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
('14000000-0000-0000-0000-000000000001','identifier-audit@example.invalid',now(),'{"money_khata_username":"Username_Audit_One"}'),
('14000000-0000-0000-0000-000000000002','unverified-audit@example.invalid',null,'{"money_khata_username":"username_audit_two"}'),
('14000000-0000-0000-0000-000000000003','existing-audit@example.invalid',now(),'{}');

do $$
begin
  begin
    insert into auth.users (id, email, raw_user_meta_data)
    values ('14000000-0000-0000-0000-000000000004','duplicate-audit@example.invalid','{"money_khata_username":"USERNAME_AUDIT_ONE"}');
    raise exception 'Duplicate username was accepted';
  exception when unique_violation then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform public.resolve_username_for_login('username_audit_one');
    raise exception 'Anonymous role could resolve an email';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
set local role service_role;
do $$
begin
  if public.resolve_username_for_login('Username_Audit_One') is distinct from 'identifier-audit@example.invalid' then
    raise exception 'Verified username did not resolve';
  end if;
  if public.resolve_username_for_login('username_audit_two') is not null then
    raise exception 'Unverified username resolved';
  end if;
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','14000000-0000-0000-0000-000000000003',true);
do $$
begin
  begin
    perform public.resolve_username_for_login('username_audit_one');
    raise exception 'Signed-in user could resolve another email';
  exception when insufficient_privilege then null;
  end;
  if public.get_my_login_username() is not null then raise exception 'Read another user''s username'; end if;
  if public.set_my_login_username(' Existing_Audit ') <> 'existing_audit' then raise exception 'Existing account could not set username'; end if;
  if public.get_my_login_username() <> 'existing_audit' then raise exception 'Could not read own username'; end if;
  begin
    perform public.set_my_login_username('different_name');
    raise exception 'Existing username was changed';
  exception when unique_violation then null;
  end;
end;
$$;
rollback;
