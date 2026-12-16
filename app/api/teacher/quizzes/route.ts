import { all, insert, now, transaction } from '@/lib/api/db';
import { authorized, body, fail, json, STAFF } from '@/lib/api/http';
import { publicQuiz, quizById, quizSelect, readQuestions, readQuiz, replaceQuestions, validateQuizScope, type QuizRow } from '@/lib/api/quizzes';

function quizSummary(quiz: QuizRow & { question_count: number }) {
  const { class_id, is_sample, is_published, created_by, created_at, question_count } = quiz;
  return { ...publicQuiz(quiz), class_id, is_sample, is_published, created_by, created_at, question_count };
}

export async function GET(request: Request) {
  return authorized(STAFF, (user) => {
    const query = new URL(request.url).searchParams;
    const classId = query.get('classId') ?? query.get('class_id');
    return json({ quizzes: all<QuizRow & { question_count: number }>(`${quizSelect} LEFT JOIN classes c ON c.id = q.class_id
      WHERE (? = 'ADMIN' OR c.teacher_id = ? OR (q.class_id IS NULL AND q.created_by = ?))
        AND (? IS NULL OR q.class_id = ?)
      ORDER BY q.created_at DESC, q.id`, user.role, user.id, user.id, classId, classId).map(quizSummary) });
  });
}

export async function POST(request: Request) {
  return authorized(STAFF, async (user) => {
    const input = await body(request);
    const fields = readQuiz(input, false);
    const questions = readQuestions(input.questions ?? []);
    if (fields.is_published === 1 && questions.length === 0) fail(400, 'A published quiz needs at least one question');
    return transaction(() => {
      validateQuizScope(fields, undefined, user);
      const id = insert('quizzes', { ...fields, created_by: user.id, created_at: now() });
      replaceQuestions(id, questions);
      return json({ quiz: quizSummary(quizById(id)) }, 201);
    });
  });
}
