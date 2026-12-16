grant insert (id, workspace_id, created_by, name, mobile, address, notes, visibility)
  on public.customers to authenticated;
grant update (name, mobile, address, notes, visibility)
  on public.customers to authenticated;

create policy customer_insert_member on public.customers
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and ledger_private.current_workspace_role(workspace_id)
      in ('business_owner', 'manager', 'accountant', 'staff')
  );

create policy customer_update_author on public.customers
  for update to authenticated
  using (
    created_by = (select auth.uid())
    and archived_at is null
    and ledger_private.current_workspace_role(workspace_id)
      in ('business_owner', 'manager', 'accountant', 'staff')
  )
  with check (
    created_by = (select auth.uid())
    and archived_at is null
    and ledger_private.current_workspace_role(workspace_id)
      in ('business_owner', 'manager', 'accountant', 'staff')
  );
