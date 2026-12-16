import { redirect } from 'next/navigation';
import { Wallet } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { updatePassword } from '../actions';
import { AuthSubmit } from '../form-controls';
import { ThemeToggle } from '../../theme';

export default async function UpdatePasswordPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect('/auth?status=link-failed');
  const { status } = await searchParams;

  return <main className="auth-shell auth-page"><section className="auth-card">
    <header className="auth-card-header"><div className="brand"><span><Wallet size={23} aria-hidden="true" /></span>Money Khata</div><ThemeToggle /></header>
    <div className="auth-heading"><h1>Set a new password</h1></div>
    {status && <p className="auth-message auth-message-error" role="alert">Use a matching password of at least 10 characters and try again.</p>}
    <form action={updatePassword} className="auth-form">
      <label className="field"><span>New password</span><input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
      <label className="field"><span>Confirm password</span><input name="confirm" type="password" autoComplete="new-password" minLength={10} required /></label>
      <AuthSubmit label="Update password" />
    </form>
  </section></main>;
}
