begin;

insert into auth.users (id) values
  ('11000000-0000-0000-0000-000000000001'),
  ('11000000-0000-0000-0000-000000000002');
insert into public.profiles (id, display_name)
  select id, 'Customer test' from auth.users where id in
    ('11000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000002');

insert into public.workspaces (id, name, created_by) values
  ('21000000-0000-0000-0000-000000000001', 'Customer test A', '11000000-0000-0000-0000-000000000001'),
  ('21000000-0000-0000-0000-000000000002', 'Customer test B', '11000000-0000-0000-0000-000000000002');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('21000000-0000-0000-0000-000000000001', '11000000-0000-0000-0000-000000000001', 'staff'),
  ('21000000-0000-0000-0000-000000000002', '11000000-0000-0000-0000-000000000002', 'viewer');

set local role authenticated;
select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000001', true);
insert into public.customers (id, workspace_id, created_by, name, mobile, visibility) values
  ('31000000-0000-0000-0000-000000000001', '21000000-0000-0000-0000-000000000001',
   auth.uid(), 'Test customer', '0000', 'private');

do $$
begin
  update public.customers set name = 'Edited test customer', visibility = 'shared'
    where id = '31000000-0000-0000-0000-000000000001';
  if not exists (select 1 from public.customers where id = '31000000-0000-0000-0000-000000000001'
    and name = 'Edited test customer' and visibility = 'shared') then
    raise exception 'Customer update was not saved';
  end if;
  begin
    insert into public.customers (workspace_id, created_by, name, mobile) values
      ('21000000-0000-0000-0000-000000000002', auth.uid(), 'Cross-workspace customer', '0000');
    raise exception 'Customer insert crossed workspaces';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.customers set workspace_id = '21000000-0000-0000-0000-000000000002'
      where id = '31000000-0000-0000-0000-000000000001';
    raise exception 'Customer could be moved through ordinary update';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '11000000-0000-0000-0000-000000000002', true);
do $$
begin
  if exists (select 1 from public.customers where id = '31000000-0000-0000-0000-000000000001') then
    raise exception 'Viewer can read a customer across workspaces';
  end if;
  begin
    insert into public.customers (workspace_id, created_by, name, mobile) values
      ('21000000-0000-0000-0000-000000000002', auth.uid(), 'Viewer customer', '0000');
    raise exception 'Viewer could add a customer';
  exception when insufficient_privilege then null;
  end;
end;
$$;

rollback;
