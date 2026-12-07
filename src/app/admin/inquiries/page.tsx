import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import { listInquiriesAdmin } from '@/lib/db/repositories';
import { AdminShell } from '@/components/AdminShell';
import { AdminInquiriesTable } from '@/components/AdminInquiriesTable';

export const dynamic = 'force-dynamic';

export default async function AdminInquiriesPage() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) redirect('/admin/login');

  const inquiries = listInquiriesAdmin();

  return (
    <AdminShell user={admin}>
      <AdminInquiriesTable initialInquiries={inquiries} />
    </AdminShell>
  );
}
