import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Settings, Wallet } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { acceptInvitation } from './actions';
import { AuthSubmit } from '../auth/form-controls';
import { ThemeToggle } from '../theme';

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims.sub;
  if (!id) redirect('/auth');

  const { data: membership, error } = await supabase.from('workspace_members')
    .select('workspace_id').eq('user_id', id).is('revoked_at', null).limit(1).maybeSingle();
  const { status } = await searchParams;
  return <main className="auth-shell auth-page">
    <section className="auth-card" aria-labelledby="join-title">
      <header className="auth-card-header"><div className="brand"><span><Wallet size={23} aria-hidden="true" /></span>Money Khata</div><ThemeToggle /></header>
      <div className="auth-heading">
        <h1 id="join-title">Join a workspace</h1>
        <p>{membership ? 'Continue to the workspace you already joined.' : 'Enter the invitation code from your workspace owner.'}</p>
      </div>
      {error && <p className="auth-message auth-message-error" role="alert">Could not check your workspace. Refresh to try again.</p>}
      {status === 'invite-failed' && <p className="auth-message auth-message-error" role="alert">Check the invitation code and sign in with the invited email.</p>}
      {membership ? <Link className="primary auth-submit" href="/ledger">Open my workspace <ArrowRight size={17} aria-hidden="true" /></Link> : <form action={acceptInvitation} className="auth-form">
        <label className="field"><span>Invitation code</span>
          <input name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} required />
        </label>
        <AuthSubmit label="Join workspace" />
      </form>}
      <nav className="auth-switch" aria-label="Workspace setup"><Link className="workspace-settings-link" href="/workspace/settings"><Settings size={16} aria-hidden="true" /> Workspace settings</Link></nav>
    </section>
  </main>;
}
