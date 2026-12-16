import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { customerColumns, toCustomer } from '@/lib/supabase/customers';
import type { Customer } from '@/lib/finance';
import MoneyKhata from '../money-khata';

export default async function LedgerPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect('/auth');
  const userId = data.claims.sub;
  const [memberships, workspaces] = await Promise.all([
    supabase.from('workspace_members').select('workspace_id,role').eq('user_id', userId).is('revoked_at', null),
    supabase.from('workspaces').select('id,name').order('name').order('id'),
  ]);
  if (memberships.error || workspaces.error) {
    return <main className="content"><p role="alert">Workspace access could not be loaded. Refresh to try again.</p></main>;
  }
  const available = workspaces.data.filter(space => memberships.data.some(member => member.workspace_id === space.id));
  const selectedId = (await cookies()).get('money-khata-workspace')?.value;
  const workspace = available.find(space => space.id === selectedId) ?? available[0];
  if (!workspace) redirect('/workspace');
  const role = memberships.data.find(member => member.workspace_id === workspace.id)?.role;

  const customers: Customer[] = [];
  const pageSize = 500;
  let cursor: string | undefined;
  for (;;) {
    const query = supabase.from('customers').select(customerColumns)
      .eq('workspace_id', workspace.id).is('archived_at', null).order('id').limit(pageSize);
    const { data: rows, error } = await (cursor ? query.gt('id', cursor) : query);
    if (error) return <main className="content"><p role="alert">Customers could not be loaded. Refresh to try again.</p></main>;
    customers.push(...rows.map(toCustomer));
    if (rows.length < pageSize) break;
    cursor = rows.at(-1)?.id;
  }

  return <MoneyKhata key={userId + ':' + workspace.id} userId={userId}
    workspace={workspace} customers={customers} canWriteCustomers={!!role && role !== 'viewer'} />;
}
