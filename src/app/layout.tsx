import type { Metadata } from 'next';
import '@fontsource/rethink-sans/500.css';
import '@fontsource/rethink-sans/700.css';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'SOLVARK: Digital Product Engineering & Agency Portfolio',
    template: '%s — SOLVARK',
  },
  description:
    'SOLVARK designs and engineers web platforms, product systems, digital commerce, and security-first enterprise software for Indian and international clients.',
  openGraph: {
    type: 'website',
    siteName: 'SOLVARK',
    title: 'SOLVARK: Digital Product Engineering & Agency Portfolio',
    description:
      'Case studies across web platforms, cold-chain telemetry, digital commerce, spatial design systems, and private deal rooms.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
