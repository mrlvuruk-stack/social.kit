import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/connection';
import { ensureSeeded } from '@/lib/db/seed';

export async function GET() {
  try {
    ensureSeeded();
    const row = getDb().prepare('SELECT 1 AS ok').get() as { ok: number };
    return NextResponse.json({ status: 'ok', database: row.ok === 1 ? 'connected' : 'error' });
  } catch (err) {
    console.error('Health check failed:', err);
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}
