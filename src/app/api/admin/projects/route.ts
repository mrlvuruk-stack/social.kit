import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { isTrustedSameOrigin, requireAdminUser } from '@/lib/auth/session';
import { projectWriteSchema } from '@/lib/validation/schemas';
import { createProject, listAllProjectsAdmin } from '@/lib/db/repositories';

export async function GET(req: Request) {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || undefined;
  return NextResponse.json({ projects: listAllProjectsAdmin(status) });
}

export async function POST(req: Request) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = projectWriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const created = createProject(parsed.data, admin.id);
    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE')) {
      return NextResponse.json({ error: 'A project with this slug already exists.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to create project.' }, { status: 500 });
  }
}
