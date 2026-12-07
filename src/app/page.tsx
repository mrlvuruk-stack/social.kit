import Link from 'next/link';
import { ensureSeeded } from '@/lib/db/seed';
import { getScopedGrantIds, getSessionUser } from '@/lib/auth/session';
import {
  listCategoriesWithCounts,
  listClientAssignedProjects,
  listPublicProjects,
} from '@/lib/db/repositories';
import { SiteHeader } from '@/components/SiteHeader';
import { HeroMosaic, type MosaicTile } from '@/components/HeroMosaic';
import { PortfolioExplorer } from '@/components/PortfolioExplorer';
import { CapabilitiesMatrix } from '@/components/CapabilitiesMatrix';
import { InquiryForm } from '@/components/InquiryForm';
import { SiteFooter } from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string }>;
}) {
  ensureSeeded();
  const params = await searchParams;
  const user = await getSessionUser();
  const grantIds = await getScopedGrantIds();

  const categories = listCategoriesWithCounts();
  const projects = listPublicProjects();
  const restrictedProjects = listClientAssignedProjects(user, grantIds);

  const mosaicTiles: MosaicTile[] = projects.flatMap((p) =>
    (p.gallery || []).slice(0, 2).map((m) => ({
      mediaId: m.media_id,
      alt: m.alt_text || p.title,
      slug: p.slug,
      title: p.title,
    }))
  );

  return (
    <>
      <SiteHeader
        isAdmin={Boolean(user && (user.role === 'ADMIN' || user.role === 'EDITOR'))}
        isClient={Boolean(user && user.role === 'CLIENT')}
      />

      <main id="main-content">
        <section className="hero">
          <div className="container hero__grid">
            <div className="hero__copy">
              <h1 className="hero__title">
                Systems engineered for real operations.
              </h1>
              <p className="hero__lede">
                SOLVARK architects web platforms, telemetry products, digital commerce, and confidential enterprise workspaces for teams in India and worldwide.
              </p>
              <div className="hero__actions">
                <a href="#work" className="btn btn--accent">
                  Explore case studies
                </a>
                <a href="#contact" className="btn btn--quiet">
                  Start a project brief
                </a>
              </div>
            </div>

            <HeroMosaic tiles={mosaicTiles} />
          </div>
        </section>

        <PortfolioExplorer
          categories={categories}
          projects={projects}
          restrictedProjects={restrictedProjects}
          initialCategory={params.category || 'all'}
          initialTag={params.tag || 'all'}
          initialQuery={params.q || ''}
          basePath="/"
        />

        <CapabilitiesMatrix />

        <section id="contact" className="section">
          <div className="container inquiry-split">
            <div>
              <h2 className="section__title">Discuss an upcoming product or platform build.</h2>
              <p style={{ marginTop: 'var(--space-md)', color: 'var(--color-ink-2)', fontSize: 'var(--text-lead)' }}>
                Share your scope, target launch window, and technical constraints. Every brief is stored securely and reviewed directly by SOLVARK engineering leads.
              </p>
              <div style={{ marginTop: 'var(--space-xl)', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                <Link href="/portfolio" className="site-nav__link">
                  Browse full project directory
                </Link>
                <Link href="/client" className="site-nav__link">
                  Access a restricted client case study
                </Link>
              </div>
            </div>

            <InquiryForm />
          </div>
        </section>
      </main>

      <SiteFooter categories={categories} />
    </>
  );
}
