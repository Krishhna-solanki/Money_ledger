import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { loadWorkspaceLedger } from '@/lib/supabase/workspace-ledger';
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

  try {
    const ledger = await loadWorkspaceLedger(supabase, workspace.id);
    return <MoneyKhata key={userId + ':' + workspace.id} userId={userId}
      workspace={workspace} ledger={ledger} canWrite={!!role && role !== 'viewer'} />;
  } catch {
    return <main className="content"><p role="alert">Workspace records could not be loaded. Refresh to try again.</p></main>;
  }
}
