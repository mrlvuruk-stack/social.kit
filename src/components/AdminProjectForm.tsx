'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import type { Category, MediaAsset, Project, ProjectMetric, ProjectStatus, ProjectVisibility } from '@/lib/db/types';

interface GalleryDraft {
  media_id: string;
  caption: string;
  media_type: 'IMAGE' | 'VIDEO';
  aspect_ratio: '4/5' | '16/10' | '1/1' | '16/9';
  alt_text: string;
}

export function AdminProjectForm({
  categories,
  mediaLibrary,
  initialProject,
}: {
  categories: Category[];
  mediaLibrary: MediaAsset[];
  initialProject?: Project;
}) {
  const router = useRouter();
  const isEdit = Boolean(initialProject);

  const [title, setTitle] = useState(initialProject?.title || '');
  const [slug, setSlug] = useState(initialProject?.slug || '');
  const [clientName, setClientName] = useState(initialProject?.client_name || '');
  const [industry, setIndustry] = useState(initialProject?.industry || '');
  const [year, setYear] = useState(String(initialProject?.year || new Date().getFullYear()));
  const [categoryId, setCategoryId] = useState(initialProject?.category_id || categories[0]?.id || '');
  const [status, setStatus] = useState<ProjectStatus>(initialProject?.status || 'DRAFT');
  const [visibility, setVisibility] = useState<ProjectVisibility>(initialProject?.visibility || 'PUBLIC');
  const [isFeatured, setIsFeatured] = useState(initialProject?.is_featured ?? false);
  const [displayOrder, setDisplayOrder] = useState(String(initialProject?.display_order ?? 10));
  const [summary, setSummary] = useState(initialProject?.summary || '');
  const [challenge, setChallenge] = useState(initialProject?.challenge || '');
  const [solution, setSolution] = useState(initialProject?.solution || '');
  const [deliverablesText, setDeliverablesText] = useState((initialProject?.deliverables || []).join(', '));
  const [techStackText, setTechStackText] = useState((initialProject?.tech_stack || []).join(', '));
  const [tagsText, setTagsText] = useState((initialProject?.tags || []).join(', '));
  const [metrics, setMetrics] = useState<ProjectMetric[]>(initialProject?.metrics || []);
  const [liveUrl, setLiveUrl] = useState(initialProject?.live_url || '');
  const [seoTitle, setSeoTitle] = useState(initialProject?.seo_title || '');
  const [seoDesc, setSeoDesc] = useState(initialProject?.seo_description || '');

  const [assets, setAssets] = useState<MediaAsset[]>(mediaLibrary);
  const [coverImageId, setCoverImageId] = useState(initialProject?.cover_image_id || '');
  const [gallery, setGallery] = useState<GalleryDraft[]>(
    (initialProject?.gallery || []).map((g) => ({
      media_id: g.media_id,
      caption: g.caption || '',
      media_type: g.media_type,
      aspect_ratio: (g.aspect_ratio as GalleryDraft['aspect_ratio']) || '4/5',
      alt_text: g.alt_text,
    }))
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function makeSlug(val: string) {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('alt_text', title ? `${title} artifact` : file.name);
      fd.append('is_restricted', String(visibility === 'CLIENT_RESTRICTED' || status !== 'PUBLISHED'));
      const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Media upload failed.');
        return;
      }
      const asset = data.asset as MediaAsset;
      setAssets((prev) => [asset, ...prev]);
      if (!coverImageId) setCoverImageId(asset.id);
      setGallery((prev) => [
        ...prev,
        {
          media_id: asset.id,
          caption: '',
          media_type: asset.mime_type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
          aspect_ratio: '4/5',
          alt_text: asset.alt_text,
        },
      ]);
    } catch {
      setError('Upload failed due to network error.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function moveGallery(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= gallery.length) return;
    const copy = [...gallery];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setGallery(copy);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const splitList = (raw: string) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const payload = {
      title,
      slug: slug || makeSlug(title),
      client_name: clientName,
      industry,
      year: Number(year) || new Date().getFullYear(),
      summary,
      challenge,
      solution,
      deliverables: splitList(deliverablesText),
      tech_stack: splitList(techStackText),
      metrics: metrics.filter((m) => m.label.trim() && m.value.trim()),
      live_url: liveUrl.trim() || null,
      repo_url: null,
      cover_image_id: coverImageId || gallery[0]?.media_id || null,
      category_id: categoryId,
      tags: splitList(tagsText),
      is_featured: isFeatured,
      display_order: Number(displayOrder) || 0,
      status,
      visibility,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDesc.trim() || null,
      gallery: gallery.map((g, idx) => ({
        media_id: g.media_id,
        caption: g.caption || null,
        media_type: g.media_type,
        aspect_ratio: g.aspect_ratio,
        sort_order: idx,
      })),
    };

    try {
      const url = isEdit ? `/api/admin/projects/${initialProject!.id}` : '/api/admin/projects';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save project.');
        return;
      }
      router.push('/admin/projects');
      router.refresh();
    } catch {
      setError('Network error saving project.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>
            {isEdit ? `Edit: ${initialProject?.title}` : 'Create Case Study'}
          </h1>
          <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-2xs)' }}>
            Configure content, media artifacts, publishing state, and SEO metadata.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
          <Link href="/admin/projects" className="btn btn--quiet btn--sm">
            Cancel
          </Link>
          <button type="submit" className="btn btn--accent btn--sm" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </div>

      {error && (
        <div className="panel" style={{ borderColor: 'var(--color-error)' }}>
          <p className="field__help field__help--error" role="alert">{error}</p>
        </div>
      )}

      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Identity and Publishing Controls</h2>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-title" className="field__label">Project title (required)</label>
            <input
              id="p-title"
              className="field__input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!isEdit) setSlug(makeSlug(e.target.value));
              }}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="p-slug" className="field__label">URL slug (required)</label>
            <input
              id="p-slug"
              className="field__input"
              value={slug}
              onChange={(e) => setSlug(makeSlug(e.target.value))}
              required
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-client" className="field__label">Client name</label>
            <input id="p-client" className="field__input" value={clientName} onChange={(e) => setClientName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="p-industry" className="field__label">Industry</label>
            <input id="p-industry" className="field__input" value={industry} onChange={(e) => setIndustry(e.target.value)} required />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-category" className="field__label">Category</label>
            <select id="p-category" className="field__select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="p-year" className="field__label">Release year</label>
            <input id="p-year" type="number" className="field__input" value={year} onChange={(e) => setYear(e.target.value)} required />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-status" className="field__label">Publish status</label>
            <select id="p-status" className="field__select" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
              <option value="DRAFT">Draft (Admin preview only)</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="p-visibility" className="field__label">Access visibility</label>
            <select id="p-visibility" className="field__select" value={visibility} onChange={(e) => setVisibility(e.target.value as ProjectVisibility)}>
              <option value="PUBLIC">Public (Listed &amp; SEO indexed)</option>
              <option value="CLIENT_RESTRICTED">Client Restricted (Requires permission / invite)</option>
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-order" className="field__label">Display order</label>
            <input id="p-order" type="number" className="field__input" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} />
          </div>
          <div className="field" style={{ justifyContent: 'center' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', cursor: 'pointer', marginTop: 'var(--space-md)' }}>
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              <span>Feature prominently in editorial grid</span>
            </label>
          </div>
        </div>
      </div>

      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Case Study Narrative</h2>

        <div className="field">
          <label htmlFor="p-summary" className="field__label">Executive summary</label>
          <textarea id="p-summary" className="field__textarea" style={{ minHeight: 84 }} value={summary} onChange={(e) => setSummary(e.target.value)} required />
        </div>

        <div className="field">
          <label htmlFor="p-challenge" className="field__label">Engineering challenge</label>
          <textarea id="p-challenge" className="field__textarea" value={challenge} onChange={(e) => setChallenge(e.target.value)} required />
        </div>

        <div className="field">
          <label htmlFor="p-solution" className="field__label">Architecture and delivery</label>
          <textarea id="p-solution" className="field__textarea" value={solution} onChange={(e) => setSolution(e.target.value)} required />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-deliv" className="field__label">Deliverables (comma separated)</label>
            <input id="p-deliv" className="field__input" value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="p-stack" className="field__label">Tech stack (comma separated)</label>
            <input id="p-stack" className="field__input" value={techStackText} onChange={(e) => setTechStackText(e.target.value)} />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-tags" className="field__label">Topic tags (comma separated)</label>
            <input id="p-tags" className="field__input" value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="p-url" className="field__label">Live deployment URL (optional)</label>
            <input id="p-url" type="url" className="field__input" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} placeholder="https://example.com" />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-sm)' }}>
            <span className="field__label">Project specifications / verified metrics</span>
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              onClick={() => setMetrics((prev) => [...prev, { label: '', value: '' }])}
            >
              <Plus size={14} />
              <span>Add spec</span>
            </button>
          </div>
          {metrics.map((m, i) => (
            <div key={i} className="form-grid-2" style={{ marginBottom: 'var(--space-xs)' }}>
              <input
                className="field__input"
                placeholder="Spec label"
                value={m.label}
                onChange={(e) => setMetrics((prev) => prev.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)))}
              />
              <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
                <input
                  className="field__input"
                  placeholder="Value"
                  value={m.value}
                  onChange={(e) => setMetrics((prev) => prev.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x)))}
                />
                <button
                  type="button"
                  className="btn btn--quiet btn--sm"
                  aria-label="Remove metric"
                  onClick={() => setMetrics((prev) => prev.filter((_, idx) => idx !== i))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <div>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Media Artifacts and Cover Plate</h2>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
              Restricted projects automatically protect uploaded files behind server permission checks.
            </p>
          </div>
          <label className="btn btn--primary btn--sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            <span>{uploading ? 'Uploading…' : 'Upload PNG / JPEG / WebP'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
              className="visually-hidden"
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </label>
        </div>

        <div className="field">
          <label htmlFor="p-attach-existing" className="field__label">Attach existing asset from library</label>
          <select
            id="p-attach-existing"
            className="field__select"
            value=""
            onChange={(e) => {
              const id = e.target.value;
              if (!id) return;
              const asset = assets.find((a) => a.id === id);
              if (!asset) return;
              if (!coverImageId) setCoverImageId(asset.id);
              setGallery((prev) => [
                ...prev,
                {
                  media_id: asset.id,
                  caption: '',
                  media_type: asset.mime_type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
                  aspect_ratio: '4/5',
                  alt_text: asset.alt_text,
                },
              ]);
            }}
          >
            <option value="">Select a media asset to append…</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.original_name} ({Math.round(a.size_bytes / 1024)} KB)
              </option>
            ))}
          </select>
        </div>

        {gallery.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            {gallery.map((g, idx) => (
              <div
                key={`${g.media_id}-${idx}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '64px minmax(0, 1fr) auto',
                  gap: 'var(--space-md)',
                  alignItems: 'center',
                  padding: 'var(--space-sm)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-rule)',
                  background: 'var(--color-paper-3)',
                }}
              >
                <img
                  src={`/api/media/${g.media_id}`}
                  alt={g.alt_text}
                  style={{ width: 64, height: 80, objectFit: 'cover', borderRadius: 4 }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
                  <input
                    className="field__input"
                    style={{ minHeight: 36 }}
                    placeholder="Caption for artifact plate"
                    value={g.caption}
                    onChange={(e) =>
                      setGallery((prev) => prev.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x)))
                    }
                  />
                  <label style={{ fontSize: 'var(--text-xs)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="radio"
                      name="cover-asset"
                      checked={coverImageId === g.media_id}
                      onChange={() => setCoverImageId(g.media_id)}
                    />
                    <span>Primary cover plate</span>
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2xs)' }}>
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => moveGallery(idx, -1)} aria-label="Move up">
                    <ArrowUp size={13} />
                  </button>
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => moveGallery(idx, 1)} aria-label="Move down">
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn--quiet btn--sm"
                    onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove artifact"
                    style={{ color: 'var(--color-error)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>SEO Metadata Overrides</h2>
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="p-seo-t" className="field__label">SEO Title</label>
            <input id="p-seo-t" className="field__input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="p-seo-d" className="field__label">SEO Description</label>
            <input id="p-seo-d" className="field__input" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} />
          </div>
        </div>
      </div>
    </form>
  );
}
