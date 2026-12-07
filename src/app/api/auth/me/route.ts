import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/db/seed';
import { getSessionUser } from '@/lib/auth/session';

export async function GET() {
  ensureSeeded();
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }
  return NextResponse.json({ user });
}
