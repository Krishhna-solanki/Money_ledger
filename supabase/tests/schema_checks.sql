-- Run against an empty local database after applying the migrations.
-- All fixture rows are rolled back.
begin;

insert into auth.users (id) values
  ('10000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000003');
insert into public.profiles (id, display_name)
  select id, 'Schema test user' from auth.users
  where id in ('10000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003');
insert into public.workspaces (id, name, created_by) values
  ('20000000-0000-0000-0000-000000000001', 'First workspace', '10000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002', 'Second workspace', '10000000-0000-0000-0000-000000000003');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'business_owner'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'viewer'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003', 'business_owner');

insert into public.customers (id, workspace_id, created_by, name, mobile, visibility) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001', 'Shared customer', '0000', 'shared'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001', 'Private customer', '0000', 'private'),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000003', 'Other workspace customer', '0000', 'shared');

insert into public.loans (id, workspace_id, customer_id, created_by, direction, principal, start_date, due_date) values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'given', 50000, '2026-01-01', '2026-01-31'),
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'given', 75000, '2026-01-01', '2026-01-31');

insert into public.transactions
  (id, workspace_id, loan_id, created_by, kind, amount, effective_on, idempotency_key, visibility) values
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'repayment_received',
    5000, '2026-01-31', '60000000-0000-0000-0000-000000000001', 'private');
insert into public.payment_allocations (workspace_id, loan_id, transaction_id, component, amount) values
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001', 'principal', 5000);

do $$
begin
  begin
    update public.loans set customer_id = '30000000-0000-0000-0000-000000000003'
      where id = '40000000-0000-0000-0000-000000000001';
    raise exception 'A loan linked to a different workspace customer';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.payment_allocations set loan_id = '40000000-0000-0000-0000-000000000002';
    raise exception 'An allocation linked to a transaction from another loan';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.transactions (workspace_id, loan_id, created_by, kind, amount, effective_on, idempotency_key)
      select workspace_id, loan_id, created_by, kind, amount, effective_on, idempotency_key from public.transactions;
    raise exception 'Duplicate idempotency key was accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.loans set principal = 'NaN'::numeric;
    raise exception 'NaN money was accepted';
  exception when check_violation then null;
  end;
  begin
    update public.loans set due_date = start_date - 1;
    raise exception 'An invalid due date was accepted';
  exception when check_violation then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform 1 from public.customers;
    raise exception 'Anonymous role could read customers';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
do $$
begin
  if (select count(*) from public.customers) <> 1
    or (select count(*) from public.loans) <> 1
    or exists (select 1 from public.transactions)
    or exists (select 1 from public.payment_allocations) then
    raise exception 'Viewer isolation or parent visibility failed';
  end if;
  if exists (select 1 from public.workspaces where name = 'Second workspace') then
    raise exception 'Viewer could see a different workspace';
  end if;
  begin
    update public.workspace_members set role = 'business_owner';
    raise exception 'Viewer could change their role';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
do $$
begin
  if (select count(*) from public.customers) <> 2
    or (select count(*) from public.loans) <> 2
    or (select count(*) from public.transactions) <> 1
    or (select count(*) from public.payment_allocations) <> 1 then
    raise exception 'Record owner visibility failed';
  end if;
  begin
    delete from public.transactions;
    raise exception 'Authenticated user could delete posted transactions';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
do $$
begin
  if (select count(*) from public.customers) <> 1
    or exists (select 1 from public.loans)
    or exists (select 1 from public.transactions) then
    raise exception 'Second workspace could see first workspace records';
  end if;
end;
$$;
reset role;

update public.workspace_members set revoked_at = now()
  where user_id = '10000000-0000-0000-0000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
do $$
begin
  if exists (select 1 from public.workspaces) or exists (select 1 from public.customers) then
    raise exception 'Revoked member retained access';
  end if;
end;
$$;

rollback;
