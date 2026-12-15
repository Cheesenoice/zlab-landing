import { randomUUID } from 'node:crypto';
import type { Quiz, QuizQuestion, SessionUser } from '@/lib/types/zlab';
import { notes, optional, readFields } from './admin';
import { all, isEnrolled, managedClass, one, run, type Values } from './db';
import { fail, flag, list, nullableText, number, object, text, type Input } from './http';
import { gradeQuestion } from '@/lib/practice/grading';

export type QuizRow = Omit<Quiz, 'is_sample' | 'is_published'> & {
  is_sample: 0 | 1;
  is_published: 0 | 1;
};
type DraftQuestion = {
  question_text: string;
  options: string[];
  correct_option: string;
  explanation: string | null;
  points: number;
  question_type: QuizQuestion['question_type'];
  section_label: string | null;
  accepted_answers_json: string | null;
};
type QuestionInput = DraftQuestion & { id?: string; order_index: number };

const quizFields = {
  class_id: optional(nullableText),
  title: text,
  subject: text,
  category: text,
  description: optional(notes),
  duration_minutes: (value: unknown, field: string) => number(value, field, 1, 1440, true),
  is_sample: optional(flag, 0),
  is_published: optional(flag, 0),
  skill_type: optional((value: unknown, field: string) => {
    if (!['GENERAL', 'READING', 'LISTENING', 'WRITING'].includes(String(value))) fail(400, `${field} is invalid`);
    return String(value);
  }, 'GENERAL'),
  passage_md: optional((value: unknown, field: string) => nullableText(value, field, 100_000)),
  audio_url: optional((value: unknown, field: string) => nullableText(value, field, 2000)),
  audio_script: optional((value: unknown, field: string) => nullableText(value, field, 100_000)),
  writing_prompt: optional((value: unknown, field: string) => nullableText(value, field, 20_000)),
  writing_min_words: optional((value: unknown, field: string) => value === null ? null : number(value, field, 1, 100_000, true)),
  sections_json: optional((value: unknown, field: string) => {
    if (value === null) return null;
    if (typeof value === 'string') { try { JSON.parse(value); return value; } catch { fail(400, `${field} must be valid JSON`); } }
    return JSON.stringify(value);
  }),
};

export const quizSelect = `
  SELECT q.*, (SELECT COUNT(*) FROM quiz_questions x WHERE x.quiz_id = q.id) AS question_count
  FROM quizzes q
`;

export function quizById(id: string) {
  const quiz = one<QuizRow>(`${quizSelect} WHERE q.id = ?`, id);
  if (!quiz) fail(404, 'Quiz not found');
  return quiz;
}

export function managedQuiz(id: string, user: SessionUser) {
  const quiz = quizById(id);
  if (quiz.class_id !== null) managedClass(quiz.class_id, user);
  else if (user.role !== 'ADMIN' && quiz.created_by !== user.id) fail(403, 'Quiz belongs to another teacher');
  return quiz;
}

export function availableQuiz(id: string, user: SessionUser | null) {
  const quiz = quizById(id);
  if (!quiz.is_published) fail(404, 'Quiz not found');
  if (user && user.role !== 'STUDENT' && user.role !== 'ADMIN') fail(403, 'Forbidden');
  if (quiz.is_sample) return quiz;
  if (!user) fail(401, 'Authentication required');
  if (user.role !== 'ADMIN' && (quiz.class_id === null || !isEnrolled(quiz.class_id, user.id))) {
    fail(403, 'Quiz is limited to enrolled students');
  }
  return quiz;
}

export function readQuiz(input: Input, partial: boolean): Values {
  const normalized = input.classId !== undefined && !Object.hasOwn(input, 'class_id')
    ? { ...input, class_id: input.classId }
    : input;
  return readFields(normalized, quizFields, partial);
}

export function validateQuizScope(fields: Values, existing: QuizRow | undefined, user: SessionUser) {
  const classId = Object.hasOwn(fields, 'class_id') ? fields.class_id : existing?.class_id ?? null;
  if (classId === null && (fields.is_sample ?? existing?.is_sample) !== 1) {
    fail(400, 'A non-sample quiz requires a class');
  }
  if (typeof classId === 'string') managedClass(classId, user);
}

export const optionKey = (index: number) => String.fromCharCode(65 + index);

