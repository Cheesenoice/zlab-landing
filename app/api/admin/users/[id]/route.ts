import { accountFields, passwordHash, readFields } from '@/lib/api/admin';
import { one, remove, transaction, update, userColumns } from '@/lib/api/db';
import { ADMIN, authorized, body, fail, json, type IdContext } from '@/lib/api/http';
import type { UserRole, UserStatus } from '@/lib/types/zlab';

function getAccount(id: string) {
  const account = one<{ role: UserRole; status: UserStatus }>('SELECT role, status FROM users WHERE id = ?', id);
  if (!account) fail(404, 'User not found');
  return account;
}

function protectLastAdmin(id: string, account: ReturnType<typeof getAccount>) {
  if (account.role === 'ADMIN' && account.status === 'ACTIVE' && !one(
    "SELECT id FROM users WHERE id <> ? AND role = 'ADMIN' AND status = 'ACTIVE' LIMIT 1", id,
  )) fail(409, 'At least one active administrator is required');
}

export async function PATCH(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    const input = await body(request);
    const fields = readFields(input, accountFields, true);
    if (Object.hasOwn(input, 'password') || Object.hasOwn(input, 'newPassword')) {
      fields.password_hash = passwordHash(input.password ?? input.newPassword);
    }
    return transaction(() => {
      const account = getAccount(id);
      if (Object.hasOwn(input, 'toggleStatus')) {
        if (input.toggleStatus !== true || fields.status !== undefined) {
          fail(400, 'Use either status or toggleStatus: true');
        }
        fields.status = account.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      }
      if ((fields.role ?? account.role) !== 'ADMIN' || (fields.status ?? account.status) !== 'ACTIVE') {
        protectLastAdmin(id, account);
      }
      if (fields.role !== undefined && fields.role !== account.role) {
        if (account.role === 'TEACHER' && one('SELECT id FROM classes WHERE teacher_id = ? LIMIT 1', id)) {
          fail(409, 'Reassign the teacher’s classes before changing their role');
        }
        if (account.role === 'STUDENT' && one(`
          SELECT 1 FROM class_enrollments WHERE student_id = ?
          UNION ALL SELECT 1 FROM attendance_records WHERE student_id = ?
          UNION ALL SELECT 1 FROM quiz_attempts WHERE student_id = ?
          UNION ALL SELECT 1 FROM progress_reports WHERE student_id = ? LIMIT 1`, id, id, id, id)) {
          fail(409, 'A student with academic records cannot change roles');
        }
      }
      update('users', id, fields);
      return json({ user: one(`SELECT ${userColumns} FROM users WHERE id = ?`, id) });
    });
  });
}

export async function DELETE(_request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    return transaction(() => {
      protectLastAdmin(id, getAccount(id));
      remove('users', id);
      return json({ deleted: true });
    });
  });
}
