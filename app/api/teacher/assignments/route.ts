import { assignmentValues, findAssignment } from '@/lib/api/assignments';
import { all, insert, managedClass, now, transaction } from '@/lib/api/db';
import { authorized, body, json, STAFF, text } from '@/lib/api/http';

export async function GET(request: Request) {
  return authorized(STAFF, (user) => {
    const classId = new URL(request.url).searchParams.get('class_id') || null;
    if (classId) managedClass(classId, user);
    return json({
      assignments: all(`
        SELECT a.*, c.name AS class_name,
          (SELECT COUNT(*) FROM class_enrollments e WHERE e.class_id = a.class_id AND e.status = 'ACTIVE') AS enrolled_count,
          (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id = a.id) AS submission_count,
          (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id = a.id AND s.status = 'GRADED') AS graded_count
        FROM assignments a JOIN classes c ON c.id = a.class_id
        WHERE (? = 'ADMIN' OR c.teacher_id = ?) AND (? IS NULL OR a.class_id = ?)
        ORDER BY a.created_at DESC, a.id
      `, user.role, user.id, classId, classId),
    });
  });
}

export async function POST(request: Request) {
  return authorized(STAFF, async (user) => {
    const input = await body(request);
    const classId = text(input.class_id, 'class_id');
    const values = assignmentValues(input);
    const title = text(input.title, 'title', 200);
    const instructions = text(input.instructions_md, 'instructions_md', 100_000);
    return transaction(() => {
      managedClass(classId, user);
      const timestamp = now();
      const id = insert('assignments', {
        ...values, class_id: classId, title, instructions_md: instructions,
        created_by: user.id, created_at: timestamp, updated_at: timestamp,
      });
      return json({ assignment: findAssignment(id) }, 201);
    });
  });
}
