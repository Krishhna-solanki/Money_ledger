import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { acceptInvitation } from './actions';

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
      <div className="auth-heading">
        <h1 id="join-title">Join a workspace</h1>
        <p>{membership ? 'Continue to the workspace you already joined.' : 'Enter the invitation code from your workspace owner.'}</p>
      </div>
      {error && <p className="auth-message auth-message-error" role="alert">Could not check your workspace. Refresh to try again.</p>}
      {status === 'invite-failed' && <p className="auth-message auth-message-error" role="alert">Check the invitation code and sign in with the invited email.</p>}
      {membership ? <Link className="primary auth-submit" href="/ledger">Open my workspace</Link> : <form action={acceptInvitation} className="auth-form">
        <label className="field"><span>Invitation code</span>
          <input name="code" autoComplete="off" spellCheck={false} required />
        </label>
        <button className="primary auth-submit" type="submit">Join workspace</button>
      </form>}
      <nav className="auth-switch" aria-label="Workspace setup"><Link href="/workspace/settings">Workspace settings</Link></nav>
    </section>
  </main>;
}
