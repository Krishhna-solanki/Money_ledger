import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { ArrowLeft, Building2, LogOut, UserRound, UserRoundPlus, Users } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { signOut } from '../../auth/actions';
import { acceptInvitation, createWorkspace, saveLoginUsername, saveProfile, switchWorkspace } from '../actions';
import InviteForm from '../invite-form';
import { ThemePreference, ThemeToggle } from '../../theme';

const messages: Record<string, string> = {
  'switch-failed': 'Could not switch workspace. Check your membership and try again.',
  'profile-saved': 'Profile saved.',
  'profile-failed': 'Could not save your profile.',
  'username-saved': 'Username saved. You can use it at sign-in.',
  'username-failed': 'Could not save the username. Choose an available username and verify your email.',
  'create-failed': 'Could not create a workspace. Try again.',
  'invite-failed': 'Invitation could not be accepted. Check the code and sign in with the invited email.',
  'sign-out-failed': 'Could not sign out. Try again.',
};

export default async function WorkspaceSettingsPage({ searchParams }: { searchParams: Promise<{ id?: string | string[]; status?: string | string[] }> }) {
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const id = claims?.claims.sub;
  if (!id) redirect('/auth');

  const [profile, memberships, workspaces, username] = await Promise.all([
    supabase.from('profiles').select('display_name').eq('id', id).maybeSingle(),
    supabase.from('workspace_members').select('workspace_id,role').eq('user_id', id).is('revoked_at', null),
    supabase.from('workspaces').select('id,name').order('name'),
    supabase.rpc('get_my_login_username'),
  ]);
  const params = await searchParams;
  const spaces = workspaces.data ?? [];
  const selectedId = params.id ?? (await cookies()).get('money-khata-workspace')?.value;
  const active = spaces.find(workspace => workspace.id === selectedId) ?? spaces[0];
  const role = memberships.data?.find(member => member.workspace_id === active?.id)?.role;
  const status = typeof params.status === 'string' && Object.hasOwn(messages, params.status) ? params.status : null;

  return <main className="content workspace-settings">
    <div className="workspace-toolbar">
      <Link className="text-button" href={active ? '/ledger' : '/workspace'}><ArrowLeft size={17} aria-hidden="true" /> {active ? 'Dashboard' : 'Workspace entry'}</Link>
      <div className="row-actions"><ThemeToggle />
        <form action={signOut}><button className="secondary" type="submit"><LogOut size={17} aria-hidden="true" /> Sign out</button></form>
      </div>
    </div>
    <header className="workspace-masthead">
      <span className="workspace-emblem"><Building2 size={25} aria-hidden="true" /></span>
      <div><h1>Workspace settings</h1>
        {active && <p>{active.name}{role && <span className="workspace-role">{role.replaceAll('_', ' ')}</span>}</p>}
      </div>
    </header>
    {status && <p className={status.endsWith('failed') ? 'auth-message auth-message-error' : 'auth-message'} role="status">{messages[status]}</p>}
    {(profile.error || memberships.error || workspaces.error) && <p className="auth-message auth-message-error" role="alert">Could not load some account details. Refresh the page to retry.</p>}
    <div className="settings-grid workspace-settings-grid">
      <section className="card"><h2><UserRound size={19} aria-hidden="true" /> Your profile</h2>
        <form action={saveProfile} className="form">
          <label className="field"><span>Display name</span><input name="name" defaultValue={profile.data?.display_name} maxLength={150} required /></label>
          <button className="primary" type="submit">Save profile</button>
        </form>
        {username.error ? <p role="alert">Could not load your username.</p> : username.data
          ? <p><strong>Sign-in username</strong> {username.data}</p>
          : <form action={saveLoginUsername} className="form">
            <label className="field"><span>Sign-in username</span>
              <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
                minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" required />
              <small>3–24 letters, numbers, or underscores.</small>
            </label>
            <button className="secondary" type="submit">Save username</button>
          </form>}
      </section>
      {profile.data && <>
        <section className="card"><h2><Building2 size={19} aria-hidden="true" /> Your workspaces</h2>
          {active ?
            <form action={switchWorkspace} className="form">
              <label className="field"><span>Switch workspace</span>
                <select name="workspace" defaultValue={active.id} key={active.id} required>
                  {spaces.map(space => <option key={space.id} value={space.id}>{space.name}</option>)}
                </select>
              </label>
              <button className="secondary" type="submit">Open workspace dashboard</button>
            </form> : <p className="muted">No workspaces yet.</p>}
          <form action={createWorkspace} className="form">
            <label className="field"><span>New workspace name</span><input name="name" maxLength={150} required /></label>
            <button className="primary" type="submit">Create workspace</button>
          </form>
        </section>
        <section className="card"><h2><Users size={19} aria-hidden="true" /> Join a workspace</h2>
          <form action={acceptInvitation} className="form"><input type="hidden" name="fromSettings" value="1" />
            <label className="field"><span>Invitation code</span><input name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} required /></label>
            <button className="primary" type="submit">Accept invitation</button>
          </form>
        </section>
        {active && role === 'business_owner' && <section className="card"><h2><UserRoundPlus size={19} aria-hidden="true" /> Invite a teammate</h2>
          <InviteForm key={active.id} workspace={active.id} />
        </section>}
      </>}
      <section className="card"><h2>Appearance</h2><ThemePreference /></section>
    </div>
  </main>;
}
