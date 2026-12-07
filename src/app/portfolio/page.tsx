import type { Metadata } from 'next';
import { ensureSeeded } from '@/lib/db/seed';
import { getScopedGrantIds, getSessionUser } from '@/lib/auth/session';
import {
  listCategoriesWithCounts,
  listClientAssignedProjects,
  listPublicProjects,
} from '@/lib/db/repositories';
import { SiteHeader } from '@/components/SiteHeader';
import { PortfolioExplorer } from '@/components/PortfolioExplorer';
import { SiteFooter } from '@/components/SiteFooter';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Portfolio Directory',
  description: 'Explore SOLVARK engineering case studies filtered by discipline, industry, and system capabilities.',
};

export default async function PortfolioDirectoryPage({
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

  return (
    <>
      <SiteHeader
        isAdmin={Boolean(user && (user.role === 'ADMIN' || user.role === 'EDITOR'))}
        isClient={Boolean(user && user.role === 'CLIENT')}
      />
      <main id="main-content">
        <div className="container" style={{ paddingTop: 'var(--space-2xl)' }}>
          <h1 style={{ fontSize: 'var(--text-display-s)', fontWeight: 700, letterSpacing: 'var(--tracking-display)' }}>
            SOLVARK Portfolio Archive
          </h1>
          <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-sm)', fontSize: 'var(--text-lead)' }}>
            Filter published production work by engineering discipline, domain tag, or keyword.
          </p>
        </div>

        <PortfolioExplorer
          categories={categories}
          projects={projects}
          restrictedProjects={restrictedProjects}
          initialCategory={params.category || 'all'}
          initialTag={params.tag || 'all'}
          initialQuery={params.q || ''}
          basePath="/portfolio"
        />
      </main>
      <SiteFooter categories={categories} />
    </>
  );
}
