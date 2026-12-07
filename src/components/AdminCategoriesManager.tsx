'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Category } from '@/lib/db/types';

export function AdminCategoriesManager({ initialCategories }: { initialCategories: Category[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('10');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function autoSlug(val: string) {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          slug: slug || autoSlug(name),
          description: description || null,
          sort_order: Number(sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create category.');
        return;
      }
      setCategories((prev) => [...prev, { ...data.category, project_count: 0 }]);
      setName('');
      setSlug('');
      setDescription('');
    } catch {
      setError('Network error creating category.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(cat: Category) {
    setError('');
    const res = await fetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not delete category.');
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      <div>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Portfolio Categories</h1>
        <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-2xs)' }}>
          Categories drive public portfolio tabs, filter counts, and archive URLs.
        </p>
      </div>

      <form onSubmit={handleCreate} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Create category</h2>
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="cat-name" className="field__label">Category name</label>
            <input
              id="cat-name"
              className="field__input"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slug) setSlug(autoSlug(e.target.value));
              }}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="cat-slug" className="field__label">URL slug</label>
            <input
              id="cat-slug"
              className="field__input"
              value={slug}
              onChange={(e) => setSlug(autoSlug(e.target.value))}
              required
            />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="cat-desc" className="field__label">Description</label>
            <input
              id="cat-desc"
              className="field__input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="cat-order" className="field__label">Sort order</label>
            <input
              id="cat-order"
              type="number"
              className="field__input"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </div>
        </div>
        {error && <p className="field__help field__help--error">{error}</p>}
        <div>
          <button type="submit" className="btn btn--primary btn--sm" disabled={busy}>
            {busy ? 'Saving…' : 'Add category'}
          </button>
        </div>
      </form>

      <div className="panel data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th>Projects</th>
              <th>Sort</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td style={{ fontWeight: 600 }}>{cat.name}</td>
                <td style={{ fontFamily: 'var(--font-outlier)', fontSize: 'var(--text-xs)' }}>{cat.slug}</td>
                <td className="num">{cat.project_count ?? 0}</td>
                <td className="num">{cat.sort_order}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => handleDelete(cat)}
                    disabled={(cat.project_count ?? 0) > 0}
                    title={(cat.project_count ?? 0) > 0 ? 'Reassign projects before deleting' : 'Delete category'}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
