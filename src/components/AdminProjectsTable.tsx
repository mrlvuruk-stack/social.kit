'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Lock, Plus, Star, Trash2 } from 'lucide-react';
import type { Project, ProjectStatus, ProjectVisibility } from '@/lib/db/types';

export function AdminProjectsTable({ initialProjects }: { initialProjects: Project[] }) {
  const [projects, setProjects] = useState(initialProjects);
  const [filterStatus, setFilterStatus] = useState<'ALL' | ProjectStatus>('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const visible = projects.filter((p) => {
    if (filterStatus !== 'ALL' && p.status !== filterStatus) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.client_name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function patchControl(
    id: string,
    patch: { status?: ProjectStatus; visibility?: ProjectVisibility; is_featured?: boolean }
  ) {
    setBusyId(id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update publishing control.');
        return;
      }
      setProjects((prev) => prev.map((p) => (p.id === id ? data.project : p)));
    } catch {
      setErrorMsg('Network error updating project.');
    } finally {
      setBusyId(null);
    }
  }

  async function removeProject(p: Project) {
    if (!window.confirm(`Delete "${p.title}" permanently? This removes its gallery mapping and permissions.`)) {
      return;
    }
    setBusyId(p.id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/projects/${p.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setErrorMsg(data.error || 'Failed to delete project.');
        return;
      }
      setProjects((prev) => prev.filter((item) => item.id !== p.id));
    } catch {
      setErrorMsg('Network error deleting project.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Projects and Publishing Controls</h1>
          <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-2xs)' }}>
            Manage lifecycle status (Draft, Published, Archived) and client visibility rules.
          </p>
        </div>
        <Link href="/admin/projects/new" className="btn btn--accent btn--sm">
          <Plus size={15} />
          <span>New project</span>
        </Link>
      </div>

      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
          {(['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              className={`chip ${filterStatus === st ? 'is-active' : ''}`}
              onClick={() => setFilterStatus(st)}
            >
              {st === 'ALL' ? 'All' : st[0] + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <input
          type="search"
          aria-label="Filter projects"
          className="field__input"
          style={{ maxWidth: 280, minHeight: 40 }}
          placeholder="Filter by title, client, or slug"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {errorMsg && (
        <p className="field__help field__help--error" role="alert">
          {errorMsg}
        </p>
      )}

      <div className="panel data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Project</th>
              <th>Category</th>
              <th>Status</th>
              <th>Visibility</th>
              <th>Featured</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{p.title}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                    {p.client_name} · <span style={{ fontFamily: 'var(--font-outlier)' }}>/portfolio/{p.slug}</span>
                  </div>
                </td>
                <td>{p.category_name}</td>
                <td>
                  <select
                    aria-label={`Status for ${p.title}`}
                    className="field__select"
                    style={{ width: 'auto', minWidth: 120, minHeight: 34, paddingInline: 'var(--space-sm)', fontSize: 'var(--text-xs)' }}
                    value={p.status}
                    disabled={busyId === p.id}
                    onChange={(e) => patchControl(p.id, { status: e.target.value as ProjectStatus })}
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className={`badge ${p.visibility === 'CLIENT_RESTRICTED' ? 'badge--restricted' : 'badge--published'}`}
                    style={{ cursor: 'pointer' }}
                    disabled={busyId === p.id}
                    onClick={() =>
                      patchControl(p.id, {
                        visibility: p.visibility === 'PUBLIC' ? 'CLIENT_RESTRICTED' : 'PUBLIC',
                      })
                    }
                    title="Click to toggle public vs client-restricted access"
                  >
                    {p.visibility === 'CLIENT_RESTRICTED' ? (
                      <>
                        <Lock size={11} style={{ marginRight: 5 }} />
                        Client Restricted
                      </>
                    ) : (
                      'Public'
                    )}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    aria-pressed={p.is_featured}
                    disabled={busyId === p.id}
                    onClick={() => patchControl(p.id, { is_featured: !p.is_featured })}
                    title="Toggle featured placement"
                  >
                    <Star
                      size={14}
                      fill={p.is_featured ? 'currentColor' : 'none'}
                      style={{ color: p.is_featured ? 'var(--color-accent)' : 'var(--color-muted)' }}
                    />
                  </button>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 'var(--space-xs)', alignItems: 'center' }}>
                    <Link href={`/admin/projects/${p.id}`} className="btn btn--quiet btn--sm">
                      Edit
                    </Link>
                    <Link
                      href={`/portfolio/${p.slug}`}
                      className="btn btn--quiet btn--sm"
                      title="Preview case study"
                      aria-label={`Preview ${p.title}`}
                    >
                      <ExternalLink size={13} />
                    </Link>
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      aria-label={`Delete ${p.title}`}
                      disabled={busyId === p.id}
                      onClick={() => removeProject(p)}
                      style={{ color: 'var(--color-error)' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
