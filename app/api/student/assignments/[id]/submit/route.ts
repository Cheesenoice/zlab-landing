import { randomUUID } from 'node:crypto';
import { findSubmission, httpUrl, publishedAssignment } from '@/lib/api/assignments';
import { now, run, transaction } from '@/lib/api/db';
import { authorized, body, fail, json, nullableText, STUDENT, type IdContext } from '@/lib/api/http';
import { ownsPrivateUpload } from '@/lib/api/private-uploads';

export async function POST(request: Request, { params }: IdContext) {
  return authorized(STUDENT, async (user) => {
    const { id } = await params;
    const input = await body(request);
    const answer = nullableText(input.text_answer ?? null, 'text_answer', 100_000);
    const link = nullableText(input.link_url ?? null, 'link_url', 2048);
    const file = nullableText(input.file_url ?? null, 'file_url', 2048);
    const linkUrl = link ? httpUrl(link, 'link_url') : null;
    if (!answer && !linkUrl && !file) fail(400, 'Submission must include an answer, link, or file');
    return transaction(() => {
      const assignment = publishedAssignment(id, user);
      if (file && !ownsPrivateUpload(file, user.id)) fail(403, 'File must belong to the submitting user');
      const submittedAt = now();
      const status = assignment.due_at && Date.parse(submittedAt) > Date.parse(assignment.due_at) ? 'LATE' : 'SUBMITTED';
      run(`
        INSERT INTO assignment_submissions
          (id, assignment_id, student_id, text_answer, link_url, file_url, submitted_at, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (assignment_id, student_id) DO UPDATE SET
          text_answer = excluded.text_answer, link_url = excluded.link_url, file_url = excluded.file_url,
          submitted_at = excluded.submitted_at, status = excluded.status,
          score = NULL, teacher_feedback = NULL, graded_by = NULL, graded_at = NULL
      `, randomUUID(), id, user.id, answer, linkUrl, file, submittedAt, status);
      return json({ submission: findSubmission(id, user.id) });
    });
  });
}
