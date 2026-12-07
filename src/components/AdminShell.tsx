'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Tags,
  ArrowUpRight,
} from 'lucide-react';
import { SignOutButton } from './SignOutButton';
import type { SafeUser } from '@/lib/db/types';

export function AdminShell({
  user,
  children,
}: {
  user: SafeUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const links = [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: '/admin/projects', label: 'Projects & Publishing', icon: FolderKanban, exact: false },
    { href: '/admin/categories', label: 'Categories', icon: Tags, exact: false },
    { href: '/admin/permissions', label: 'Client Permissions', icon: ShieldCheck, exact: false },
    { href: '/admin/inquiries', label: 'Project Inquiries', icon: MessageSquare, exact: false },
  ];

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div>
          <Link href="/" className="wordmark">
            SOLVARK
          </Link>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)', marginTop: 'var(--space-2xs)' }}>
            CMS &amp; Access Console
          </p>
        </div>

        <nav className="app-sidebar__nav" aria-label="Admin navigation">
          {links.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className="app-nav-link"
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', paddingTop: 'var(--space-lg)', borderTop: '1px solid var(--color-rule)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)' }}>
            <div style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{user.name}</div>
            <div>{user.email}</div>
          </div>
          <Link href="/portfolio" className="btn btn--quiet btn--sm">
            <span>View live site</span>
            <ArrowUpRight size={14} />
          </Link>
          <SignOutButton redirectTo="/admin/login" />
        </div>
      </aside>

      <main id="main-content" className="app-main">
        {children}
      </main>
    </div>
  );
}
