import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { checkRateLimit } from '@/lib/auth/rate-limit';
import { verifyPassword } from '@/lib/auth/crypto';
import { createSession, getClientIpFromHeaders, isTrustedSameOrigin } from '@/lib/auth/session';
import { loginSchema } from '@/lib/validation/schemas';
import { findUserByEmail, writeAuditLog } from '@/lib/db/repositories';

export async function POST(req: Request) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getClientIpFromHeaders(req.headers);
  const rl = checkRateLimit(`login:${ip}`, 12, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Wait before retrying.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid email or password format.' }, { status: 400 });
  }

  const user = findUserByEmail(parsed.data.email.toLowerCase());
  if (!user || user.is_active !== 1 || !verifyPassword(parsed.data.password, user.password_hash)) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  await createSession(user.id);
  writeAuditLog(user.id, 'USER_LOGIN', 'user', user.id, { role: user.role });

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      company: user.company,
    },
  });
}
