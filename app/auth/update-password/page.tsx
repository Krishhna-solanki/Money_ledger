import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { updatePassword } from '../actions';

export default async function UpdatePasswordPage({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect('/auth?status=link-failed');
  const { status } = await searchParams;

  return <main className="auth-shell"><section className="card narrow">
    <h1>Set a new password</h1>
    {status && <p role="alert">Use a matching password of at least 10 characters and try again.</p>}
    <form action={updatePassword} className="form">
      <label className="field"><span>New password</span><input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
      <label className="field"><span>Confirm password</span><input name="confirm" type="password" autoComplete="new-password" minLength={10} required /></label>
      <button className="primary" type="submit">Update password</button>
    </form>
  </section></main>;
}
