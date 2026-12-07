import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { requireAdminUser } from '@/lib/auth/session';
import { LoginForm } from '@/components/LoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (admin) redirect('/admin');

  return (
    <main id="main-content" className="section" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
      <div className="container">
        <LoginForm
          heading="SOLVARK CMS Sign-In"
          subtitle="Authenticated administrator or editor credentials required to manage projects, publishing status, and client access."
          redirectTo="/admin"
        />
      </div>
    </main>
  );
}
