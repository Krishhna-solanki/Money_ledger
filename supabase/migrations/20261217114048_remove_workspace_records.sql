alter table public.transactions add column voided_at timestamptz;

-- Serialize loan creation against customer archival.
create function ledger_private.require_unarchived_loan_customer()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform 1 from public.customers c
  where c.workspace_id = new.workspace_id and c.id = new.customer_id and c.archived_at is null
  for share;
  if not found then
    raise exception 'Customer is unavailable in this workspace' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger require_unarchived_customer before insert on public.loans
for each row execute function ledger_private.require_unarchived_loan_customer();

create function public.remove_workspace_record(p_workspace uuid, p_table text, p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null or not coalesce(ledger_private.current_workspace_role(p_workspace)
    in ('business_owner', 'manager', 'accountant', 'staff'), false) then
    raise exception 'Workspace record access denied' using errcode = '42501';
  end if;

  case p_table
    when 'customers' then
      perform 1 from public.customers
      where workspace_id = p_workspace and id = p_id and created_by = actor for update;
      if not found then return 'unavailable'; end if;

      if exists (select 1 from public.loans where workspace_id = p_workspace
        and customer_id = p_id and status <> 'cancelled') then
        return 'linked_records';
      end if;
      update public.customers set archived_at = now()
      where workspace_id = p_workspace and id = p_id and archived_at is null;

    when 'loans' then
      perform 1 from public.loans
      where workspace_id = p_workspace and id = p_id and created_by = actor for update;
      if not found then return 'unavailable'; end if;

      if exists (select 1 from public.transactions where workspace_id = p_workspace and loan_id = p_id
        and kind not in ('money_given', 'money_taken') and voided_at is null) then
        return 'linked_records';
      end if;
      update public.loans set status = 'cancelled'
      where workspace_id = p_workspace and id = p_id and status <> 'cancelled';

    when 'payments' then
      update public.transactions set voided_at = coalesce(voided_at, now())
      where workspace_id = p_workspace and id = p_id and created_by = actor
        and kind in ('repayment_received', 'repayment_paid');
      if not found then return 'unavailable'; end if;

    else
      raise exception 'Unknown record type' using errcode = '22023';
  end case;
  return 'removed';
end;
$$;

revoke all on function public.remove_workspace_record(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.remove_workspace_record(uuid, text, uuid) to authenticated;
