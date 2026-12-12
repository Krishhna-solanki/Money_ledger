begin;

grant usage on schema ledger_private to authenticated;

create function ledger_private.current_workspace_role(target_workspace uuid)
returns public.workspace_role
language sql stable security definer set search_path = '' as $$
  select membership.role
  from public.workspace_members as membership
  where membership.workspace_id = target_workspace
    and membership.user_id = (select auth.uid())
    and membership.revoked_at is null;
$$;
revoke all on function ledger_private.current_workspace_role(uuid) from public, anon, authenticated;
grant execute on function ledger_private.current_workspace_role(uuid) to authenticated;

-- Phase 2 grants read access only. Mutations will use explicit policies or
-- narrow posting functions in the phases that implement those operations.
grant select on public.profiles, public.workspaces, public.workspace_members,
  public.workspace_settings, public.customers, public.loans, public.loan_terms,
  public.transactions, public.payment_allocations, public.interest_accruals,
  public.repayment_schedules, public.fund_allocations, public.reminders,
  public.notifications, public.notification_preferences, public.documents,
  public.audit_logs to authenticated;

create policy profile_self on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy workspace_member on public.workspaces for select to authenticated
  using (ledger_private.current_workspace_role(id) is not null);
create policy membership_self_or_management on public.workspace_members for select to authenticated
  using (
    revoked_at is null
    and ledger_private.current_workspace_role(workspace_id) is not null
    and (user_id = (select auth.uid())
      or ledger_private.current_workspace_role(workspace_id) in ('business_owner', 'manager'))
  );
create policy settings_member on public.workspace_settings for select to authenticated
  using (ledger_private.current_workspace_role(workspace_id) is not null);

create policy customer_visibility on public.customers for select to authenticated
  using (ledger_private.current_workspace_role(workspace_id) is not null
    and (visibility = 'shared' or created_by = (select auth.uid())));
create policy loan_visibility on public.loans for select to authenticated
  using (ledger_private.current_workspace_role(workspace_id) is not null
    and (visibility = 'shared' or created_by = (select auth.uid()))
    and exists (select 1 from public.customers as parent
      where parent.workspace_id = loans.workspace_id and parent.id = loans.customer_id));
create policy term_visible_loan on public.loan_terms for select to authenticated
  using (exists (select 1 from public.loans as parent
    where parent.workspace_id = loan_terms.workspace_id and parent.id = loan_terms.loan_id));
create policy transaction_visibility on public.transactions for select to authenticated
  using (ledger_private.current_workspace_role(workspace_id) is not null
    and (visibility = 'shared' or created_by = (select auth.uid()))
    and exists (select 1 from public.loans as parent
      where parent.workspace_id = transactions.workspace_id and parent.id = transactions.loan_id));
create policy allocation_visible_transaction on public.payment_allocations for select to authenticated
  using (exists (select 1 from public.transactions as parent
    where parent.workspace_id = payment_allocations.workspace_id
      and parent.loan_id = payment_allocations.loan_id and parent.id = payment_allocations.transaction_id));
create policy accrual_visible_loan_and_transaction on public.interest_accruals for select to authenticated
  using (exists (select 1 from public.loans as parent
      where parent.workspace_id = interest_accruals.workspace_id and parent.id = interest_accruals.loan_id)
    and (transaction_id is null or exists (select 1 from public.transactions as parent
      where parent.workspace_id = interest_accruals.workspace_id
        and parent.loan_id = interest_accruals.loan_id and parent.id = interest_accruals.transaction_id)));
create policy schedule_visible_loan on public.repayment_schedules for select to authenticated
  using (exists (select 1 from public.loans as parent
    where parent.workspace_id = repayment_schedules.workspace_id and parent.id = repayment_schedules.loan_id));
create policy funds_finance_roles on public.fund_allocations for select to authenticated
  using (ledger_private.current_workspace_role(workspace_id) in ('business_owner', 'manager', 'accountant')
    and exists (select 1 from public.loans as source
      where source.workspace_id = fund_allocations.workspace_id and source.id = fund_allocations.source_loan_id)
    and exists (select 1 from public.loans as destination
      where destination.workspace_id = fund_allocations.workspace_id and destination.id = fund_allocations.destination_loan_id));

create policy reminder_self on public.reminders for select to authenticated
  using (user_id = (select auth.uid())
    and ledger_private.current_workspace_role(workspace_id) is not null
    and (loan_id is null or exists (select 1 from public.loans as parent
      where parent.workspace_id = reminders.workspace_id and parent.id = reminders.loan_id)));
create policy notification_self on public.notifications for select to authenticated
  using (user_id = (select auth.uid())
    and ledger_private.current_workspace_role(workspace_id) is not null
    and (reminder_id is null or exists (select 1 from public.reminders as parent
      where parent.workspace_id = notifications.workspace_id and parent.id = notifications.reminder_id)));
create policy notification_preferences_self on public.notification_preferences for select to authenticated
  using (user_id = (select auth.uid()) and ledger_private.current_workspace_role(workspace_id) is not null);
create policy document_visibility on public.documents for select to authenticated
  using (ledger_private.current_workspace_role(workspace_id) is not null
    and (visibility = 'shared' or created_by = (select auth.uid()))
    and (customer_id is null or exists (select 1 from public.customers as parent
      where parent.workspace_id = documents.workspace_id and parent.id = documents.customer_id)));
create policy audit_management on public.audit_logs for select to authenticated
  using (ledger_private.current_workspace_role(workspace_id) in ('business_owner', 'manager'));

-- Invite hashes and device credentials are reserved for server workflows.

commit;
