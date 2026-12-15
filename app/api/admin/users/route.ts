import { accountFields, passwordHash, readFields, roles } from '@/lib/api/admin';
import { all, insert, now, one, userColumns } from '@/lib/api/db';
import { ADMIN, authorized, body, choice, json } from '@/lib/api/http';

export async function GET(request: Request) {
  return authorized(ADMIN, () => {
    const query = new URL(request.url).searchParams;
    const rawRole = query.get('role');
    const role = rawRole === null ? null : choice(rawRole, 'role', roles);
    const search = (query.get('search') ?? query.get('q') ?? '').trim();
    return json({ users: all(`
      SELECT ${userColumns} FROM users
      WHERE (? IS NULL OR role = ?) AND (
        instr(lower(email), lower(?)) > 0 OR instr(lower(username), lower(?)) > 0
        OR instr(lower(full_name), lower(?)) > 0)
      ORDER BY full_name, id
    `, role, role, search, search, search) });
  });
}

export async function POST(request: Request) {
  return authorized(ADMIN, async () => {
    const input = await body(request);
    const fields = readFields(input, accountFields, false);
    const id = insert('users', { ...fields, password_hash: passwordHash(input.password), created_at: now() });
    return json({ user: one(`SELECT ${userColumns} FROM users WHERE id = ?`, id) }, 201);
  });
}
