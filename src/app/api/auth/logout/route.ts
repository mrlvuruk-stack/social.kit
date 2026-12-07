import { NextResponse } from 'next/server';
import { destroySession, getSessionUser, isTrustedSameOrigin } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/db/repositories';

export async function POST(req: Request) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const user = await getSessionUser();
  if (user) {
    writeAuditLog(user.id, 'USER_LOGOUT', 'user', user.id, {});
  }
  await destroySession();
  return NextResponse.json({ ok: true });
}
