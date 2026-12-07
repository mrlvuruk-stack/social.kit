import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { isTrustedSameOrigin, requireAdminUser } from '@/lib/auth/session';
import { projectPatchControlsSchema, projectWriteSchema } from '@/lib/validation/schemas';
import {
  deleteProject,
  getProjectByIdAdmin,
  patchProjectControls,
  updateProject,
} from '@/lib/db/repositories';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const project = getProjectByIdAdmin(id);
  if (!project) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  return NextResponse.json({ project });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = projectWriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  try {
    const updated = updateProject(id, parsed.data, admin.id);
    if (!updated) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    return NextResponse.json({ project: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE')) {
      return NextResponse.json({ error: 'Another project already uses this slug.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to update project.' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = projectPatchControlsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid publishing controls payload.' }, { status: 400 });
  }

  const updated = patchProjectControls(id, parsed.data, admin.id);
  if (!updated) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  return NextResponse.json({ project: updated });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const ok = deleteProject(id, admin.id);
  if (!ok) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
