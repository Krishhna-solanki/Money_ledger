import Link from 'next/link';
import { sendPasswordReset, signIn, signUp } from './actions';

const messages: Record<string, string> = {
  invalid: 'Check your email and password.',
  'login-failed': 'Sign-in failed. Check your credentials and verify your email.',
  'signup-failed': 'Unable to register. Check your email or try again later.',
  'check-email': 'Check your inbox for a confirmation link.',
  'check-reset': 'If the account can receive a reset email, a link will be sent.',
  'link-failed': 'This email link is invalid or has expired. Request another link.',
};

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string | string[]; status?: string | string[] }> }) {
  const { mode, status } = await searchParams;
  const signup = mode === 'signup';
  const reset = mode === 'reset';
  const label = signup ? 'Create account' : reset ? 'Send reset link' : 'Sign in';

  return <main className="auth-shell">
    <section className="card narrow">
      <h1>Money Khata</h1>
      <h2>{label}</h2>
      {typeof status === 'string' && messages[status] && <p role="status">{messages[status]}</p>}
      <form action={signup ? signUp : reset ? sendPasswordReset : signIn} className="form">
        <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        {!reset && <label className="field"><span>Password</span>
          <input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 10 : undefined} required />
        </label>}
        <button className="primary" type="submit">{label}</button>
      </form>
      <nav className="buttons" aria-label="Account">
        {!signup && !reset ? <><Link href="/auth?mode=signup">Create account</Link><Link href="/auth?mode=reset">Forgot password</Link></> : <Link href="/auth">Back to sign in</Link>}
        <Link href="/">Open demo</Link>
      </nav>
    </section>
  </main>;
}
