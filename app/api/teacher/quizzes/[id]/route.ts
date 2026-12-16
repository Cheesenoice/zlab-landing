import { all, one, remove, transaction, update } from '@/lib/api/db';
import { authorized, body, fail, json, STAFF, text, type IdContext } from '@/lib/api/http';
import { managedQuiz, questionsForQuiz, quizById, readQuestions, readQuiz, replaceQuestions, validateQuizScope } from '@/lib/api/quizzes';
import { writeFeedback } from '@/lib/api/feedback';

export async function GET(_request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    const quiz = managedQuiz(id, user);
    return json({
      quiz,
      questions: questionsForQuiz(id),
      attempts: all(`
        SELECT a.id, a.quiz_id, a.student_id, a.score, a.max_score, a.started_at, a.submitted_at,
          a.teacher_feedback, a.writing_text, a.word_count, a.rubric_json, a.grading_status, u.full_name AS student_name
        FROM quiz_attempts a
        JOIN users u ON u.id = a.student_id WHERE a.quiz_id = ?
        ORDER BY a.submitted_at DESC, a.started_at DESC, a.id`, id),
    });
  });
}

export async function PATCH(request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    const input = await body(request);
    if (input.attempt_id !== undefined || input.attemptId !== undefined) {
      const attemptId = text(input.attempt_id ?? input.attemptId, 'attempt_id');
      return transaction(() => {
        managedQuiz(id, user);
        return json({ attempt: writeFeedback(id, attemptId, input) });
      });
    }

    const fields = readQuiz(input, true);
    const questions = Object.hasOwn(input, 'questions') ? readQuestions(input.questions) : undefined;
    if (!questions && !Object.keys(fields).length) fail(400, 'No supported fields to update');

    return transaction(() => {
      const existing = managedQuiz(id, user);
      validateQuizScope(fields, existing, user);
      if (fields.class_id !== undefined && fields.class_id !== existing.class_id
        && one('SELECT id FROM quiz_attempts WHERE quiz_id = ? LIMIT 1', id)) {
        fail(409, 'A quiz with attempts cannot move to another class');
      }
      if ((fields.is_published ?? existing.is_published) === 1
        && (questions?.length ?? questionsForQuiz(id).length) === 0) {
        fail(400, 'A published quiz needs at least one question');
      }
      if (Object.keys(fields).length) update('quizzes', id, fields);
      if (questions) replaceQuestions(id, questions);
      return json({ quiz: quizById(id), questions: questionsForQuiz(id) });
    });
  });
}

export async function DELETE(_request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    return transaction(() => {
      managedQuiz(id, user);
      remove('quizzes', id);
      return json({ deleted: true });
    });
  });
}
