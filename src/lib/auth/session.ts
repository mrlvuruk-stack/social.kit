import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { getDb } from '@/lib/db/connection';
import type { SafeUser } from '@/lib/db/types';
import { generateToken, sha256, signPayload, verifySignedPayload } from './crypto';

export const SESSION_COOKIE_NAME = 'solvark_session';
export const CLIENT_GRANTS_COOKIE_NAME = 'solvark_client_grants';
const SESSION_TTL_DAYS = 7;

interface GrantCookiePayload {
  ids: string[];
  exp: number;
}

export function getClientIpFromHeaders(hdrs: Headers): string {
  const fwd = hdrs.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || '127.0.0.1';
  return hdrs.get('x-real-ip') || '127.0.0.1';
}

export async function createSession(userId: string): Promise<string> {
  const db = getDb();
  const rawToken = generateToken(32);
  const tokenHash = sha256(rawToken);
  const hdrs = await headers();
  const ip = getClientIpFromHeaders(hdrs);
  const ua = (hdrs.get('user-agent') || '').slice(0, 255);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);

  db.prepare(
    'INSERT INTO sessions (id, user_id, expires_at, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)'
  ).run(tokenHash, userId, expiresAt, ip, ua);

  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_DAYS * 86400,
  });

  return rawToken;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE_NAME)?.value;
  if (raw) {
    const db = getDb();
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sha256(raw));
  }
  jar.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<SafeUser | null> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.company, u.is_active, u.created_at, u.updated_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > datetime('now') AND u.is_active = 1`
    )
    .get(sha256(raw)) as SafeUser | undefined;

  return row ? { ...row } : null;
}

export async function requireAdminUser(): Promise<SafeUser | null> {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== 'ADMIN' && user.role !== 'EDITOR') return null;
  return user;
}

export async function getScopedGrantIds(): Promise<string[]> {
  const jar = await cookies();
  const raw = jar.get(CLIENT_GRANTS_COOKIE_NAME)?.value;
  if (!raw) return [];
  const parsed = verifySignedPayload<GrantCookiePayload>(raw);
  if (!parsed || !Array.isArray(parsed.ids) || parsed.exp < Date.now()) {
    return [];
  }
  return parsed.ids.filter((id) => typeof id === 'string' && id.length > 0);
}

export async function addScopedGrantCookie(permissionId: string): Promise<void> {
  const current = await getScopedGrantIds();
  const next = Array.from(new Set([...current, permissionId])).slice(-25);
  const signed = signPayload({
    ids: next,
    exp: Date.now() + 7 * 86400 * 1000,
  } satisfies GrantCookiePayload);

  const jar = await cookies();
  jar.set(CLIENT_GRANTS_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 86400,
  });
}

export function isTrustedSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (!origin || !host) return true; // non-browser API client or same-origin SSR
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export function newId(): string {
  return crypto.randomUUID();
}
