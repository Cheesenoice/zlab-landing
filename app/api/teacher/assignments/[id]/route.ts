import { assignmentValues, findAssignment, managedAssignment } from '@/lib/api/assignments';
import { all, managedClass, now, one, remove, roster, transaction, update } from '@/lib/api/db';
import { authorized, body, fail, json, STAFF, type IdContext } from '@/lib/api/http';
import type { AssignmentSubmission } from '@/lib/types/zlab';

export async function GET(_request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    const assignment = managedAssignment(id, user);
    const submissions = all<AssignmentSubmission>('SELECT * FROM assignment_submissions WHERE assignment_id = ?', id);
    const byStudent = new Map(submissions.map((submission) => [submission.student_id, submission]));
    return json({
      assignment,
      roster: roster(assignment.class_id).map((student) => {
        const submission = byStudent.get(String(student.student_id)) ?? null;
        return { ...student, status: submission?.status ?? 'MISSING', submission };
      }),
    });
  });
}

export async function PATCH(request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    const values = assignmentValues(await body(request));
    if (!Object.keys(values).length) fail(400, 'No supported fields to update');
    return transaction(() => {
      const assignment = managedAssignment(id, user);
      if (typeof values.class_id === 'string' && values.class_id !== assignment.class_id) {
        managedClass(values.class_id, user);
        if (one('SELECT 1 FROM assignment_submissions WHERE assignment_id = ? LIMIT 1', id)) {
          fail(409, 'Cannot move an assignment with submissions');
        }
      }
      if (typeof values.max_score === 'number' && values.max_score < assignment.max_score
        && one('SELECT 1 FROM assignment_submissions WHERE assignment_id = ? AND score > ? LIMIT 1', id, values.max_score)) {
        fail(409, 'Maximum score cannot be lower than an existing grade');
      }
      update('assignments', id, { ...values, updated_at: now() });
      return json({ assignment: findAssignment(id) });
    });
  });
}

export async function DELETE(_request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    return transaction(() => {
      managedAssignment(id, user);
      remove('assignments', id);
      return json({ success: true });
    });
  });
}
