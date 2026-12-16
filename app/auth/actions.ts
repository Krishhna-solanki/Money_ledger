'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase/server';

function authOrigin() {
  const defaultUrl = process.env.NODE_ENV === 'development'
    ? 'http://localhost:3000'
    : 'https://money-khata.netlify.app';
  return new URL(process.env.MONEY_KHATA_SITE_URL?.trim() || defaultUrl).origin;
}

function emailFrom(data: FormData) {
  const value = data.get('email');
  return typeof value === 'string' ? value.trim() : '';
}

export async function signIn(data: FormData) {
  const password = data.get('password');
  if (typeof password !== 'string' || !password) redirect('/auth?status=invalid');
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email: emailFrom(data), password });
  if (error) redirect('/auth?status=login-failed');
  redirect('/workspace');
}

export async function signUp(data: FormData) {
  const password = data.get('password');
  if (typeof password !== 'string' || password.length < 10) redirect('/auth?mode=signup&status=invalid');
  (await cookies()).delete('money-khata-recovery');
  const supabase = await createSupabaseServerClient();
  const { data: result, error } = await supabase.auth.signUp({
    email: emailFrom(data),
    password,
    options: { emailRedirectTo: new URL('/auth/confirm', authOrigin()).href },
  });
  if (error) redirect('/auth?mode=signup&status=signup-failed');
  redirect(result.session ? '/workspace' : '/auth?status=check-email');
}

export async function sendPasswordReset(data: FormData) {
  const origin = authOrigin();
  (await cookies()).set('money-khata-recovery', '1', {
    httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https:'), path: '/', maxAge: 3600,
  });
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(emailFrom(data), {
    redirectTo: new URL('/auth/confirm?flow=recovery', origin).href,
  });
  redirect('/auth?status=check-reset');
}

export async function updatePassword(data: FormData) {
  const password = data.get('password');
  if (typeof password !== 'string' || password.length < 10 || password !== data.get('confirm')) {
    redirect('/auth/update-password?status=invalid');
  }
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) redirect('/auth?status=link-failed');
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect('/auth/update-password?status=failed');
  redirect('/workspace');
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) redirect('/workspace/settings?status=sign-out-failed');
  (await cookies()).delete('money-khata-workspace');
  redirect('/auth');
}
