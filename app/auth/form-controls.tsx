'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';

export function PasswordField({ signup }: { signup: boolean }) {
  const [visible, setVisible] = useState(false);

  return <div className="field">
    <label htmlFor="auth-password">Password</label>
    <div className="auth-password">
      <input id="auth-password" name="password" type={visible ? 'text' : 'password'}
        autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 10 : undefined}
        aria-describedby={signup ? 'auth-password-hint' : undefined} required />
      <button type="button" onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}>
        {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
      </button>
    </div>
    {signup && <small id="auth-password-hint">Use at least 10 characters.</small>}
  </div>;
}

export function AuthSubmit({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return <button className="primary auth-submit" type="submit" disabled={pending}>
    {pending ? 'Please wait…' : label}
    {!pending && <ArrowRight size={17} aria-hidden="true" />}
  </button>;
}
