import Link from 'next/link';
import { Wallet } from 'lucide-react';
import { sendPasswordReset, signIn, signUp } from './actions';
import { AuthSubmit, PasswordField } from './form-controls';
import { InstallApp } from '../install-app';
import { ThemeToggle } from '../theme';

const messages: Record<string, string> = {
  invalid: 'Check your sign-in details and password.',
  'invalid-username': 'Use 3–24 letters, numbers, or underscores for your username.',
  'login-failed': 'Sign-in failed. Check your credentials and verify your email.',
  'signup-failed': 'Could not create the account. Check your email or try a different username.',
  'check-email': 'Check your inbox for a confirmation link.',
  'check-reset': 'If the account can receive a reset email, a link will be sent.',
  'link-failed': 'This email link is invalid or has expired. Request another link.',
};

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string | string[]; status?: string | string[] }> }) {
  const { mode, status } = await searchParams;
  const signup = mode === 'signup';
  const reset = mode === 'reset';
  const label = signup ? 'Create account' : reset ? 'Send reset link' : 'Sign in';
  const message = typeof status === 'string' && Object.hasOwn(messages, status) ? messages[status] : null;
  const informative = status === 'check-email' || status === 'check-reset';

  return <main className="auth-shell auth-page">
    <section className="auth-card" aria-labelledby="auth-title">
      <header className="auth-card-header"><div className="brand"><span><Wallet size={23} aria-hidden="true" /></span>Money Khata</div><ThemeToggle /></header>
      <div className="auth-heading">
        <h1 id="auth-title">{reset ? 'Reset your password' : signup ? 'Create your account' : 'Sign in to your workspace'}</h1>
        {(reset || signup) && <p>{reset ? 'Enter your email to receive a reset link.' : 'Verify your email to get started.'}</p>}
      </div>
      {message && <p className={informative ? 'auth-message' : 'auth-message auth-message-error'}
        role={informative ? 'status' : 'alert'}>{message}</p>}
      <form action={signup ? signUp : reset ? sendPasswordReset : signIn} className="auth-form">
        {signup && <label className="field"><span>Username</span>
          <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
            minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" aria-describedby="username-rules" required />
          <small id="username-rules">3–24 letters, numbers, or underscores.</small>
        </label>}
        {signup || reset ? <label className="field"><span>Email address</span>
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label> : <label className="field"><span>Username or email</span>
          <input name="identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required />
        </label>}
        {!reset && <PasswordField signup={signup} />}
        {!signup && !reset && <Link className="auth-recovery" href="/auth?mode=reset">Forgot password?</Link>}
        <AuthSubmit label={label} />
      </form>
      <nav className="auth-switch" aria-label="Account">
        {reset ? <Link href="/auth">Back to sign in</Link> : signup
          ? <>Already have an account? <Link href="/auth">Sign in</Link></>
          : <>New to Money Khata? <Link href="/auth?mode=signup">Create account</Link></>}
      </nav>
      <InstallApp />
    </section>
  </main>;
}
