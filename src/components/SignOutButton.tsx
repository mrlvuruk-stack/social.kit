'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function SignOutButton({ redirectTo = '/' }: { redirectTo?: string }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <button type="button" className="btn btn--quiet btn--sm" onClick={handleLogout}>
      <LogOut size={14} />
      <span>Sign out</span>
    </button>
  );
}
