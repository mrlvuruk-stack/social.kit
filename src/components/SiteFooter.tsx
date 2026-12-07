import Link from 'next/link';
import type { Category } from '@/lib/db/types';

export function SiteFooter({ categories }: { categories: Category[] }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div>
            <Link href="/" className="wordmark">
              SOLVARK
            </Link>
            <p style={{ marginTop: 'var(--space-md)', color: 'var(--color-ink-2)', maxWidth: '38ch' }}>
              Digital product engineering, brand systems, and security-first enterprise web platforms built for Indian and international organizations.
            </p>
            <p style={{ marginTop: 'var(--space-md)', fontSize: 'var(--text-sm)', color: 'var(--color-muted)' }}>
              Bengaluru, India. Serving APAC, Europe, and North America.
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 700 }}>Portfolio</h3>
            <ul className="site-footer__list">
              <li>
                <Link href="/portfolio" className="site-nav__link">
                  All case studies
                </Link>
              </li>
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link href={`/portfolio?category=${cat.slug}`} className="site-nav__link">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: 'var(--text-md)', fontWeight: 700 }}>Access and enquiries</h3>
            <ul className="site-footer__list">
              <li>
                <Link href="/client" className="site-nav__link">
                  Client portal
                </Link>
              </li>
              <li>
                <Link href="/admin" className="site-nav__link">
                  Admin console
                </Link>
              </li>
              <li>
                <Link href="/#contact" className="site-nav__link">
                  Project brief
                </Link>
              </li>
              <li>
                <a href="mailto:hello@solvark.studio" className="site-nav__link">
                  hello@solvark.studio
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>SOLVARK Studio</span>
          <span>Published case studies and restricted client work managed via SOLVARK CMS.</span>
        </div>
      </div>
    </footer>
  );
}
