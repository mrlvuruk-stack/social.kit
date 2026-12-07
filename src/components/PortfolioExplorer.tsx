'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Lock, Search } from 'lucide-react';
import type { Category, Project } from '@/lib/db/types';

interface PortfolioExplorerProps {
  categories: Category[];
  projects: Project[];
  restrictedProjects?: Project[];
  initialCategory?: string;
  initialTag?: string;
  initialQuery?: string;
  basePath?: '/' | '/portfolio';
}

export function PortfolioExplorer({
  categories,
  projects,
  restrictedProjects = [],
  initialCategory = 'all',
  initialTag = 'all',
  initialQuery = '',
  basePath = '/',
}: PortfolioExplorerProps) {
  const [activeCat, setActiveCat] = useState(initialCategory || 'all');
  const [activeTag, setActiveTag] = useState(initialTag || 'all');
  const [query, setQuery] = useState(initialQuery || '');

  const allTags = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (activeCat !== 'all' && p.category_slug !== activeCat) return false;
      if (activeTag !== 'all' && !p.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase())) {
        return false;
      }
      if (q) {
        const hay = `${p.title} ${p.client_name} ${p.industry} ${p.summary} ${p.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, activeCat, activeTag, query]);

  function syncUrl(nextCat: string, nextTag: string, nextQ: string) {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (nextCat !== 'all') params.set('category', nextCat);
    if (nextTag !== 'all') params.set('tag', nextTag);
    if (nextQ.trim()) params.set('q', nextQ.trim());
    const qs = params.toString();
    const target = qs ? `${basePath}?${qs}` : basePath;
    window.history.replaceState(null, '', target);
  }

  function resetAll() {
    setActiveCat('all');
    setActiveTag('all');
    setQuery('');
    syncUrl('all', 'all', '');
  }

  return (
    <div id="work">
      <nav className="filter-bar" aria-label="Portfolio categories">
        <div className="container filter-bar__inner">
          <div className="filter-chips" role="tablist" aria-label="Filter by discipline">
            <button
              type="button"
              role="tab"
              aria-selected={activeCat === 'all'}
              className={`chip ${activeCat === 'all' ? 'is-active' : ''}`}
              onClick={() => {
                setActiveCat('all');
                syncUrl('all', activeTag, query);
              }}
            >
              <span>All work</span>
              <span className="chip__count">{projects.length}</span>
            </button>
            {categories.filter((cat) => (cat.project_count ?? 0) > 0 || activeCat === cat.slug).map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCat === cat.slug}
                className={`chip ${activeCat === cat.slug ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveCat(cat.slug);
                  syncUrl(cat.slug, activeTag, query);
                }}
              >
                <span>{cat.name}</span>
                <span className="chip__count">{cat.project_count ?? 0}</span>
              </button>
            ))}
          </div>

          <div className="filter-search">
            <label htmlFor="portfolio-search" className="visually-hidden">
              Search case studies
            </label>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                id="portfolio-search"
                type="search"
                className="field__input"
                style={{ minHeight: 40, paddingLeft: 36 }}
                placeholder="Search projects or clients"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  syncUrl(activeCat, activeTag, e.target.value);
                }}
              />
            </div>
          </div>
        </div>
        
      </nav>

      <section className="section">
        {allTags.length > 0 && (
          <div className="container" style={{ marginBottom: 'var(--space-lg)' }}>
            <ul className="tag-strip" aria-label="Filter by topic tag" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {allTags.map((tag) => (
                <li key={tag}>
                  <button
                    type="button"
                    aria-pressed={activeTag === tag}
                    className={`chip ${activeTag === tag ? 'is-active' : ''}`}
                    style={{ minHeight: 34, padding: '0 var(--space-sm)', fontSize: 'var(--text-xs)' }}
                    onClick={() => {
                      const next = activeTag === tag ? 'all' : tag;
                      setActiveTag(next);
                      syncUrl(activeCat, next, query);
                    }}
                  >
                    {tag}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="container">
          <div className="section__head">
            <h2 className="section__title">Selected client systems and case studies.</h2>
            <p className="section__lead">
              Production platforms, product interfaces, and brand architecture shipped with measurable technical rigor.
            </p>
          </div>

          

          {filtered.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', paddingBlock: 'var(--space-2xl)' }}>
              <h3 style={{ fontSize: 'var(--text-xl)' }}>No matching case studies</h3>
              <p style={{ color: 'var(--color-ink-2)', marginInline: 'auto', marginTop: 'var(--space-xs)' }}>
                No published public engagements match the selected category, topic tag, or search term.
              </p>
              <button type="button" className="btn btn--primary" style={{ marginTop: 'var(--space-lg)' }} onClick={resetAll}>
                Reset filters
              </button>
            </div>
          ) : (
            <div className="portfolio-grid">
              {filtered.map((project, idx) => {
                const plates = (project.gallery || []).slice(0, 3);
                const centerPlate = plates[0];
                const leftPlate = plates[1] || plates[0];
                const rightPlate = plates[2] || plates[1] || plates[0];
                const isFeaturedRow = project.is_featured && idx < 2 && activeCat === 'all' && activeTag === 'all' && !query.trim();

                return (
                  <Link
                    key={project.id}
                    href={`/portfolio/${project.slug}`}
                    className={`project-card ${isFeaturedRow ? 'project-card--featured' : ''}`}
                  >
                    <div className="project-card__stage">
                      {centerPlate && (
                        <div className="project-card__plate project-card__plate--center">
                          <img
                            src={`/api/media/${centerPlate.media_id}`}
                            alt={centerPlate.alt_text || project.title}
                            loading={idx < 2 ? 'eager' : 'lazy'}
                            fetchPriority={idx < 2 ? 'high' : 'auto'}
                            width={600}
                            height={750}
                          />
                        </div>
                      )}
                      {leftPlate && (
                        <div className="project-card__plate project-card__plate--left">
                          <img
                            src={`/api/media/${leftPlate.media_id}`}
                            alt=""
                            loading={idx < 2 ? 'eager' : 'lazy'}
                            width={600}
                            height={750}
                          />
                        </div>
                      )}
                      {rightPlate && (
                        <div className="project-card__plate project-card__plate--right">
                          <img
                            src={`/api/media/${rightPlate.media_id}`}
                            alt=""
                            loading={idx < 2 ? 'eager' : 'lazy'}
                            width={600}
                            height={750}
                          />
                        </div>
                      )}
                      <span className="project-card__count num">
                        {project.gallery?.length || 1} {(project.gallery?.length || 1) === 1 ? 'artifact' : 'artifacts'}
                      </span>
                    </div>

                    <div className="project-card__meta">
                      <h3 className="project-card__title">{project.title}</h3>
                      <p className="project-card__summary">{project.summary}</p>
                      <div className="project-card__kicker">
                        <span>{project.client_name}</span>
                        <span className="project-card__year">
                          {project.category_name}, {project.year}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {restrictedProjects.length > 0 && (
            <div style={{ marginTop: 'var(--space-2xl)', paddingTop: 'var(--space-xl)', borderTop: '1px solid var(--color-rule)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)', marginBottom: 'var(--space-lg)', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: 'var(--text-xl)', display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
                  <Lock size={18} style={{ color: 'var(--color-accent)' }} />
                  <span>Unlocked private client engagements</span>
                </h3>
                <Link href="/client" className="btn btn--quiet btn--sm">
                  Open client workspace
                </Link>
              </div>
              <div className="portfolio-grid">
                {restrictedProjects.map((project) => (
                  <Link key={project.id} href={`/portfolio/${project.slug}`} className="project-card">
                    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                      <h4 className="project-card__title">{project.title}</h4>
                      <p className="project-card__summary">{project.summary}</p>
                      <div><span className="badge badge--restricted">Client Restricted</span></div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
