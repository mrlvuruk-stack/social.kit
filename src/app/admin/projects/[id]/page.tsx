import { notFound, redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import {
  getProjectByIdAdmin,
  listCategoriesAdmin,
  listMediaAssetsAdmin,
} from '@/lib/db/repositories';
import { AdminShell } from '@/components/AdminShell';
import { AdminProjectForm } from '@/components/AdminProjectForm';

export const dynamic = 'force-dynamic';

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) redirect('/admin/login');

  const { id } = await params;
  const project = getProjectByIdAdmin(id);
  if (!project) notFound();

  const categories = listCategoriesAdmin();
  const media = listMediaAssetsAdmin();

  return (
    <AdminShell user={admin}>
      <AdminProjectForm
        categories={categories}
        mediaLibrary={media}
        initialProject={project}
      />
    </AdminShell>
  );
}
