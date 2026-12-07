import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import { listAllProjectsAdmin } from '@/lib/db/repositories';
import { AdminShell } from '@/components/AdminShell';
import { AdminProjectsTable } from '@/components/AdminProjectsTable';

export const dynamic = 'force-dynamic';

export default async function AdminProjectsPage() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) redirect('/admin/login');

  const projects = listAllProjectsAdmin('ALL');

  return (
    <AdminShell user={admin}>
      <AdminProjectsTable initialProjects={projects} />
    </AdminShell>
  );
}
