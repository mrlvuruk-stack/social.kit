import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { checkRateLimit } from '@/lib/auth/rate-limit';
import { getClientIpFromHeaders, isTrustedSameOrigin } from '@/lib/auth/session';
import { inquirySchema } from '@/lib/validation/schemas';
import { createInquiry } from '@/lib/db/repositories';

export async function POST(req: Request) {
  ensureSeeded();
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getClientIpFromHeaders(req.headers);
  const rl = checkRateLimit(`inquiry:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many submissions. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const created = createInquiry(parsed.data);
  return NextResponse.json({ id: created.id, status: created.status }, { status: 201 });
}
