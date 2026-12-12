'use server';

import { createHash, randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/database.types';

type Role = Database['public']['Enums']['workspace_role'];
type InviteState = { message: string; code?: string };
const inviteRoles = new Set<string>(['manager', 'accountant', 'staff', 'viewer']);
const hashInvite = (code: string) => createHash('sha256').update(code).digest('hex');

export async function saveProfile(data: FormData) {
  const name = data.get('name');
  if (typeof name !== 'string') redirect('/workspace?status=profile-failed');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc('save_profile', { profile_name: name });
  redirect(error ? '/workspace?status=profile-failed' : '/workspace?status=profile-saved');
}

export async function createWorkspace(data: FormData) {
  const name = data.get('name');
  if (typeof name !== 'string') redirect('/workspace?status=create-failed');
  const supabase = await createSupabaseServerClient();
  const { data: id, error } = await supabase.rpc('create_workspace', { workspace_name: name });
  redirect(error || !id ? '/workspace?status=create-failed' : '/workspace?id=' + id);
}

export async function acceptInvitation(data: FormData) {
  const code = data.get('code');
  if (typeof code !== 'string' || !/^[a-f0-9]{64}$/.test(code.trim())) {
    redirect('/workspace?status=invite-failed');
  }
  const supabase = await createSupabaseServerClient();
  const { data: id, error } = await supabase.rpc('accept_workspace_invitation', { invite_hash: hashInvite(code.trim()) });
  redirect(error || !id ? '/workspace?status=invite-failed' : '/workspace?id=' + id);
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
