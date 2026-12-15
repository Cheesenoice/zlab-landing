import { managedAssignment } from '@/lib/api/assignments';
import { now, one, run, transaction } from '@/lib/api/db';
import { authorized, body, fail, json, nullableText, number, STAFF } from '@/lib/api/http';
import type { AssignmentSubmission } from '@/lib/types/zlab';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; submissionId: string }> }) {
  return authorized(STAFF, async (user) => {
    const { id, submissionId } = await params;
    const input = await body(request);
    const feedback = nullableText(input.teacher_feedback ?? null, 'teacher_feedback', 20_000);
    return transaction(() => {
      const assignment = managedAssignment(id, user);
      const score = number(input.score, 'score', 0, assignment.max_score);
      const result = run(`
        UPDATE assignment_submissions
        SET score = ?, teacher_feedback = ?, status = 'GRADED', graded_by = ?, graded_at = ?
        WHERE id = ? AND assignment_id = ?
      `, score, feedback, user.id, now(), submissionId, id);
      if (!result.changes) fail(404, 'Submission not found');
      return json({ submission: one<AssignmentSubmission>('SELECT * FROM assignment_submissions WHERE id = ?', submissionId) });
    });
  });
}
