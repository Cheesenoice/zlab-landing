import type { Assignment, AssignmentSubmission, SessionUser } from '@/lib/types/zlab';
import { all, isEnrolled, managedClass, one, type Values } from './db';
import { choice, date, fail, nullableText, number, text, type Input } from './http';

type AssignmentWithClass = Assignment & { class_name: string };

const selectAssignment = `
  SELECT a.*, c.name AS class_name FROM assignments a JOIN classes c ON c.id = a.class_id
`;

export function findAssignment(id: string) {
  const assignment = one<AssignmentWithClass>(`${selectAssignment} WHERE a.id = ?`, id);
  if (!assignment) fail(404, 'Assignment not found');
  return assignment;
}

export function managedAssignment(id: string, user: SessionUser) {
  const assignment = findAssignment(id);
  managedClass(assignment.class_id, user);
  return assignment;
}

export function publishedAssignment(id: string, user: SessionUser) {
  const assignment = findAssignment(id);
  if (assignment.status !== 'PUBLISHED') fail(404, 'Assignment not found');
  if (!isEnrolled(assignment.class_id, user.id)) fail(403, 'Enrollment required');
  return assignment;
}

export function findSubmission(assignmentId: string, studentId: string) {
  return one<AssignmentSubmission>(`
    SELECT * FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?
  `, assignmentId, studentId) ?? null;
}

export function studentAssignments(userId: string) {
  const rows = all<AssignmentWithClass & { submission: string | null }>(`
    SELECT a.*, c.name AS class_name,
      CASE WHEN s.id IS NOT NULL THEN json_object(
        'id', s.id, 'assignment_id', s.assignment_id, 'student_id', s.student_id,
        'text_answer', s.text_answer, 'file_url', s.file_url, 'link_url', s.link_url,
        'submitted_at', s.submitted_at, 'status', s.status, 'score', s.score,
        'teacher_feedback', s.teacher_feedback, 'graded_by', s.graded_by, 'graded_at', s.graded_at
      ) END AS submission
    FROM assignments a
    JOIN classes c ON c.id = a.class_id
    LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
    WHERE a.status = 'PUBLISHED' AND EXISTS (
      SELECT 1 FROM class_enrollments e WHERE e.class_id = a.class_id AND e.student_id = ? AND e.status = 'ACTIVE'
    )
    ORDER BY a.due_at IS NULL, a.due_at, a.created_at DESC, a.id
  `, userId, userId);
  return rows.map(({ submission, ...assignment }) => ({
    ...assignment,
    submission: submission ? JSON.parse(submission) as AssignmentSubmission : null,
  }));
}

export function httpUrl(value: string, field: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    fail(400, `${field} must be an HTTP(S) URL`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    fail(400, `${field} must be an HTTP(S) URL`);
  }
  return url.href;
}

export function assignmentValues(input: Input): Values {
  const values: Values = {};
  if ('class_id' in input) values.class_id = text(input.class_id, 'class_id');
  if ('title' in input) values.title = text(input.title, 'title', 200);
  if ('instructions_md' in input) values.instructions_md = text(input.instructions_md, 'instructions_md', 100_000);
  if ('max_score' in input) {
    const maxScore = number(input.max_score, 'max_score', 0, Number.MAX_VALUE);
    if (maxScore === 0) fail(400, 'max_score must be greater than zero');
    values.max_score = maxScore;
  }
  if ('status' in input) values.status = choice(input.status, 'status', ['DRAFT', 'PUBLISHED', 'CLOSED']);
  if ('attachment_url' in input) {
    const url = nullableText(input.attachment_url, 'attachment_url', 2048);
    values.attachment_url = url && !/^\/uploads\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(url)
      ? httpUrl(url, 'attachment_url') : url;
  }
  if ('due_at' in input) {
    const dueAt = nullableText(input.due_at, 'due_at', 40);
    if (dueAt) {
      if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(dueAt)
        || !Number.isFinite(Date.parse(dueAt))) fail(400, 'due_at must be an ISO timestamp with a timezone');
      date(dueAt.slice(0, 10), 'due_at');
    }
    values.due_at = dueAt ? new Date(dueAt).toISOString() : null;
  }
  return values;
}
