import type { MetadataRoute } from 'next';
import { ensureSeeded } from '@/lib/db/seed';
import { listPublicProjects } from '@/lib/db/repositories';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  ensureSeeded();
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000');
  const publicProjects = listPublicProjects();

  return [
    { url: base, lastModified: new Date(), changeFrequency: 'weekly', priority: 1.0 },
    { url: `${base}/portfolio`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    ...publicProjects.map((p) => ({
      url: `${base}/portfolio/${p.slug}`,
      lastModified: new Date(p.updated_at || p.created_at),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
