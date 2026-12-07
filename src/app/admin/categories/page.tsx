import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import { listCategoriesAdmin } from '@/lib/db/repositories';
import { AdminShell } from '@/components/AdminShell';
import { AdminCategoriesManager } from '@/components/AdminCategoriesManager';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) redirect('/admin/login');

  const categories = listCategoriesAdmin();

  return (
    <AdminShell user={admin}>
      <AdminCategoriesManager initialCategories={categories} />
    </AdminShell>
  );
}
