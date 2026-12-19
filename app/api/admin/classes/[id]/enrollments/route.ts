import { randomUUID } from 'node:crypto';
import { isEnrolled, managedClass, now, one, requireActiveStudent, run, transaction } from '@/lib/api/db';
import { ADMIN, authorized, body, fail, json, text, type IdContext } from '@/lib/api/http';

export async function POST(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async (user) => {
    const { id } = await params;
    const input = await body(request);
    const studentId = text(input.student_id ?? input.studentId, 'student_id');
    const allowOverflow = Boolean(input.allow_overflow ?? input.allowOverflow ?? input.force);
    return transaction(() => {
      const item = managedClass(id, user);
      requireActiveStudent(studentId);
      if (isEnrolled(id, studentId)) fail(409, 'Student is already enrolled');
      if (item.status === 'COMPLETED') fail(409, 'Class is completed');
      const maxCap = Number(item.max_students);
      const hardLimit = allowOverflow ? maxCap + 4 : maxCap;
      if (item.enrolled_count >= hardLimit) {
        fail(409, allowOverflow ? 'Class reached maximum flex capacity (+4)' : 'Class is full');
      }
      run(`INSERT INTO class_enrollments (id, class_id, student_id, enrolled_at, status)
        VALUES (?, ?, ?, ?, 'ACTIVE')
        ON CONFLICT(class_id, student_id) DO UPDATE SET status = 'ACTIVE', enrolled_at = excluded.enrolled_at`,
      randomUUID(), id, studentId, now());
      return json({ enrollment: one(
        'SELECT * FROM class_enrollments WHERE class_id = ? AND student_id = ?', id, studentId,
      ) }, 201);
    });
  });
}

export async function DELETE(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async (user) => {
    const { id } = await params;
    const query = new URL(request.url).searchParams;
    const queryId = query.get('studentId') ?? query.get('student_id');
    const input = queryId === null ? await body(request) : {};
    const studentId = text(queryId ?? input.student_id ?? input.studentId, 'student_id');
    return transaction(() => {
      managedClass(id, user);
      const result = run(`UPDATE class_enrollments SET status = 'DROPPED'
        WHERE class_id = ? AND student_id = ? AND status = 'ACTIVE'`, id, studentId);
      if (!result.changes) fail(404, 'Active enrollment not found');
      return json({ removed: true });
    });
  });
}
