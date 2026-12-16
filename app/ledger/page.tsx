import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import MoneyKhata from '../money-khata';

export default async function LedgerPage() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect('/auth');
  const { data: membership } = await supabase.from('workspace_members')
    .select('workspace_id').eq('user_id', data.claims.sub).is('revoked_at', null).limit(1).maybeSingle();
  if (!membership) redirect('/workspace');
  return <MoneyKhata />;
}
