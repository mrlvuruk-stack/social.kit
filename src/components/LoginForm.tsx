'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function LoginForm({
  heading,
  subtitle,
  redirectTo,
}: {
  heading: string;
  subtitle: string;
  redirectTo: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign in failed.');
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel" style={{ maxWidth: 460, width: '100%', marginInline: 'auto' }} noValidate>
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{heading}</h1>
      <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-xs)', fontSize: 'var(--text-sm)' }}>
        {subtitle}
      </p>

      <div className="field" style={{ marginTop: 'var(--space-lg)' }}>
        <label htmlFor="login-email" className="field__label">Email address</label>
        <input
          id="login-email"
          type="email"
          className="field__input"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>

      <div className="field" style={{ marginTop: 'var(--space-md)' }}>
        <label htmlFor="login-password" className="field__label">Password</label>
        <input
          id="login-password"
          type="password"
          className="field__input"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      <p className={`field__help ${error ? 'field__help--error' : ''}`} aria-live="polite" style={{ marginTop: 'var(--space-xs)' }}>
        {error}
      </p>

      <button type="submit" className="btn btn--primary" style={{ width: '100%', marginTop: 'var(--space-md)' }} disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