export function readQuestions(value: unknown): QuestionInput[] {
  const questions = list(value, 'questions', 200).map((entry, index) => {
    const input = object(entry, 'question');
    let choices = input.options ?? input.options_json;
    if (typeof choices === 'string') {
      try {
        choices = JSON.parse(choices) as unknown;
      } catch {
        fail(400, 'options_json must contain an array');
      }
    }
    const questionType = input.question_type ?? 'MCQ';
    if (!['MCQ', 'TFNG', 'FILL_BLANK', 'MATCHING', 'ESSAY'].includes(String(questionType))) fail(400, 'question_type is invalid');
    const options = list(choices ?? [], 'options', 8).map((option, optionIndex) => {
      const label = text(option, 'option', 3000).replace(/^[A-H][.)]\s+/i, '');
      return `${optionKey(optionIndex)}. ${text(label, 'option', 3000)}`;
    });
    const rawCorrect = input.correct_option ?? input.correctOption;
    let correctOption = rawCorrect == null ? '' : text(rawCorrect, 'correct_option', 10_000);
    if (questionType === 'MCQ' || questionType === 'MATCHING') {
      if (options.length < 2) fail(400, 'Every choice question requires at least two options');
      correctOption = correctOption.toUpperCase();
      if (!options.some((_, i) => optionKey(i) === correctOption)) fail(400, 'correct_option must match an option');
    } else if (questionType === 'TFNG') {
      correctOption = correctOption.toUpperCase();
      if (!['TRUE', 'FALSE', 'NOT GIVEN'].includes(correctOption)) fail(400, 'TFNG correct_option is invalid');
    }
    let acceptedAnswers = input.accepted_answers_json ?? input.accepted_answers;
    if (Array.isArray(acceptedAnswers)) acceptedAnswers = JSON.stringify(acceptedAnswers);
    if (acceptedAnswers !== undefined && acceptedAnswers !== null && typeof acceptedAnswers !== 'string') fail(400, 'accepted_answers_json must be a JSON string array');
    if (typeof acceptedAnswers === 'string') {
      try { if (!Array.isArray(JSON.parse(acceptedAnswers))) fail(400, 'accepted_answers_json must be a JSON string array'); }
      catch { fail(400, 'accepted_answers_json must be valid JSON'); }
    }
    return {
      id: input.id === undefined ? undefined : text(input.id, 'question id', 200),
      order_index: input.order_index === undefined ? index + 1 : number(input.order_index, 'order_index', 1, 10_000, true),
      question_text: text(input.question_text ?? input.questionText, 'question_text', 10_000),
      options,
      correct_option: correctOption,
      explanation: nullableText(input.explanation ?? null, 'explanation', 10_000),
      points: number(input.points ?? 1, 'points', 1, 1000, true),
      question_type: questionType as QuizQuestion['question_type'],
      section_label: nullableText(input.section_label ?? null, 'section_label', 500),
      accepted_answers_json: (acceptedAnswers as string | null | undefined) ?? null,
    };
  });
  const ids = questions.flatMap((question) => question.id ? [question.id] : []);
  if (new Set(ids).size !== ids.length || new Set(questions.map((q) => q.order_index)).size !== questions.length) {
    fail(400, 'Question IDs and order_index values must be unique within a quiz');
  }
  return questions;
}

export function questionsForQuiz(id: string) {
  return all<QuizQuestion>('SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index, id', id);
}

export function replaceQuestions(id: string, questions: QuestionInput[]) {
  const existingIds = new Set(questionsForQuiz(id).map((q) => q.id));
  if (questions.some((q) => q.id && !existingIds.has(q.id))) fail(400, 'Question ID does not belong to this quiz');
  run('DELETE FROM quiz_questions WHERE quiz_id = ?', id);
  for (const question of questions) {
    run(`INSERT INTO quiz_questions
      (id, quiz_id, order_index, question_text, options_json, correct_option, explanation, points,
       question_type, section_label, accepted_answers_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    question.id ?? randomUUID(), id, question.order_index, question.question_text, JSON.stringify(question.options),
    question.correct_option, question.explanation, question.points, question.question_type,
    question.section_label, question.accepted_answers_json);
  }
}

export function publicQuestion(question: QuizQuestion) {
  const { id, order_index, question_text, options_json, points, question_type, section_label } = question;
  return { id, order_index, question_text, options_json, options: JSON.parse(options_json) as string[], points, question_type, section_label };
}

export function publicSectionsJson(value: string | null): string | null {
  if (!value) return value;
  try {
    const sections = JSON.parse(value) as unknown;
    if (!Array.isArray(sections)) return null;
    return JSON.stringify(sections.map((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return {};
      const section = entry as Record<string, unknown>;
      return Object.fromEntries(['id', 'label', 'instructions_md', 'passage_md', 'audio_url', 'writing_prompt', 'writing_min_words']
        .filter((key) => Object.hasOwn(section, key)).map((key) => [key, section[key]]));
    }));
  } catch { return null; }
}

export function reviewQuestion(question: QuizQuestion, answer: string | null) {
  const grade = gradeQuestion(question, answer);
  const isCorrect = grade.is_correct;
  let acceptedAnswers: string[] = [];
  if (question.accepted_answers_json) {
    try { acceptedAnswers = JSON.parse(question.accepted_answers_json) as string[]; } catch { acceptedAnswers = []; }
  } else if (question.question_type === 'FILL_BLANK') acceptedAnswers = question.correct_option.split('|');
  return {
    ...publicQuestion(question),
    answer,
    correct_option: question.correct_option,
    accepted_answers: acceptedAnswers,
    explanation: question.explanation,
    is_correct: isCorrect,
    awarded_points: grade.earned,
  };
}

export type Review = ReturnType<typeof reviewQuestion>[];

export function attemptReview(serialized: string, quizId: string): Review {
  const stored = JSON.parse(serialized) as { review?: Review };
  if (Array.isArray(stored.review)) return stored.review;
  // Legacy attempts may only contain a map of submitted answers.
  const answers = stored as Record<string, unknown>;
  return questionsForQuiz(quizId).flatMap((q) =>
    typeof answers[q.id] === 'string' ? [reviewQuestion(q, answers[q.id] as string)] : [],
  );
}
