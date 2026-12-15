import { one, run } from './db';
import { fail, nullableText, type Input } from './http';

export function writeFeedback(quizId: string, attemptId: string, input: Input) {
  const value = Object.hasOwn(input, 'teacher_feedback') ? input.teacher_feedback : input.feedback;
  const feedback = nullableText(value, 'teacher_feedback', 10_000);
  const result = run(`UPDATE quiz_attempts SET teacher_feedback = ?
    WHERE id = ? AND quiz_id = ?`, feedback, attemptId, quizId);
  if (!result.changes) fail(404, 'Attempt not found');
  return one(`SELECT id, quiz_id, student_id, score, max_score, started_at, submitted_at, teacher_feedback
    FROM quiz_attempts WHERE id = ?`, attemptId);
}
