'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

interface SiteHeaderProps {
  isAdmin?: boolean;
  isClient?: boolean;
}

export function SiteHeader({ isAdmin = false, isClient = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navItems = [
    { href: '/portfolio', label: 'Portfolio' },
    { href: '/#capabilities', label: 'Capabilities' },
    { href: '/client', label: isClient ? 'Client Workspace' : 'Client Portal' },
    ...(isAdmin ? [{ href: '/admin', label: 'Admin CMS' }] : []),
  ];

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="wordmark" aria-label="SOLVARK home">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="11" height="11" rx="2" fill="#106EBE" />
            <rect x="15" y="2" width="11" height="11" rx="2" fill="#0FFCBE" />
            <rect x="2" y="15" width="11" height="11" rx="2" fill="#0FFCBE" fillOpacity="0.22" stroke="#0FFCBE" strokeWidth="1.5" />
            <rect x="15" y="15" width="11" height="11" rx="2" fill="#106EBE" fillOpacity="0.45" />
          </svg>
          <span>SOLVARK</span>
        </Link>

        <nav className="site-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="site-nav__link"
              aria-current={pathname === item.href ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="site-header__actions">
          <Link href="/#contact" className="btn btn--primary btn--sm site-header__desktop-cta">
            Start a project
          </Link>
          <button
            type="button"
            className="mobile-toggle"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <nav
        className={`mobile-drawer ${open ? 'is-open' : ''}`}
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="site-nav__link"
            onClick={() => setOpen(false)}
          >
            {item.label}
          </Link>
        ))}
        <Link
          href="/#contact"
          className="btn btn--primary"
          onClick={() => setOpen(false)}
        >
          Start a project
        </Link>
      </nav>
    </header>
  );
}
