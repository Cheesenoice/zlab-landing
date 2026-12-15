import { one, run } from './db';
import { fail, nullableText, type Input } from './http';
import { computeWritingBand } from '@/lib/practice/grading';

export function writeFeedback(quizId: string, attemptId: string, input: Input) {
  const value = Object.hasOwn(input, 'teacher_feedback') ? input.teacher_feedback : input.feedback;
  const feedback = nullableText(value, 'teacher_feedback', 10_000);
  let rubricJson: string | undefined;
  let score: number | undefined;
  if (input.rubric_json !== undefined || input.rubric !== undefined) {
    const raw = input.rubric_json ?? input.rubric;
    let rubric: unknown = raw;
    if (typeof raw === 'string') {
      try { rubric = JSON.parse(raw) as unknown; } catch { fail(400, 'rubric_json must be valid JSON'); }
    }
    if (!rubric || typeof rubric !== 'object' || Array.isArray(rubric)) fail(400, 'rubric_json must be an object');
    const data = rubric as Record<string, unknown>;
    const criteria = ['task_response', 'coherence_cohesion', 'lexical_resource', 'grammatical_range'] as const;
    for (const criterion of criteria) if (typeof data[criterion] !== 'number' || !Number.isFinite(data[criterion]) || Number(data[criterion]) < 0 || Number(data[criterion]) > 9) fail(400, `rubric_json.${criterion} must be between 0 and 9`);
    score = computeWritingBand(data as { task_response: number; coherence_cohesion: number; lexical_resource: number; grammatical_range: number });
    rubricJson = JSON.stringify(data);
  }
  const result = run(`UPDATE quiz_attempts SET teacher_feedback = ?,
      rubric_json = COALESCE(?, rubric_json), score = COALESCE(?, score),
      grading_status = CASE WHEN ? IS NULL THEN grading_status ELSE 'GRADED' END
    WHERE id = ? AND quiz_id = ?`, feedback, rubricJson ?? null, score ?? null, rubricJson ?? null, attemptId, quizId);
  if (!result.changes) fail(404, 'Attempt not found');
  return one(`SELECT id, quiz_id, student_id, score, max_score, started_at, submitted_at, teacher_feedback
    , writing_text, word_count, rubric_json, grading_status
    FROM quiz_attempts WHERE id = ?`, attemptId);
}
