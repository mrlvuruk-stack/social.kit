import { redirect } from 'next/navigation';
import { ensureSeeded } from '@/lib/db/seed';
import { getSessionUser } from '@/lib/auth/session';
import { listCategoriesWithCounts } from '@/lib/db/repositories';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { LoginForm } from '@/components/LoginForm';

export const dynamic = 'force-dynamic';

export default async function ClientLoginPage() {
  ensureSeeded();
  const user = await getSessionUser();
  if (user) redirect('/client');
  const categories = listCategoriesWithCounts();

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="section">
        <div className="container">
          <LoginForm
            heading="SOLVARK Client Portal"
            subtitle="Sign in with your client credentials to access confidential NDA case studies assigned to your organization."
            redirectTo="/client"
          />
        </div>
      </main>
      <SiteFooter categories={categories} />
    </>
  );
}
