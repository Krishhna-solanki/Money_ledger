create function public.record_workspace_loan(
  p_workspace uuid, p_id uuid, p_customer uuid, p_direction public.loan_direction,
  p_amount text, p_rate text, p_period public.interest_period, p_method public.interest_method,
  p_start date, p_due date, p_notes text, p_visibility public.record_visibility
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  inserted_id uuid;
begin
  if actor is null or coalesce(ledger_private.current_workspace_role(p_workspace) = 'viewer', true)
    or not exists (
      select 1 from public.customers c where c.workspace_id = p_workspace and c.id = p_customer
      and c.archived_at is null and (c.visibility = 'shared' or c.created_by = actor)
    ) then
    raise exception 'Customer is unavailable in this workspace' using errcode = '42501';
  end if;
  if p_amount is null or p_amount !~ '^[0-9]{1,14}([.][0-9]{1,2})?$'
    or p_rate is null or p_rate !~ '^[0-9]{1,4}([.][0-9]{1,4})?$'
    or p_id is null or p_start is null or p_due is null
    or p_start > (now() at time zone 'Asia/Kolkata')::date or p_due < p_start
    or length(coalesce(p_notes, '')) > 3000 then
    raise exception 'Check the loan amount, rate and dates' using errcode = '22023';
  end if;
  if p_amount::numeric <= 0 or p_rate::numeric > 1000 then
    raise exception 'Check the loan amount and rate' using errcode = '22023';
  end if;

  insert into public.loans (id, workspace_id, customer_id, created_by, direction, principal, start_date, due_date, notes, visibility)
  values (p_id, p_workspace, p_customer, actor, p_direction, p_amount::numeric, p_start, p_due, coalesce(p_notes, ''), p_visibility)
  on conflict (id) do nothing
  returning id into inserted_id;
  if inserted_id is null then
    if exists (
      select 1 from public.loans l join public.loan_terms t
        on t.workspace_id = l.workspace_id and t.loan_id = l.id and t.version = 1
      where l.id = p_id and l.workspace_id = p_workspace and l.customer_id = p_customer and l.created_by = actor
        and l.direction = p_direction and l.principal = p_amount::numeric and l.start_date = p_start and l.due_date = p_due
        and l.notes = coalesce(p_notes, '') and l.visibility = p_visibility
        and t.rate = p_rate::numeric and t.period = p_period and t.method = p_method
    ) then return p_id; end if;
    raise exception 'Loan request already used' using errcode = '23505';
  end if;

  insert into public.loan_terms (workspace_id, loan_id, version, effective_on, rate, period, method)
  values (p_workspace, p_id, 1, p_start, p_rate::numeric, p_period, p_method);
  insert into public.transactions (workspace_id, loan_id, created_by, kind, amount, effective_on, idempotency_key, visibility)
  values (p_workspace, p_id, actor,
    case when p_direction = 'given' then 'money_given'::public.transaction_kind else 'money_taken'::public.transaction_kind end,
    p_amount::numeric, p_start, p_id, p_visibility);
  return p_id;
end;
$$;

create function public.record_workspace_payment(
  p_workspace uuid, p_id uuid, p_loan uuid, p_component text, p_amount text,
  p_paid_on date, p_method public.payment_method, p_visibility public.record_visibility
) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  loan public.loans%rowtype;
  posted_at timestamptz;
begin
  if actor is null or coalesce(ledger_private.current_workspace_role(p_workspace) = 'viewer', true) then
    raise exception 'Payment access denied' using errcode = '42501';
  end if;
  select l.* into loan from public.loans l join public.customers c
    on c.workspace_id = l.workspace_id and c.id = l.customer_id
    where l.workspace_id = p_workspace and l.id = p_loan and l.status = 'active'
    and (l.visibility = 'shared' or l.created_by = actor)
    and (c.visibility = 'shared' or c.created_by = actor)
    for update of l;
  if not found then
    raise exception 'Loan is unavailable in this workspace' using errcode = '42501';
  end if;
  if p_amount is null or p_amount !~ '^[0-9]{1,14}([.][0-9]{1,2})?$'
    or p_component is null or p_component not in ('principal', 'interest')
    or p_paid_on is null or p_paid_on < loan.start_date or p_paid_on > (now() at time zone 'Asia/Kolkata')::date
    or p_method is null or p_id is null then
    raise exception 'Check the payment amount, type and date' using errcode = '22023';
  end if;
  if p_amount::numeric <= 0 then
    raise exception 'Payment must be positive' using errcode = '22023';
  end if;

  insert into public.transactions (id, workspace_id, loan_id, created_by, kind, amount, effective_on, method, idempotency_key, visibility)
  values (p_id, p_workspace, p_loan, actor,
    case when loan.direction = 'given' then 'repayment_received'::public.transaction_kind else 'repayment_paid'::public.transaction_kind end,
    p_amount::numeric, p_paid_on, p_method, p_id, p_visibility)
  on conflict (workspace_id, idempotency_key) do nothing
  returning created_at into posted_at;

  if posted_at is null then
    select t.created_at into posted_at from public.transactions t join public.payment_allocations a
      on a.workspace_id = t.workspace_id and a.loan_id = t.loan_id and a.transaction_id = t.id
      where t.workspace_id = p_workspace and t.id = p_id and t.loan_id = p_loan and t.created_by = actor
      and t.kind in ('repayment_received', 'repayment_paid') and t.amount = p_amount::numeric
      and t.effective_on = p_paid_on and t.method = p_method and t.visibility = p_visibility
      and a.component = p_component;
    if posted_at is null then raise exception 'Payment request already used' using errcode = '23505'; end if;
    return posted_at;
  end if;

  insert into public.payment_allocations (workspace_id, loan_id, transaction_id, component, amount)
  values (p_workspace, p_loan, p_id, p_component, p_amount::numeric);
  return posted_at;
end;
$$;

revoke all on function public.record_workspace_loan(uuid, uuid, uuid, public.loan_direction, text, text,
  public.interest_period, public.interest_method, date, date, text, public.record_visibility),
  public.record_workspace_payment(uuid, uuid, uuid, text, text, date, public.payment_method, public.record_visibility)
  from public, anon, authenticated;
grant execute on function public.record_workspace_loan(uuid, uuid, uuid, public.loan_direction, text, text,
  public.interest_period, public.interest_method, date, date, text, public.record_visibility),
  public.record_workspace_payment(uuid, uuid, uuid, text, text, date, public.payment_method, public.record_visibility)
  to authenticated;

grant update (visibility) on public.loans, public.transactions to authenticated;
create policy loan_update_visibility on public.loans for update to authenticated
  using (created_by = (select auth.uid()) and ledger_private.current_workspace_role(workspace_id) in ('business_owner', 'manager', 'accountant', 'staff'))
  with check (created_by = (select auth.uid()) and ledger_private.current_workspace_role(workspace_id) in ('business_owner', 'manager', 'accountant', 'staff'));
create policy payment_update_visibility on public.transactions for update to authenticated
  using (kind in ('repayment_received', 'repayment_paid') and created_by = (select auth.uid())
    and ledger_private.current_workspace_role(workspace_id) in ('business_owner', 'manager', 'accountant', 'staff'))
  with check (kind in ('repayment_received', 'repayment_paid') and created_by = (select auth.uid())
    and ledger_private.current_workspace_role(workspace_id) in ('business_owner', 'manager', 'accountant', 'staff'));
