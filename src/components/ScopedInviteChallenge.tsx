'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';

export function ScopedInviteChallenge({
  token,
  projectTitle,
  accessLabel,
  requiresPasscode,
}: {
  token: string;
  projectTitle: string;
  accessLabel: string;
  requiresPasscode: boolean;
}) {
  const router = useRouter();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function unlock(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/access/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not unlock case study.');
        return;
      }
      router.push(`/portfolio/${data.slug}`);
      router.refresh();
    } catch {
      setError('Network error while unlocking access.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={unlock} className="panel" style={{ maxWidth: 520, marginInline: 'auto' }} noValidate>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)', color: 'var(--color-accent)', marginBottom: 'var(--space-md)' }}>
        <KeyRound size={18} />
        <span style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>Scoped client access</span>
      </div>
      <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{projectTitle}</h1>
      <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-xs)' }}>
        Access grant: {accessLabel}
      </p>

      {requiresPasscode && (
        <div className="field" style={{ marginTop: 'var(--space-lg)' }}>
          <label htmlFor="invite-passcode" className="field__label">
            Access passcode (required)
          </label>
          <input
            id="invite-passcode"
            type="password"
            className="field__input"
            placeholder="Enter passcode"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            required
          />
        </div>
      )}

      <p className={`field__help ${error ? 'field__help--error' : ''}`} aria-live="polite" style={{ marginTop: 'var(--space-xs)' }}>
        {error}
      </p>

      <button type="submit" className="btn btn--accent" style={{ marginTop: 'var(--space-md)' }} disabled={busy}>
        {busy ? 'Unlocking…' : 'Unlock case study'}
      </button>
    </form>
  );
}
