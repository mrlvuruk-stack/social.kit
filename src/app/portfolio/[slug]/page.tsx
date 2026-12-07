import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Lock } from 'lucide-react';
import { ensureSeeded } from '@/lib/db/seed';
import { getScopedGrantIds, getSessionUser } from '@/lib/auth/session';
import { listCategoriesWithCounts, resolveProjectAccessBySlug } from '@/lib/db/repositories';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MediaLightbox } from '@/components/MediaLightbox';
import { RestrictedGate } from '@/components/RestrictedGate';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  ensureSeeded();
  const { slug } = await params;
  const user = await getSessionUser();
  const grantIds = await getScopedGrantIds();
  const res = resolveProjectAccessBySlug(slug, user, grantIds);

  if (res.state === 'NOT_FOUND') {
    return { title: 'Project Not Found', robots: { index: false, follow: false } };
  }
  if (res.state === 'FORBIDDEN_RESTRICTED') {
    return {
      title: 'Restricted Client Case Study',
      description: 'Authorized access required to view this confidential engagement.',
      robots: { index: false, follow: false },
    };
  }

  const p = res.project;
  const isPrivate = p.visibility === 'CLIENT_RESTRICTED' || p.status !== 'PUBLISHED';
  return {
    title: p.seo_title || p.title,
    description: p.seo_description || p.summary,
    robots: isPrivate ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: isPrivate
      ? undefined
      : {
          title: p.seo_title || p.title,
          description: p.seo_description || p.summary,
          type: 'article',
          images: p.cover_image_id ? [`/api/media/${p.cover_image_id}`] : undefined,
        },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  ensureSeeded();
  const { slug } = await params;
  const user = await getSessionUser();
  const grantIds = await getScopedGrantIds();
  const categories = listCategoriesWithCounts();
  const resolution = resolveProjectAccessBySlug(slug, user, grantIds);

  if (resolution.state === 'NOT_FOUND') {
    notFound();
  }

  const headerProps = {
    isAdmin: Boolean(user && (user.role === 'ADMIN' || user.role === 'EDITOR')),
    isClient: Boolean(user && user.role === 'CLIENT'),
  };

  if (resolution.state === 'FORBIDDEN_RESTRICTED') {
    return (
      <>
        <SiteHeader {...headerProps} />
        <RestrictedGate slug={slug} />
        <SiteFooter categories={categories} />
      </>
    );
  }

  const { project, isAdminPreview } = resolution;
  const jsonLd =
    project.visibility === 'PUBLIC' && project.status === 'PUBLISHED'
      ? {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: project.title,
          description: project.summary,
          creator: { '@type': 'Organization', name: 'SOLVARK' },
          datePublished: project.published_at || project.created_at,
          keywords: project.tags.join(', '),
        }
      : null;

  return (
    <>
      <SiteHeader {...headerProps} />
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <main id="main-content">
        <section className="case-hero">
          <div className="container">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)', alignItems: 'center', marginBottom: 'var(--space-lg)' }}>
              <Link href="/portfolio" className="btn btn--quiet btn--sm">
                <ArrowLeft size={15} />
                <span>All case studies</span>
              </Link>
              {isAdminPreview && (
                <span className="badge badge--danger">Admin preview ({project.status})</span>
              )}
              {project.visibility === 'CLIENT_RESTRICTED' && (
                <span className="badge badge--restricted">
                  <Lock size={12} style={{ marginRight: 6 }} />
                  Client restricted
                </span>
              )}
            </div>

            <div className="case-hero__top">
              <div>
                <p style={{ color: 'var(--color-accent)', fontWeight: 600, fontSize: 'var(--text-sm)', marginBottom: 'var(--space-sm)' }}>
                  {project.client_name}, {project.category_name}
                </p>
                <h1 style={{ fontSize: 'var(--text-display)', lineHeight: 1.04, letterSpacing: 'var(--tracking-display)', fontWeight: 700 }}>
                  {project.title}
                </h1>
              </div>

              <div>
                <p style={{ fontSize: 'var(--text-lead)', color: 'var(--color-ink-2)' }}>
                  {project.summary}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)', marginTop: 'var(--space-lg)' }}>
                  {project.live_url && (
                    <a
                      href={project.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--primary btn--sm"
                    >
                      <span>Visit deployment</span>
                      <ExternalLink size={14} />
                    </a>
                  )}
                  <Link href="/#contact" className="btn btn--quiet btn--sm">
                    Request similar build
                  </Link>
                </div>
              </div>
            </div>

            <div className="case-specs">
              <div>
                <div className="case-spec__label">Industry</div>
                <div className="case-spec__value">{project.industry}</div>
              </div>
              <div>
                <div className="case-spec__label">Release year</div>
                <div className="case-spec__value num">{project.year}</div>
              </div>
              <div>
                <div className="case-spec__label">Core stack</div>
                <div className="case-spec__value" style={{ fontSize: 'var(--text-md)' }}>
                  {project.tech_stack.join(', ')}
                </div>
              </div>
            </div>
          </div>
        </section>

        {project.metrics.length > 0 && (
          <section className="section section--surface" style={{ paddingBlock: 'var(--space-2xl)' }}>
            <div className="container">
              <div className="case-specs" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
                {project.metrics.map((m) => (
                  <div key={m.label}>
                    <div className="case-spec__label">{m.label}</div>
                    <div className="case-spec__value num" style={{ fontSize: 'var(--text-xl)', color: 'var(--color-accent)' }}>
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="section">
          <div className="container case-narrative">
            <div>
              <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, marginBottom: 'var(--space-md)' }}>
                Engineering challenge
              </h2>
              <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-md)', lineHeight: 1.7 }}>
                {project.challenge}
              </p>
            </div>
            <div>
              <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, marginBottom: 'var(--space-md)' }}>
                Architecture and delivery
              </h2>
              <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-md)', lineHeight: 1.7 }}>
                {project.solution}
              </p>

              {project.deliverables.length > 0 && (
                <div style={{ marginTop: 'var(--space-xl)' }}>
                  <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 700, marginBottom: 'var(--space-sm)' }}>
                    Key deliverables
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
                    {project.deliverables.map((d) => (
                      <span key={d} className="badge">{d}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {project.gallery && project.gallery.length > 0 && (
          <section className="section section--surface">
            <div className="container">
              <div className="section__head" style={{ marginBottom: 'var(--space-xl)' }}>
                <h2 className="section__title" style={{ fontSize: 'var(--text-2xl)' }}>
                  System artifacts
                </h2>
                <p className="section__lead">
                  Select any plate to inspect full-resolution interface and architecture views.
                </p>
              </div>
              <MediaLightbox items={project.gallery} projectTitle={project.title} />
            </div>
          </section>
        )}
      </main>

      <SiteFooter categories={categories} />
    </>
  );
}
