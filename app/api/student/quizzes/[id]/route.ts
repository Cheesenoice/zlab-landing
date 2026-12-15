import { getSessionUser } from '@/lib/auth/session';
import { one } from '@/lib/api/db';
import { fail, json, respond, type IdContext } from '@/lib/api/http';
import { attemptReview, availableQuiz, publicQuestion, publicSectionsJson, questionsForQuiz } from '@/lib/api/quizzes';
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
    if (review && attempt) {
      const { answers_json, ...latestAttempt } = attempt;
      const quiz = availableQuiz(id, user);
      return json({ quiz: { id: quiz.id, title: quiz.title, subject: quiz.subject, category: quiz.category,
        description: quiz.description, duration_minutes: quiz.duration_minutes, skill_type: quiz.skill_type,
        passage_md: quiz.passage_md, audio_url: quiz.audio_url, audio_script: quiz.skill_type === 'LISTENING' ? quiz.audio_script : null,
        writing_prompt: quiz.writing_prompt, writing_min_words: quiz.writing_min_words, sections_json: publicSectionsJson(quiz.sections_json) },
        questions: attemptReview(answers_json, id), latest_attempt: latestAttempt });
    }
    const quiz = availableQuiz(id, user);
    const safeQuiz = { id: quiz.id, title: quiz.title, subject: quiz.subject, category: quiz.category,
      description: quiz.description, duration_minutes: quiz.duration_minutes, skill_type: quiz.skill_type,
      passage_md: quiz.passage_md, audio_url: quiz.audio_url, writing_prompt: quiz.writing_prompt,
      writing_min_words: quiz.writing_min_words, sections_json: publicSectionsJson(quiz.sections_json) };
    return json({ quiz: safeQuiz, questions: questionsForQuiz(id).map(publicQuestion), has_submitted: Boolean(attempt) });
  });
}
