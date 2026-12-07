import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import {
  listAllProjectsAdmin,
  listClientUsers,
  listPermissionsAdmin,
} from '@/lib/db/repositories';
import { AdminShell } from '@/components/AdminShell';
import { AdminPermissionsManager } from '@/components/AdminPermissionsManager';

export const dynamic = 'force-dynamic';

export default async function AdminPermissionsPage() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) redirect('/admin/login');

  const projects = listAllProjectsAdmin('ALL');
  const clients = listClientUsers();
  const permissions = listPermissionsAdmin();

  return (
    <AdminShell user={admin}>
      <AdminPermissionsManager
        projects={projects}
        initialClients={clients}
        initialPermissions={permissions}
      />
    </AdminShell>
  );
}
