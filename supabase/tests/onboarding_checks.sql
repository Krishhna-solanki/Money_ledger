begin;

insert into auth.users (id, email, email_confirmed_at) values
  ('10000000-0000-0000-0000-000000000011', 'owner@example.invalid', now()),
  ('10000000-0000-0000-0000-000000000012', 'staff@example.invalid', now()),
  ('10000000-0000-0000-0000-000000000013', 'other@example.invalid', now());

set local role anon;
do $$
begin
  begin
    perform public.save_profile('Anonymous');
    raise exception 'Anonymous user could invoke onboarding';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000011', true);
select public.save_profile('Owner');
select set_config('ledger_test.workspace', public.create_workspace('First workspace')::text, true);
select public.create_workspace_invitation(
  current_setting('ledger_test.workspace')::uuid, 'STAFF@example.invalid', 'staff', repeat('a', 64)
);

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000013', true);
select public.save_profile('Other owner');
select public.create_workspace('Second workspace');
do $$
begin
  if (select count(*) from public.workspaces) <> 1 then raise exception 'Workspace isolation failed'; end if;
  begin
    perform public.accept_workspace_invitation(repeat('a', 64));
    raise exception 'An invitation was accepted by another email';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000012', true);
select public.save_profile('Staff');
select public.accept_workspace_invitation(repeat('a', 64));
do $$
begin
  if (select count(*) from public.workspaces) <> 1
    or (select role from public.workspace_members) <> 'staff' then
    raise exception 'Invited membership or workspace isolation failed';
  end if;
  begin
    perform public.accept_workspace_invitation(repeat('a', 64));
    raise exception 'Invitation could be reused';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_workspace_invitation(
      current_setting('ledger_test.workspace')::uuid, 'another@example.invalid', 'manager', repeat('b', 64)
    );
    raise exception 'Staff could create an invitation';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
