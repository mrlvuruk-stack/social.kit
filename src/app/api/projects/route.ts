import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { listCategoriesWithCounts, listPublicProjects } from '@/lib/db/repositories';

export async function GET(req: Request) {
  ensureSeeded();
  const { searchParams } = new URL(req.url);
  const categorySlug = searchParams.get('category') || undefined;
  const tag = searchParams.get('tag') || undefined;
  const search = searchParams.get('q') || undefined;

  const categories = listCategoriesWithCounts();
  const projects = listPublicProjects({ categorySlug, tag, search });
  return NextResponse.json({ categories, projects });
}
