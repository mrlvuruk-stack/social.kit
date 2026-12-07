'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

export function RestrictedGate({ slug }: { slug: string }) {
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
        setError(data.error || 'Authentication failed.');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error while authenticating.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main-content" className="section">
      <div className="container" style={{ maxWidth: 560 }}>
        <div className="panel">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)', color: 'var(--color-accent)', marginBottom: 'var(--space-md)' }}>
            <Lock size={18} />
            <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>Client-restricted case study</span>
          </div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
            Authorized access required
          </h1>
          <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-sm)' }}>
            This case study is governed by client confidentiality controls. Sign in with an authorized client account or open the scoped invite URL provided by SOLVARK.
          </p>

          <form onSubmit={onSubmit} style={{ marginTop: 'var(--space-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }} noValidate>
            <div className="field">
              <label htmlFor="gate-email" className="field__label">Client email</label>
              <input
                id="gate-email"
                type="email"
                className="field__input"
                placeholder="stakeholder@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="gate-pw" className="field__label">Password</label>
              <input
                id="gate-pw"
                type="password"
                className="field__input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <p className={`field__help ${error ? 'field__help--error' : ''}`} aria-live="polite">
              {error}
            </p>

            <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="submit" className="btn btn--primary" disabled={busy}>
                {busy ? 'Verifying…' : 'Sign in to view case study'}
              </button>
              <Link href="/portfolio" className="btn btn--quiet">
                Return to public work
              </Link>
            </div>
          </form>

          <p style={{ marginTop: 'var(--space-lg)', fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
            Requested resource slug: <code style={{ fontFamily: 'var(--font-outlier)' }}>{slug}</code>
          </p>
        </div>
      </div>
    </main>
  );
}
