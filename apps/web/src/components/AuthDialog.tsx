import { useState, type FormEvent } from 'react';
import { loginBodySchema, registerBodySchema } from '@kd/shared';
import { login, register } from '../app/auth';
import { ApiError } from '../api';
import { Modal } from './Modal';

interface Props {
  onClose: () => void;
}

type Mode = 'login' | 'register';

export function AuthDialog({ onClose }: Props) {
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = (mode === 'login' ? loginBodySchema : registerBodySchema).safeParse(form);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue ? `${String(issue.path[0] ?? 'Form')}: ${issue.message}` : 'Invalid form');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') await login(loginBodySchema.parse(form));
      else await register(registerBodySchema.parse(form));
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={mode === 'login' ? 'Sign in' : 'Create account'} onClose={onClose}>
      <form className="form" onSubmit={onSubmit} noValidate>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required autoFocus />
        </label>
        {mode === 'register' && (
          <label>
            Username
            <input name="username" autoComplete="username" minLength={3} maxLength={20} required />
          </label>
        )}
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={mode === 'register' ? 8 : 1}
            required
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError(null);
          }}
        >
          {mode === 'login' ? 'No account yet? Create one' : 'Already have an account? Sign in'}
        </button>
      </form>
    </Modal>
  );
}
