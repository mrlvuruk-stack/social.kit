import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { isTrustedSameOrigin, requireAdminUser } from '@/lib/auth/session';
import { grantPermissionSchema } from '@/lib/validation/schemas';
import { grantClientPermission, listPermissionsAdmin } from '@/lib/db/repositories';

export async function GET() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ permissions: listPermissionsAdmin() });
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
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = grantPermissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Validation failed.' }, { status: 400 });
  }

  if (parsed.data.mode === 'CLIENT_USER' && !parsed.data.user_id) {
    return NextResponse.json({ error: 'Select a client account for user-scoped access.' }, { status: 400 });
  }

  try {
    const res = grantClientPermission(parsed.data, admin.id);
    return NextResponse.json(res, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to grant permission. Verify project and client exist.' }, { status: 400 });
  }
}
