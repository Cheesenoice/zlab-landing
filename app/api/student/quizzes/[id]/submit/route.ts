import { randomUUID } from 'node:crypto';
import { getSessionUser } from '@/lib/auth/session';
import { now, run, transaction } from '@/lib/api/db';
import { body, date, fail, json, object, respond, text, type IdContext } from '@/lib/api/http';
import { availableQuiz, questionsForQuiz, reviewQuestion } from '@/lib/api/quizzes';
import { gradeQuestion } from '@/lib/practice/grading';

function startTime(input: unknown, submittedAt: string): string {
  if (input === undefined) return submittedAt;
  const raw = text(input, 'startedAt', 40);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/i.test(raw)) fail(400, 'startedAt must be an ISO timestamp with a timezone');
  date(raw.slice(0, 10), 'startedAt date');
  const stamp = new Date(raw);
  if (!Number.isFinite(stamp.valueOf()) || stamp.valueOf() > Date.parse(submittedAt)) fail(400, 'startedAt must be a valid timestamp at or before submission');
  return stamp.toISOString();
}

function wordCount(value: string): number {
  return value.trim().match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

export async function POST(request: Request, { params }: IdContext) {
  return respond(async () => {
    const { id } = await params;
    const user = await getSessionUser();
    const quiz = availableQuiz(id, user);
    const input = await body(request);
    const submittedAt = now();
    const startedAt = startTime(input.startedAt, submittedAt);
    const rawAnswers = object(input.answers ?? {}, 'answers');
    const answers: Record<string, string> = {};
    for (const [questionId, value] of Object.entries(rawAnswers)) {
      if (typeof value !== 'string') fail(400, 'Each answer must be a string');
      if (value.trim()) answers[questionId] = text(value, 'answer', 20_000);
    }
    const writingText = input.writing_text === undefined ? '' : text(input.writing_text, 'writing_text', 100_000, false);
    if (quiz.skill_type === 'WRITING' && !writingText.trim()) fail(400, 'writing_text is required for a writing practice');

    return transaction(() => {
      const currentQuiz = availableQuiz(id, user);
      const questions = questionsForQuiz(id);
      if (!questions.length) fail(409, 'Quiz has no questions');
      const questionsById = new Map(questions.map((question) => [question.id, question]));
      for (const questionId of Object.keys(answers)) if (!questionsById.has(questionId)) fail(400, 'An answer references a question outside this quiz');
      const writing = currentQuiz.skill_type === 'WRITING';
      const review = questions.map((question) => {
        const answer = answers[question.id] ?? null;
        if (writing) return { ...reviewQuestion(question, answer), is_correct: null, awarded_points: 0 };
        const grade = gradeQuestion(question, answer);
        return { ...reviewQuestion(question, answer), is_correct: grade.is_correct, awarded_points: grade.earned };
      });
      const score = writing ? null : review.reduce((sum, question) => sum + question.awarded_points, 0);
      const maxScore = writing ? 9 : review.reduce((sum, question) => sum + question.points, 0);
      const attemptId = user ? randomUUID() : null;
      if (user && attemptId) {
        run(`INSERT INTO quiz_attempts
          (id, quiz_id, student_id, answers_json, score, max_score, started_at, submitted_at,
           writing_text, word_count, grading_status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, attemptId, id, user.id, JSON.stringify({ answers, review }),
        score, maxScore, startedAt, submittedAt, writing ? writingText : null,
        writing ? wordCount(writingText) : null, writing ? 'PENDING_REVIEW' : 'AUTO_GRADED');
      }
      return json({ attemptId, score, maxScore, grading_status: writing ? 'PENDING_REVIEW' : 'AUTO_GRADED',
        word_count: writing ? wordCount(writingText) : null, review,
        audio_script: currentQuiz.skill_type === 'LISTENING' ? currentQuiz.audio_script : null }, attemptId ? 201 : 200);
    });
  });
}
