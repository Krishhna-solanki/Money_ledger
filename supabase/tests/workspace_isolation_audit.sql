begin;

insert into auth.users (id) values
  ('13000000-0000-0000-0000-000000000001'),
  ('13000000-0000-0000-0000-000000000002');
insert into public.profiles (id, display_name)
select id, 'Isolation audit' from auth.users where id in
  ('13000000-0000-0000-0000-000000000001','13000000-0000-0000-0000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub', '13000000-0000-0000-0000-000000000001', true);
select set_config('ledger_test.audit_a', public.create_workspace('Isolation audit A')::text, true);
insert into public.customers (id, workspace_id, created_by, name, mobile)
values ('33000000-0000-0000-0000-000000000001', current_setting('ledger_test.audit_a')::uuid,
  auth.uid(), 'Audit A customer', '0000');
select public.record_workspace_loan(current_setting('ledger_test.audit_a')::uuid,
  '43000000-0000-0000-0000-000000000001', '33000000-0000-0000-0000-000000000001',
  'given', '1000', '0', 'monthly', 'simple', '2026-01-01', '2026-02-01', '', 'shared');
select public.record_workspace_payment(current_setting('ledger_test.audit_a')::uuid,
  '53000000-0000-0000-0000-000000000001', '43000000-0000-0000-0000-000000000001',
  'principal', '100', '2026-01-10', 'cash', 'shared');

select set_config('request.jwt.claim.sub', '13000000-0000-0000-0000-000000000002', true);
select set_config('ledger_test.audit_b', public.create_workspace('Isolation audit B')::text, true);
do $$
declare
  foreign_space uuid := current_setting('ledger_test.audit_a')::uuid;
  own_space uuid := current_setting('ledger_test.audit_b')::uuid;
begin
  if not exists (select 1 from public.workspaces where id = own_space)
    or exists (select 1 from public.workspaces where id = foreign_space)
    or exists (select 1 from public.workspace_members where workspace_id = foreign_space)
    or exists (select 1 from public.customers where workspace_id = foreign_space)
    or exists (select 1 from public.loans where workspace_id = foreign_space)
    or exists (select 1 from public.loan_terms where workspace_id = foreign_space)
    or exists (select 1 from public.transactions where workspace_id = foreign_space)
    or exists (select 1 from public.payment_allocations where workspace_id = foreign_space) then
    raise exception 'Workspace owner accessed records outside their workspace';
  end if;
  update public.customers set name = 'Unexpected edit' where workspace_id = foreign_space;
  if found then raise exception 'Cross-workspace customer edit succeeded'; end if;
  update public.loans set visibility = 'private' where workspace_id = foreign_space;
  if found then raise exception 'Cross-workspace loan edit succeeded'; end if;
  update public.transactions set visibility = 'private' where workspace_id = foreign_space;
  if found then raise exception 'Cross-workspace payment edit succeeded'; end if;
  begin
    insert into public.customers (workspace_id, created_by, name, mobile)
      values (foreign_space, auth.uid(), 'Unauthorized customer', '0000');
    raise exception 'Cross-workspace customer insert succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_workspace_loan(foreign_space, gen_random_uuid(),
      '33000000-0000-0000-0000-000000000001', 'given', '10', '0', 'monthly', 'simple',
      '2026-01-01', '2026-02-01', '', 'shared');
    raise exception 'Cross-workspace loan insert succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_workspace_payment(foreign_space, gen_random_uuid(),
      '43000000-0000-0000-0000-000000000001', 'principal', '1', '2026-01-10', 'cash', 'shared');
    raise exception 'Cross-workspace payment insert succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_workspace_invitation(foreign_space, 'audit@example.invalid', 'viewer', repeat('d', 64));
    raise exception 'Cross-workspace invite creation succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
update public.workspace_members set revoked_at = now()
where workspace_id = current_setting('ledger_test.audit_a')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub', '13000000-0000-0000-0000-000000000001', true);
do $$
begin
  if exists (select 1 from public.workspaces where id = current_setting('ledger_test.audit_a')::uuid)
    or exists (select 1 from public.transactions where workspace_id = current_setting('ledger_test.audit_a')::uuid) then
    raise exception 'Revoked membership retained ledger access';
  end if;
end;
$$;

rollback;
