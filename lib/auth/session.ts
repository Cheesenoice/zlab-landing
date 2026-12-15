import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/client';
import type { SessionUser, UserRole, UserStatus } from '@/lib/types/zlab';

const SECRET = process.env.ZLAB_AUTH_SECRET || 'zlab-local-dev-secret-2026';
const COOKIE_NAME = 'zlab_session';
type SessionPayload = SessionUser & { exp: number };

function sign(value: string): string {
  return createHmac('sha256', SECRET).update(value).digest('base64url');
}

export function createSessionToken(payload: SessionUser & { exp?: number }): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: payload.exp ?? Date.now() + 7 * 86400_000 })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(body));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (!payload.id || !payload.email || !payload.username || !payload.full_name || !payload.exp || payload.exp <= Date.now()) return null;
    if (!['STUDENT', 'TEACHER', 'ADMIN'].includes(payload.role as string)) return null;
    return payload as SessionPayload;
  } catch { return null; }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const session = verifySessionToken(token);
  if (!session) return null;
  const row = getDb().prepare('SELECT id, email, username, full_name, role FROM users WHERE id = ? AND status = ?').get(session.id, 'ACTIVE') as (SessionUser & { role: UserRole; status: UserStatus }) | undefined;
  return row ? { id: row.id, email: row.email, username: row.username, full_name: row.full_name, role: row.role } : null;
}

export async function requireRole(roles: readonly UserRole[]): Promise<{ user: SessionUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }> {
  const user = await getSessionUser();
  if (!user) return { errorResponse: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
  if (!roles.includes(user.role)) return { errorResponse: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  return { user };
}
