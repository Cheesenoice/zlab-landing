import { verifyPassword } from '@/lib/auth/password';
import { createSessionToken } from '@/lib/auth/session';
import { one } from '@/lib/api/db';
import { body, fail, json, respond, text } from '@/lib/api/http';
import type { SessionUser } from '@/lib/types/zlab';

const cookieLifetime = 7 * 24 * 60 * 60;

export async function POST(request: Request) {
  return respond(async () => {
    const input = await body(request);
    const identifier = text(input.email ?? input.username ?? input.identifier, 'email or username', 254).toLowerCase();
    const password = text(input.password, 'password', 1024, false);
    const account = one<SessionUser & { password_hash: string; status: string }>(`
      SELECT id, email, username, full_name, role, password_hash, status
      FROM users WHERE lower(email) = ? OR lower(username) = ?
      ORDER BY CASE WHEN lower(email) = ? THEN 0 ELSE 1 END LIMIT 1
    `, identifier, identifier, identifier);
    if (!account || !verifyPassword(password, account.password_hash) || account.status !== 'ACTIVE') {
      fail(401, 'Invalid credentials');
    }
    const { id, email, username, full_name, role } = account;
    const user = { id, email, username, full_name, role };
    const response = json({ user });
    response.cookies.set('zlab_session', createSessionToken(user), {
      httpOnly: true,
      secure: new URL(request.url).protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: cookieLifetime,
    });
    return response;
  });
}
