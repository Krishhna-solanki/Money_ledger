begin;
insert into auth.users (id) values ('12000000-0000-0000-0000-000000000001'), ('12000000-0000-0000-0000-000000000002');
insert into public.profiles (id, display_name)
select id, 'Ledger test' from auth.users where id in ('12000000-0000-0000-0000-000000000001','12000000-0000-0000-0000-000000000002');
insert into public.workspaces (id, name, created_by) values
('22000000-0000-0000-0000-000000000001','Ledger test A','12000000-0000-0000-0000-000000000001'),
('22000000-0000-0000-0000-000000000002','Ledger test B','12000000-0000-0000-0000-000000000002');
insert into public.workspace_members (workspace_id,user_id,role) values
('22000000-0000-0000-0000-000000000001','12000000-0000-0000-0000-000000000001','staff'),
('22000000-0000-0000-0000-000000000002','12000000-0000-0000-0000-000000000001','staff'),
('22000000-0000-0000-0000-000000000002','12000000-0000-0000-0000-000000000002','viewer');
insert into public.customers (id,workspace_id,created_by,name,mobile) values
('32000000-0000-0000-0000-000000000001','22000000-0000-0000-0000-000000000001','12000000-0000-0000-0000-000000000001','Customer A','0000'),
('32000000-0000-0000-0000-000000000002','22000000-0000-0000-0000-000000000002','12000000-0000-0000-0000-000000000001','Customer B','0000');

set local role authenticated;
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000001',true);
do $$
declare
  a uuid := '22000000-0000-0000-0000-000000000001';
  b uuid := '22000000-0000-0000-0000-000000000002';
  customer_a uuid := '32000000-0000-0000-0000-000000000001';
  customer_b uuid := '32000000-0000-0000-0000-000000000002';
  loan_a uuid := '42000000-0000-0000-0000-000000000001';
  loan_b uuid := '42000000-0000-0000-0000-000000000002';
  payment_a uuid := '52000000-0000-0000-0000-000000000001';
  payment_b uuid := '52000000-0000-0000-0000-000000000002';
  posted_at timestamptz;
begin
  perform public.record_workspace_loan(a,loan_a,customer_a,'given','12000.05','2.125','monthly','simple','2026-01-01','2026-03-01','','shared');
  perform public.record_workspace_loan(a,loan_a,customer_a,'given','12000.05','2.125','monthly','simple','2026-01-01','2026-03-01','','shared');
  perform public.record_workspace_loan(b,loan_b,customer_b,'taken','5000','0','monthly','simple','2026-01-01','2026-03-01','','shared');
  posted_at := public.record_workspace_payment(a,payment_a,loan_a,'principal','120.05','2026-02-01','upi','shared');
  if posted_at is distinct from public.record_workspace_payment(a,payment_a,loan_a,'principal','120.05','2026-02-01','upi','shared') then
    raise exception 'Payment retry changed the posted timestamp';
  end if;
  perform public.record_workspace_payment(b,payment_b,loan_b,'interest','5.90','2026-02-01','cash','shared');
  if (select count(*) from public.loan_terms where workspace_id = a and loan_id = loan_a and rate = 2.125) <> 1
    or (select count(*) from public.transactions where workspace_id = a and loan_id = loan_a and kind = 'money_given' and amount = 12000.05) <> 1
    or (select count(*) from public.payment_allocations where workspace_id = a and transaction_id = payment_a and amount = 120.05) <> 1
    or (select count(*) from public.transactions where workspace_id = b and id = payment_b and kind = 'repayment_paid') <> 1 then
    raise exception 'The loan or payment did not persist exactly once';
  end if;
  begin
    perform public.record_workspace_loan(b,gen_random_uuid(),customer_a,'given','10','0','monthly','simple','2026-01-01','2026-03-01','','shared');
    raise exception 'Foreign workspace customer was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_workspace_payment(b,gen_random_uuid(),loan_a,'principal','1','2026-02-01','cash','shared');
    raise exception 'Foreign workspace loan was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.record_workspace_payment(a,payment_a,loan_a,'principal','200','2026-02-01','upi','shared');
    raise exception 'Changed payment reused a request ID';
  exception when unique_violation then null;
  end;
  update public.transactions set visibility = 'private' where id = payment_b;
  if (select visibility from public.transactions where id = payment_b) <> 'private' then
    raise exception 'Payment visibility update was not saved';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000002',true);
do $$
begin
  if exists (select 1 from public.loans where id = '42000000-0000-0000-0000-000000000001')
    or exists (select 1 from public.transactions where id in ('52000000-0000-0000-0000-000000000001','52000000-0000-0000-0000-000000000002'))
    or exists (select 1 from public.payment_allocations where loan_id in ('42000000-0000-0000-0000-000000000001','42000000-0000-0000-0000-000000000002')) then
    raise exception 'Foreign or private ledger records leaked';
  end if;
  begin
    perform public.record_workspace_payment('22000000-0000-0000-0000-000000000002',gen_random_uuid(),
      '42000000-0000-0000-0000-000000000002','principal','1','2026-02-01','cash','shared');
    raise exception 'A viewer was allowed to post a payment';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
