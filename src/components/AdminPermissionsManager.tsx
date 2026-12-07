'use client';

import { useState } from 'react';
import { Copy, ShieldOff } from 'lucide-react';
import type { ClientPermission, Project, SafeUser } from '@/lib/db/types';

export function AdminPermissionsManager({
  projects,
  initialClients,
  initialPermissions,
}: {
  projects: Project[];
  initialClients: SafeUser[];
  initialPermissions: ClientPermission[];
}) {
  const [clients, setClients] = useState(initialClients);
  const [permissions, setPermissions] = useState(initialPermissions);

  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cCompany, setCCompany] = useState('');
  const [cPass, setCPass] = useState('');
  const [cMsg, setCMsg] = useState('');

  const restrictedFirst = projects.find((p) => p.visibility === 'CLIENT_RESTRICTED') || projects[0];
  const [projectId, setProjectId] = useState(restrictedFirst?.id || '');
  const [mode, setMode] = useState<'SCOPED_LINK' | 'CLIENT_USER'>('SCOPED_LINK');
  const [userId, setUserId] = useState(clients[0]?.id || '');
  const [label, setLabel] = useState('');
  const [passcode, setPasscode] = useState('');
  const [expiresDays, setExpiresDays] = useState('30');
  const [canDownload, setCanDownload] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [gErr, setGErr] = useState('');
  const [renderTimeMs] = useState(() => Date.now());

  async function handleCreateClient(e: React.FormEvent) {
    e.preventDefault();
    setCMsg('');
    const res = await fetch('/api/admin/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cName,
        email: cEmail,
        company: cCompany || null,
        password: cPass,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCMsg(data.error || 'Could not create client account.');
      return;
    }
    setClients((prev) => [data.client, ...prev]);
    setUserId(data.client.id);
    setCName('');
    setCEmail('');
    setCCompany('');
    setCPass('');
    setCMsg(`Created client account: ${data.client.email}`);
  }

  async function handleGrant(e: React.FormEvent) {
    e.preventDefault();
    setGErr('');
    setGeneratedLink(null);
    setCopied(false);

    const res = await fetch('/api/admin/permissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: projectId,
        mode,
        user_id: mode === 'CLIENT_USER' ? userId : null,
        access_label: label,
        passcode: mode === 'SCOPED_LINK' && passcode.trim() ? passcode.trim() : null,
        can_download: canDownload,
        expires_in_days: expiresDays ? Number(expiresDays) : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setGErr(data.error || 'Could not create permission.');
      return;
    }
    setPermissions((prev) => [data.permission, ...prev]);
    setLabel('');
    setPasscode('');
    if (data.rawToken && typeof window !== 'undefined') {
      setGeneratedLink(`${window.location.origin}/access/${data.rawToken}`);
    }
  }

  async function handleRevoke(id: string) {
    const res = await fetch(`/api/admin/permissions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPermissions((prev) =>
        prev.map((p) => (p.id === id ? { ...p, revoked_at: new Date().toISOString() } : p))
      );
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      <div>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Client Permission Management</h1>
        <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-2xs)' }}>
          Assign client accounts or issue time-bound, passcode-protected access links for restricted case studies.
        </p>
      </div>

      <div className="form-grid-2">
        <form onSubmit={handleGrant} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Grant project permission</h2>

          <div className="field">
            <label htmlFor="perm-project" className="field__label">Target project</label>
            <select id="perm-project" className="field__select" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.visibility === 'CLIENT_RESTRICTED' ? 'Restricted' : 'Public'})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="perm-mode" className="field__label">Access mechanism</label>
            <select id="perm-mode" className="field__select" value={mode} onChange={(e) => setMode(e.target.value as 'SCOPED_LINK' | 'CLIENT_USER')}>
              <option value="SCOPED_LINK">Scoped invite link (token + optional passcode)</option>
              <option value="CLIENT_USER">Authenticated client account</option>
            </select>
          </div>

          {mode === 'CLIENT_USER' && (
            <div className="field">
              <label htmlFor="perm-user" className="field__label">Client user</label>
              <select id="perm-user" className="field__select" value={userId} onChange={(e) => setUserId(e.target.value)}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                ))}
              </select>
            </div>
          )}

          <div className="field">
            <label htmlFor="perm-label" className="field__label">Access label</label>
            <input
              id="perm-label"
              className="field__input"
              placeholder="Series C Legal Review"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
            />
          </div>

          <div className="form-grid-2">
            {mode === 'SCOPED_LINK' && (
              <div className="field">
                <label htmlFor="perm-pass" className="field__label">Passcode (optional)</label>
                <input
                  id="perm-pass"
                  className="field__input"
                  placeholder="Min 4 chars"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="perm-exp" className="field__label">Expires in (days)</label>
              <input
                id="perm-exp"
                type="number"
                className="field__input"
                value={expiresDays}
                onChange={(e) => setExpiresDays(e.target.value)}
              />
            </div>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 'var(--text-sm)' }}>
            <input type="checkbox" checked={canDownload} onChange={(e) => setCanDownload(e.target.checked)} />
            <span>Allow asset download</span>
          </label>

          {gErr && <p className="field__help field__help--error">{gErr}</p>}

          <button type="submit" className="btn btn--accent btn--sm">
            Issue access grant
          </button>

          {generatedLink && (
            <div className="panel" style={{ background: 'var(--color-paper-3)', borderColor: 'var(--color-accent)' }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-accent)', fontWeight: 600 }}>
                One-time invite URL (copy now; stored hashed)
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-xs)', alignItems: 'center', marginTop: 'var(--space-xs)' }}>
                <input className="field__input" style={{ minHeight: 36, fontFamily: 'var(--font-outlier)', fontSize: 'var(--text-xs)' }} readOnly value={generatedLink} />
                <button
                  type="button"
                  className="btn btn--quiet btn--sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(generatedLink);
                    setCopied(true);
                  }}
                >
                  <Copy size={13} />
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}
        </form>

        <form onSubmit={handleCreateClient} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Create client account</h2>
          <div className="field">
            <label htmlFor="cu-name" className="field__label">Stakeholder name</label>
            <input id="cu-name" className="field__input" value={cName} onChange={(e) => setCName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="cu-email" className="field__label">Email</label>
            <input id="cu-email" type="email" className="field__input" value={cEmail} onChange={(e) => setCEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="cu-comp" className="field__label">Company</label>
            <input id="cu-comp" className="field__input" value={cCompany} onChange={(e) => setCCompany(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="cu-pass" className="field__label">Initial password (min 8 chars)</label>
            <input id="cu-pass" type="password" className="field__input" value={cPass} onChange={(e) => setCPass(e.target.value)} required />
          </div>
          {cMsg && <p className="field__help field__help--success">{cMsg}</p>}
          <button type="submit" className="btn btn--primary btn--sm">
            Provision client account
          </button>
        </form>
      </div>

      <div className="panel data-table-wrap">
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--space-md)' }}>
          Issued access permissions
        </h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Label &amp; Type</th>
              <th>Project</th>
              <th>Status</th>
              <th>Accesses</th>
              <th>Expires</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {permissions.map((perm) => {
              const expired = Boolean(perm.expires_at && new Date(perm.expires_at + 'Z').getTime() < renderTimeMs);
              const active = !perm.revoked_at && !expired;
              return (
                <tr key={perm.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{perm.access_label}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                      {perm.user_email ? `Account: ${perm.user_email}` : `Scoped Link${perm.has_passcode ? ' (Passcode)' : ''}`}
                    </div>
                  </td>
                  <td>{perm.project_title}</td>
                  <td>
                    <span className={`badge ${active ? 'badge--published' : 'badge--danger'}`}>
                      {perm.revoked_at ? 'Revoked' : expired ? 'Expired' : 'Active'}
                    </span>
                  </td>
                  <td className="num">{perm.access_count}</td>
                  <td className="num" style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                    {perm.expires_at || 'No expiry'}
                  </td>
                  <td>
                    {active && (
                      <button
                        type="button"
                        className="btn btn--quiet btn--sm"
                        onClick={() => handleRevoke(perm.id)}
                        style={{ color: 'var(--color-error)' }}
                      >
                        <ShieldOff size={13} />
                        <span>Revoke</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
