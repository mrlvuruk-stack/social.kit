import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Lock } from 'lucide-react';
import { ensureSeeded } from '@/lib/db/seed';
import { getScopedGrantIds, getSessionUser } from '@/lib/auth/session';
import { listCategoriesWithCounts, listClientAssignedProjects } from '@/lib/db/repositories';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { SignOutButton } from '@/components/SignOutButton';

export const dynamic = 'force-dynamic';

export default async function ClientWorkspacePage() {
  ensureSeeded();
  const user = await getSessionUser();
  const grantIds = await getScopedGrantIds();

  if (!user && grantIds.length === 0) {
    redirect('/client/login');
  }

  const categories = listCategoriesWithCounts();
  const projects = listClientAssignedProjects(user, grantIds);

  return (
    <>
      <SiteHeader
        isAdmin={Boolean(user && (user.role === 'ADMIN' || user.role === 'EDITOR'))}
        isClient={Boolean(user && user.role === 'CLIENT')}
      />
      <main id="main-content" className="section">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-md)', flexWrap: 'wrap', marginBottom: 'var(--space-xl)' }}>
            <div>
              <h1 style={{ fontSize: 'var(--text-display-s)', fontWeight: 700 }}>
                Authorized client workspace
              </h1>
              <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-xs)' }}>
                {user
                  ? `Signed in as ${user.name} (${user.email})`
                  : 'Viewing private engagements unlocked via scoped access token.'}
              </p>
            </div>
            {user && <SignOutButton redirectTo="/client/login" />}
          </div>

          {projects.length === 0 ? (
            <div className="panel">
              <h2 style={{ fontSize: 'var(--text-xl)' }}>No restricted engagements assigned</h2>
              <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-xs)' }}>
                Your account currently has no private client case studies assigned. Contact your SOLVARK lead or browse public case studies.
              </p>
              <Link href="/portfolio" className="btn btn--primary" style={{ marginTop: 'var(--space-md)' }}>
                Browse public work
              </Link>
            </div>
          ) : (
            <div className="portfolio-grid">
              {projects.map((p) => (
                <Link key={p.id} href={`/portfolio/${p.slug}`} className="project-card">
                  <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-xs)' }}>
                      <span className="badge badge--restricted">
                        <Lock size={12} style={{ marginRight: 6 }} />
                        Authorized
                      </span>
                      <span className="num" style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>{p.year}</span>
                    </div>
                    <h2 className="project-card__title">{p.title}</h2>
                    <p className="project-card__summary">{p.summary}</p>
                    <span style={{ marginTop: 'auto', color: 'var(--color-accent)', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                      Open case study
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter categories={categories} />
    </>
  );
}
