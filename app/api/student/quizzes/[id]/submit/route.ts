import { randomUUID } from 'node:crypto';
import { getSessionUser } from '@/lib/auth/session';
import { now, run, transaction } from '@/lib/api/db';
import { body, date, fail, json, object, respond, text, type IdContext } from '@/lib/api/http';
import { availableQuiz, optionKey, questionsForQuiz, reviewQuestion } from '@/lib/api/quizzes';

function startTime(input: unknown, submittedAt: string): string {
  if (input === undefined) return submittedAt;
  const raw = text(input, 'startedAt', 40);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/i.test(raw)) {
    fail(400, 'startedAt must be an ISO timestamp with a timezone');
  }
  date(raw.slice(0, 10), 'startedAt date');
  const stamp = new Date(raw);
  if (!Number.isFinite(stamp.valueOf()) || stamp.valueOf() > Date.parse(submittedAt)) {
    fail(400, 'startedAt must be a valid timestamp at or before submission');
  }
  return stamp.toISOString();
}

export async function POST(request: Request, { params }: IdContext) {
  return respond(async () => {
    const { id } = await params;
    const user = await getSessionUser();
    availableQuiz(id, user);
    const input = await body(request);
    const submittedAt = now();
    const startedAt = startTime(input.startedAt, submittedAt);
    const answers = Object.fromEntries(Object.entries(object(input.answers, 'answers')).map(([questionId, value]) => [
      questionId, text(value, 'answer', 1).toUpperCase(),
    ]));

    return transaction(() => {
      availableQuiz(id, user);
      const questions = questionsForQuiz(id);
      if (!questions.length) fail(409, 'Quiz has no questions');
      const questionsById = new Map(questions.map((q) => [q.id, q]));
      for (const [questionId, answer] of Object.entries(answers)) {
        const question = questionsById.get(questionId);
        if (!question) fail(400, 'An answer references a question outside this quiz');
        const options = JSON.parse(question.options_json) as unknown[];
        if (!options.some((_, index) => optionKey(index) === answer)) fail(400, 'An answer does not match a quiz option');
      }

      const review = questions.map((question) => reviewQuestion(
        question, Object.hasOwn(answers, question.id) ? answers[question.id] : null,
      ));
      const score = review.reduce((sum, question) => sum + question.awarded_points, 0);
      const maxScore = review.reduce((sum, question) => sum + question.points, 0);
      const attemptId = user ? randomUUID() : null;
      if (user && attemptId) {
        run(`INSERT INTO quiz_attempts
          (id, quiz_id, student_id, answers_json, score, max_score, started_at, submitted_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        attemptId, id, user.id, JSON.stringify({ answers, review }), score, maxScore, startedAt, submittedAt);
      }
      return json({ attemptId, score, maxScore, review }, attemptId ? 201 : 200);
    });
  });
}
