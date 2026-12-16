'use server';

import { createHash, randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/database.types';
import { normalizeUsername } from '@/lib/supabase/username';

type Role = Database['public']['Enums']['workspace_role'];
type InviteState = { message: string; code?: string };
const inviteRoles = new Set<string>(['manager', 'accountant', 'staff', 'viewer']);
const hashInvite = (code: string) => createHash('sha256').update(code).digest('hex');

async function rememberWorkspace(id: string) {
  (await cookies()).set('money-khata-workspace', id, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/',
  });
}

export async function switchWorkspace(data: FormData) {
  const id = data.get('workspace');
  if (typeof id !== 'string') redirect('/workspace/settings?status=switch-failed');
  const supabase = await createSupabaseServerClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims.sub) redirect('/auth');
  const { data: membership } = await supabase.from('workspace_members').select('workspace_id')
    .eq('workspace_id', id).eq('user_id', session.claims.sub).is('revoked_at', null).maybeSingle();
  if (!membership) redirect('/workspace/settings?status=switch-failed');
  await rememberWorkspace(membership.workspace_id);
  redirect('/ledger');
}

export async function saveProfile(data: FormData) {
  const name = data.get('name');
  if (typeof name !== 'string') redirect('/workspace/settings?status=profile-failed');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('save_profile', { profile_name: name });
  redirect(error ? '/workspace/settings?status=profile-failed' : '/workspace/settings?status=profile-saved');
}

export async function saveLoginUsername(data: FormData) {
  const username = normalizeUsername(data.get('username'));
  if (!username) redirect('/workspace/settings?status=username-failed');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('set_my_login_username', { p_username: username });
  redirect(error ? '/workspace/settings?status=username-failed' : '/workspace/settings?status=username-saved');
}

export async function createWorkspace(data: FormData) {
  const name = data.get('name');
  if (typeof name !== 'string') redirect('/workspace/settings?status=create-failed');
  const supabase = await createSupabaseServerClient();
  const { data: id, error } = await supabase.rpc('create_workspace', { workspace_name: name });
  if (error || !id) redirect('/workspace/settings?status=create-failed');
  await rememberWorkspace(id);
  redirect('/workspace/settings?id=' + id);
}

export async function acceptInvitation(data: FormData) {
  const code = data.get('code');
  const fromSettings = data.get('fromSettings') === '1';
  const failure = fromSettings ? '/workspace/settings?status=invite-failed' : '/workspace?status=invite-failed';
  if (typeof code !== 'string' || !/^[a-f0-9]{64}$/.test(code.trim())) {
    redirect(failure);
  }
  const supabase = await createSupabaseServerClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims.sub) redirect('/auth');
  const { data: profile, error: profileError } = await supabase.from('profiles')
    .select('id').eq('id', session.claims.sub).maybeSingle();
  if (profileError) redirect(failure);
  if (!profile) {
    const email = session.claims.email;
    const name = typeof email === 'string' ? email.split('@')[0].trim().slice(0, 150) : '';
    const { error } = await supabase.rpc('save_profile', { profile_name: name || 'Member' });
    if (error) redirect(failure);
  }
  const { data: id, error } = await supabase.rpc('accept_workspace_invitation', { invite_hash: hashInvite(code.trim()) });
  if (error || !id) redirect(failure);
  await rememberWorkspace(id);
  redirect(fromSettings ? '/workspace/settings?id=' + id : '/ledger');
}

export async function createInvitation(_: InviteState, data: FormData): Promise<InviteState> {
  const workspace = data.get('workspace');
  const role = data.get('role');
  const email = data.get('email');
  if (typeof workspace !== 'string' || typeof role !== 'string' || !inviteRoles.has(role) || typeof email !== 'string') {
    return { message: 'Select a workspace, email and role.' };
  }

  const code = randomBytes(32).toString('hex');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('create_workspace_invitation', {
    target_workspace: workspace,
    invite_email: email.trim(),
    invite_role: role as Role,
    invite_hash: hashInvite(code),
  });
  if (error) return { message: 'Could not create the invitation. Check the email and your workspace permissions.' };
  return { message: 'Share this code with the invited teammate. It expires in seven days.', code };
}
