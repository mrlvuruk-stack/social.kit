import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { isTrustedSameOrigin, requireAdminUser } from '@/lib/auth/session';
import { createClientUserSchema } from '@/lib/validation/schemas';
import { createClientUser, listClientUsers } from '@/lib/db/repositories';

export async function GET() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ clients: listClientUsers() });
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

  const parsed = createClientUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Validation failed.' }, { status: 400 });
  }

  try {
    const client = createClientUser(parsed.data, admin.id);
    return NextResponse.json({ client }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
  }
}
