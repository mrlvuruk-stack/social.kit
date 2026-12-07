import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { isTrustedSameOrigin, requireAdminUser } from '@/lib/auth/session';
import { revokeClientPermission } from '@/lib/db/repositories';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const ok = revokeClientPermission(id, admin.id);
  if (!ok) return NextResponse.json({ error: 'Active permission not found.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
