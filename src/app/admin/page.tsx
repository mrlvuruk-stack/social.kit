import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import { getAdminDashboardStats, listAuditLogsAdmin } from '@/lib/db/repositories';
import { AdminShell } from '@/components/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) redirect('/admin/login');

  const stats = getAdminDashboardStats();
  const logs = listAuditLogsAdmin(20);

  return (
    <AdminShell user={admin}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap', marginBottom: 'var(--space-xl)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>Portfolio CMS Overview</h1>
          <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-2xs)' }}>
            Live inventory, publishing controls, client grants, and audit telemetry.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
          <Link href="/admin/projects/new" className="btn btn--accent btn--sm">
            New project
          </Link>
          <Link href="/admin/permissions" className="btn btn--quiet btn--sm">
            Grant client access
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="panel">
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>Published projects</div>
          <div className="num" style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, marginTop: 'var(--space-xs)', color: 'var(--color-accent)' }}>
            {stats.publishedProjects}
          </div>
        </div>
        <div className="panel">
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>Drafts in review</div>
          <div className="num" style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, marginTop: 'var(--space-xs)' }}>
            {stats.draftProjects}
          </div>
        </div>
        <div className="panel">
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>Client restricted</div>
          <div className="num" style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, marginTop: 'var(--space-xs)' }}>
            {stats.restrictedProjects}
          </div>
        </div>
        <div className="panel">
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>Active permissions / New inquiries</div>
          <div className="num" style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, marginTop: 'var(--space-xs)' }}>
            {stats.activeGrants} / {stats.newInquiries}
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 'var(--space-xl)' }}>
        <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginBottom: 'var(--space-md)' }}>
          Recent security and publishing audit trail
        </h2>
        {logs.length === 0 ? (
          <p style={{ color: 'var(--color-ink-2)', fontSize: 'var(--text-sm)' }}>
            No recorded events yet.
          </p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Target</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td><span className="badge">{log.action}</span></td>
                    <td>{log.actor_email || 'Scoped client'}</td>
                    <td style={{ fontFamily: 'var(--font-outlier)', fontSize: 'var(--text-xs)' }}>
                      {log.target_type} {log.target_id ? log.target_id.slice(0, 8) : ''}
                    </td>
                    <td className="num" style={{ color: 'var(--color-muted)' }}>{log.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
