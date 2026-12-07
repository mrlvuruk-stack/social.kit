import Link from 'next/link';
import { ensureSeeded } from '@/lib/db/seed';
import { getSessionUser } from '@/lib/auth/session';
import { getInviteByRawToken, listCategoriesWithCounts } from '@/lib/db/repositories';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ScopedInviteChallenge } from '@/components/ScopedInviteChallenge';

export const dynamic = 'force-dynamic';

function isIsoTimestampExpired(iso: string | null | undefined): boolean {
  return Boolean(iso && new Date(iso + 'Z').getTime() < Date.now());
}

export default async function ScopedAccessPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  ensureSeeded();
  const { token } = await params;
  const user = await getSessionUser();
  const categories = listCategoriesWithCounts();
  const invite = getInviteByRawToken(token);

  const isExpired = isIsoTimestampExpired(invite?.expires_at);

  return (
    <>
      <SiteHeader
        isAdmin={Boolean(user && (user.role === 'ADMIN' || user.role === 'EDITOR'))}
        isClient={Boolean(user && user.role === 'CLIENT')}
      />
      <main id="main-content" className="section">
        <div className="container">
          {!invite || invite.project_status !== 'PUBLISHED' ? (
            <div className="panel" style={{ maxWidth: 520, marginInline: 'auto' }}>
              <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>Access link unavailable</h1>
              <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-sm)' }}>
                This client link is invalid or the associated project is no longer published.
              </p>
              <Link href="/portfolio" className="btn btn--quiet" style={{ marginTop: 'var(--space-lg)' }}>
                Return to portfolio
              </Link>
            </div>
          ) : invite.revoked_at || isExpired ? (
            <div className="panel" style={{ maxWidth: 520, marginInline: 'auto' }}>
              <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700 }}>
                {invite.revoked_at ? 'Access link revoked' : 'Access link expired'}
              </h1>
              <p style={{ color: 'var(--color-ink-2)', marginTop: 'var(--space-sm)' }}>
                This client permission is no longer active. Request a fresh access link from your SOLVARK delivery lead.
              </p>
              <Link href="/portfolio" className="btn btn--quiet" style={{ marginTop: 'var(--space-lg)' }}>
                Return to portfolio
              </Link>
            </div>
          ) : (
            <ScopedInviteChallenge
              token={token}
              projectTitle={invite.project_title}
              accessLabel={invite.access_label}
              requiresPasscode={Boolean(invite.passcode_hash)}
            />
          )}
        </div>
      </main>
      <SiteFooter categories={categories} />
    </>
  );
}
