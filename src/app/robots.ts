import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/portfolio', '/portfolio/'],
        disallow: ['/admin', '/admin/', '/client', '/client/', '/access', '/access/', '/api/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
