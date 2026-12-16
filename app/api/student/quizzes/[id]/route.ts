import { getSessionUser } from '@/lib/auth/session';
import { one } from '@/lib/api/db';
import { fail, json, respond, type IdContext } from '@/lib/api/http';
import { attemptReview, availableQuiz, publicQuestion, publicQuiz, questionsForQuiz, reviewDetails } from '@/lib/api/quizzes';
import type { QuizAttempt } from '@/lib/types/zlab';

export async function GET(request: Request, { params }: IdContext) {
  return respond(async () => {
    const { id } = await params;
    const user = await getSessionUser();
    const query = new URL(request.url).searchParams;
    const review = query.get('review') === '1';
    const attemptId = review ? query.get('attemptId') : null;
    if (review && !user) fail(401, 'Authentication required');
    if (review && user?.role !== 'STUDENT' && user?.role !== 'ADMIN') fail(403, 'Forbidden');
    const attempt = user ? one<QuizAttempt>(`
      SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NOT NULL
      AND (? IS NULL OR id = ?)
      ORDER BY submitted_at DESC, rowid DESC LIMIT 1
    `, id, user.id, attemptId, attemptId) : undefined;
    if (review && !attempt) {
      if (attemptId !== null) fail(404, 'Attempt not found');
      fail(403, 'Review requires your own submitted attempt');
    }
    const quiz = availableQuiz(id, user);
    const safeQuiz = publicQuiz(quiz);
    if (review && attempt) {
      const { answers_json, ...latestAttempt } = attempt;
      const questions = attemptReview(answers_json, id);
      const details = reviewDetails(quiz, questions);
      return json({ quiz: { ...safeQuiz, audio_script: details.audio_script }, questions, latest_attempt: latestAttempt, ...details });
    }
    return json({ quiz: safeQuiz, questions: questionsForQuiz(id).map(publicQuestion), has_submitted: Boolean(attempt) });
  });
}
