import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ensureSeeded } from '@/lib/db/seed';
import { isTrustedSameOrigin, requireAdminUser } from '@/lib/auth/session';
import { listInquiriesAdmin, updateInquiryStatus } from '@/lib/db/repositories';

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['NEW', 'REVIEWED', 'ARCHIVED']),
});

export async function GET() {
  ensureSeeded();
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ inquiries: listInquiriesAdmin() });
}

export async function PATCH(req: Request) {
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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input.' }, { status: 400 });

  const ok = updateInquiryStatus(parsed.data.id, parsed.data.status, admin.id);
  if (!ok) return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
