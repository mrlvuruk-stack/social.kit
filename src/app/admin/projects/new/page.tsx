import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import { listCategoriesAdmin, listMediaAssetsAdmin } from '@/lib/db/repositories';
import { AdminShell } from '@/components/AdminShell';
import { AdminProjectForm } from '@/components/AdminProjectForm';

export const dynamic = 'force-dynamic';

export default async function NewProjectPage() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) redirect('/admin/login');

  const categories = listCategoriesAdmin();
  const media = listMediaAssetsAdmin();

  return (
    <AdminShell user={admin}>
      <AdminProjectForm categories={categories} mediaLibrary={media} />
    </AdminShell>
  );
}
