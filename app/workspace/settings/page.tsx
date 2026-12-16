import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { signOut } from '../../auth/actions';
import { acceptInvitation, createWorkspace, saveProfile } from '../actions';
import InviteForm from '../invite-form';

const messages: Record<string, string> = {
  'profile-saved': 'Profile saved.',
  'profile-failed': 'Could not save your profile.',
  'create-failed': 'Could not create a workspace. Try again.',
  'invite-failed': 'Invitation could not be accepted. Check the code and sign in with the invited email.',
  'sign-out-failed': 'Could not sign out. Try again.',
};

export default async function WorkspaceSettingsPage({ searchParams }: { searchParams: Promise<{ id?: string | string[]; status?: string | string[] }> }) {
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims.sub;
  if (!id) redirect('/auth');

  const [profile, memberships, workspaces] = await Promise.all([
    supabase.from('profiles').select('display_name').eq('id', id).maybeSingle(),
    supabase.from('workspace_members').select('workspace_id,role').eq('user_id', id).is('revoked_at', null),
    supabase.from('workspaces').select('id,name').order('name'),
  ]);
  const params = await searchParams;
  const spaces = workspaces.data ?? [];
  const active = spaces.find(workspace => workspace.id === params.id) ?? spaces[0];
  const role = memberships.data?.find(member => member.workspace_id === active?.id)?.role;

  return <main className="content">
    <header className="section-head"><h1>Workspace settings</h1><div className="buttons">
      <Link href="/ledger">Back to dashboard</Link>
      <form action={signOut}><button className="secondary" type="submit">Sign out</button></form>
    </div></header>
    {typeof params.status === 'string' && messages[params.status] && <p role="status">{messages[params.status]}</p>}
    {(profile.error || memberships.error || workspaces.error) && <p role="alert">Could not load some account details. Refresh the page to retry.</p>}
    <div className="settings-grid">
      <section className="card"><h2>Your profile</h2>
        <form action={saveProfile} className="form">
          <label className="field"><span>Display name</span><input name="name" defaultValue={profile.data?.display_name} maxLength={150} required /></label>
          <button className="primary" type="submit">Save profile</button>
        </form>
      </section>
      {profile.data && <>
        <section className="card"><h2>Your workspaces</h2>
          {active ? <><p>{active.name} · {role?.replaceAll('_', ' ')}</p>
            <nav aria-label="Switch workspace" className="buttons">{spaces.map(space =>
              <Link key={space.id} href={'/workspace/settings?id=' + space.id} aria-current={space.id === active.id ? 'page' : undefined}>{space.name}</Link>
            )}</nav></> : <p>No workspaces yet.</p>}
          <form action={createWorkspace} className="form">
            <label className="field"><span>New workspace name</span><input name="name" maxLength={150} required /></label>
            <button className="primary" type="submit">Create workspace</button>
          </form>
        </section>
        <section className="card"><h2>Join a workspace</h2>
          <form action={acceptInvitation} className="form"><input type="hidden" name="fromSettings" value="1" />
            <label className="field"><span>Invitation code</span><input name="code" autoComplete="off" required /></label>
            <button className="primary" type="submit">Accept invitation</button>
          </form>
        </section>
        {active && role === 'business_owner' && <section className="card"><h2>Invite a teammate</h2>
          <InviteForm key={active.id} workspace={active.id} />
        </section>}
      </>}
    </div>
  </main>;
}
