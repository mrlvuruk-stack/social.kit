import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { checkRateLimit } from '@/lib/auth/rate-limit';
import { verifyPassword } from '@/lib/auth/crypto';
import { addScopedGrantCookie, getClientIpFromHeaders, isTrustedSameOrigin } from '@/lib/auth/session';
import { passcodeUnlockSchema } from '@/lib/validation/schemas';
import { getInviteByRawToken, recordPermissionAccess, writeAuditLog } from '@/lib/db/repositories';

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getClientIpFromHeaders(req.headers);
  const rl = checkRateLimit(`invite:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  const { token } = await context.params;
  const invite = getInviteByRawToken(token);
  if (!invite || invite.project_status !== 'PUBLISHED') {
    return NextResponse.json({ error: 'Access link is invalid or unavailable.' }, { status: 404 });
  }
  if (invite.revoked_at) {
    return NextResponse.json({ error: 'This client access link has been revoked.' }, { status: 403 });
  }
  if (invite.expires_at && new Date(invite.expires_at + 'Z').getTime() < Date.now()) {
    return NextResponse.json({ error: 'This client access link has expired.' }, { status: 403 });
  }

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  if (invite.passcode_hash) {
    const parsed = passcodeUnlockSchema.safeParse(body);
    if (!parsed.success || !parsed.data.passcode || !verifyPassword(parsed.data.passcode, invite.passcode_hash)) {
      return NextResponse.json({ error: 'Incorrect access passcode.' }, { status: 401 });
    }
  }

  await addScopedGrantCookie(invite.id);
  recordPermissionAccess(invite.id);
  writeAuditLog(null, 'CLIENT_INVITE_UNLOCKED', 'permission', invite.id, {
    project_id: invite.project_id,
    access_label: invite.access_label,
  });

  return NextResponse.json({ ok: true, slug: invite.project_slug });
}
