import { randomUUID } from 'node:crypto';
import type { Quiz, QuizQuestion, SessionUser } from '@/lib/types/zlab';
import { notes, optional, readFields } from './admin';
import { all, isEnrolled, managedClass, one, run, type Values } from './db';
import { fail, flag, list, nullableText, number, object, text, type Input } from './http';
import { acceptedBlankAnswers, computeIeltsReadingBand, gradeQuestion, isBlankQuestion } from '@/lib/practice/grading';
import { isLinearExplanation, isPracticeVocabulary } from '@/lib/practice/import-schema';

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
type QuestionInput = DraftQuestion & { id?: string; order_index: number }
  & Partial<Pick<QuizQuestion, 'evidence_id' | 'evidence_paragraph' | 'evidence_quote' | 'explanation_steps_json'>>;

function parseJson(value: string | null | undefined): unknown {
  try { return value ? JSON.parse(value) as unknown : null; }
  catch { return null; }
}

function validatedJson(value: unknown, field: string, validate: (value: unknown) => boolean) {
  if (value === null) return null;
  const parsed = typeof value === 'string' ? parseJson(value) : value;
  if (!validate(parsed)) fail(400, `${field} has an invalid structure`);
  return JSON.stringify(parsed);
}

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
  note_template_md: optional((value: unknown, field: string) => nullableText(value, field, 100_000)),
  test_code: optional(nullableText),
  difficulty_label: optional(nullableText),
  vocabulary_json: optional((value: unknown, field: string) => validatedJson(value, field, isPracticeVocabulary)),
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
  const quiz = one<QuizRow & { question_count: number }>(`${quizSelect} WHERE q.id = ?`, id);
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
  const normalized = { ...input };
  if (input.classId !== undefined && !Object.hasOwn(input, 'class_id')) normalized.class_id = input.classId;
  if (Object.hasOwn(input, 'vocabulary') && !Object.hasOwn(input, 'vocabulary_json')) normalized.vocabulary_json = input.vocabulary;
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
    if (!['MCQ', 'TFNG', 'FILL_BLANK', 'NOTE_COMPLETION', 'MATCHING', 'ESSAY'].includes(String(questionType))) fail(400, 'question_type is invalid');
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
      const parsed = parseJson(acceptedAnswers);
      if (!Array.isArray(parsed) || parsed.some((answer) => typeof answer !== 'string' || !answer.trim())) {
        fail(400, 'accepted_answers_json must be a JSON string array');
      }
    }
    const explanationSteps = Object.hasOwn(input, 'explanation_steps_json') ? input.explanation_steps_json : input.explanation_steps;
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
      evidence_id: input.evidence_id === undefined ? undefined : nullableText(input.evidence_id, 'evidence_id', 500),
      evidence_paragraph: input.evidence_paragraph == null ? input.evidence_paragraph : number(input.evidence_paragraph,
        'evidence_paragraph', 1, Number.MAX_SAFE_INTEGER, true),
      evidence_quote: input.evidence_quote === undefined ? undefined : nullableText(input.evidence_quote, 'evidence_quote', 100_000),
      explanation_steps_json: explanationSteps === undefined ? undefined
        : validatedJson(explanationSteps, 'explanation_steps_json', isLinearExplanation),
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
  const existing = new Map(questionsForQuiz(id).map((q) => [q.id, q]));
  if (questions.some((q) => q.id && !existing.has(q.id))) fail(400, 'Question ID does not belong to this quiz');
  run('DELETE FROM quiz_questions WHERE quiz_id = ?', id);
  for (const question of questions) {
    const previous = question.id ? existing.get(question.id) : undefined;
    run(`INSERT INTO quiz_questions
      (id, quiz_id, order_index, question_text, options_json, correct_option, explanation, points,
       question_type, section_label, accepted_answers_json, evidence_id, evidence_paragraph, evidence_quote,
       explanation_steps_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    question.id ?? randomUUID(), id, question.order_index, question.question_text, JSON.stringify(question.options),
    question.correct_option, question.explanation, question.points, question.question_type,
    question.section_label, question.accepted_answers_json,
    question.evidence_id === undefined ? previous?.evidence_id ?? null : question.evidence_id,
    question.evidence_paragraph === undefined ? previous?.evidence_paragraph ?? null : question.evidence_paragraph,
    question.evidence_quote === undefined ? previous?.evidence_quote ?? null : question.evidence_quote,
    question.explanation_steps_json === undefined ? previous?.explanation_steps_json ?? null : question.explanation_steps_json);
  }
}

export function extractHintText(explanationStepsJson: string | null | undefined): string | null {
  const parsed = parseJson(explanationStepsJson);
  if (!isLinearExplanation(parsed)) return null;
  const lines = parsed.steps.slice(0, 2)
    .map((step) => step.body.trim())
    .filter(Boolean);
  return lines.length ? lines.join('\n') : null;
}

export function publicQuestion(question: QuizQuestion) {
  const { id, order_index, question_text, options_json, points, question_type, section_label, evidence_paragraph, evidence_quote, explanation_steps_json } = question;
  const options = publicOptions(options_json);
  return {
    id, order_index, question_text, options_json: JSON.stringify(options), options, points, question_type, section_label,
    evidence_paragraph: evidence_paragraph ?? null,
    evidence_quote: evidence_quote ?? null,
    hint_text: extractHintText(explanation_steps_json),
  };
}

export function publicOptions(serialized: string): string[] {
  const options = parseJson(serialized);
  return Array.isArray(options) ? options.filter((option): option is string => typeof option === 'string') : [];
}

export function publicSectionsJson(value: string | null): string | null {
  const sections = parseJson(value);
  if (!Array.isArray(sections)) return null;
  return JSON.stringify(sections.map((entry: unknown) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return {};
    const section = entry as Record<string, unknown>;
    return Object.fromEntries(['id', 'label', 'instructions_md', 'passage_md', 'audio_url', 'writing_prompt', 'writing_min_words']
      .filter((key) => section[key] === null || typeof section[key] === (key === 'writing_min_words' ? 'number' : 'string'))
      .map((key) => [key, section[key]]));
  }));
}

export function publicQuiz(quiz: QuizRow) {
  const { id, title, subject, category, description, duration_minutes, skill_type, passage_md, audio_url,
    writing_prompt, writing_min_words, test_code, difficulty_label, note_template_md } = quiz;
  return { id, title, subject, category, description, duration_minutes, skill_type, passage_md, audio_url,
    writing_prompt, writing_min_words, test_code, difficulty_label, note_template_md,
    sections_json: publicSectionsJson(quiz.sections_json) };
}

function evidenceReview(question?: QuizQuestion) {
  const steps = parseJson(question?.explanation_steps_json);
  return {
    evidence_id: question?.evidence_id ?? null,
    evidence_paragraph: question?.evidence_paragraph ?? null,
    evidence_quote: question?.evidence_quote ?? null,
    explanation_steps: isLinearExplanation(steps) ? steps : null,
  };
}

export function reviewQuestion(question: QuizQuestion, answer: string | null) {
  const grade = gradeQuestion(question, answer);
  return {
    ...publicQuestion(question),
    ...evidenceReview(question),
    answer,
    correct_option: question.correct_option,
    accepted_answers: isBlankQuestion(question.question_type) ? acceptedBlankAnswers(question) : [],
    explanation: question.explanation,
    is_correct: grade.is_correct,
    awarded_points: grade.earned,
  };
}

export type Review = ReturnType<typeof reviewQuestion>[];

export function reviewDetails(quiz: QuizRow, review: Review) {
  const vocabulary = parseJson(quiz.vocabulary_json);
  return {
    band_score: quiz.skill_type === 'WRITING' ? null : computeIeltsReadingBand(
      review.filter((question) => question.is_correct === true).length,
      review.filter((question) => question.is_correct !== null).length),
    vocabulary: isPracticeVocabulary(vocabulary) ? vocabulary : [],
    audio_script: quiz.audio_script,
  };
}

export function attemptReview(serialized: string, quizId: string): Review {
  const stored = parseJson(serialized) as { answers?: Record<string, unknown>; review?: Review } | null;
  const questions = questionsForQuiz(quizId);
  if (Array.isArray(stored?.review)) {
    const questionsById = new Map(questions.map((question) => [question.id, question]));
    return stored.review.map((question) => ({ ...evidenceReview(questionsById.get(question.id)), ...question }));
  }
  // Legacy attempts may only contain a map of submitted answers.
  const answers = stored?.answers ?? stored as Record<string, unknown> | null;
  return questions.map((question) => {
    const answer = answers?.[question.id];
    return reviewQuestion(question, typeof answer === 'string' ? answer : null);
  });
}
