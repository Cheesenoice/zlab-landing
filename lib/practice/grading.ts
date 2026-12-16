import type { PracticeQuestionType, QuizQuestion } from '@/lib/types/zlab';

export type GradeResult = { is_correct: boolean | null; earned: number };

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');

export const isBlankQuestion = (type: PracticeQuestionType) => type === 'FILL_BLANK' || type === 'NOTE_COMPLETION';

export function acceptedBlankAnswers(question: QuizQuestion): string[] {
  if (question.accepted_answers_json) {
    try {
      const parsed: unknown = JSON.parse(question.accepted_answers_json);
      if (Array.isArray(parsed)) {
        const answers = parsed.filter((value): value is string => typeof value === 'string' && Boolean(value.trim()));
        if (answers.length) return answers;
      }
    } catch { /* Fall back to the legacy answer column. */ }
  }
  return question.correct_option.split('|').filter((value) => Boolean(value.trim()));
}

export function gradeQuestion(question: QuizQuestion, studentAnswer: string | null | undefined): GradeResult {
  if (question.question_type === 'ESSAY') return { is_correct: null, earned: 0 };
  if (studentAnswer == null) return { is_correct: false, earned: 0 };
  const answer = normalize(studentAnswer);
  const accepted = isBlankQuestion(question.question_type) ? acceptedBlankAnswers(question) : [question.correct_option];
  const isCorrect = accepted.some((value) => normalize(value) === answer);
  return { is_correct: isCorrect, earned: isCorrect ? question.points : 0 };
}

export function computeIeltsReadingBand(correctCount: number, totalCount: number): number {
  if (!Number.isFinite(correctCount) || !Number.isFinite(totalCount) || totalCount <= 0) return 0;
  return Math.round(Math.min(1, Math.max(0, correctCount / totalCount)) * 18) / 2;
}

export type WritingBandCriteria = {
  task_response: number;
  coherence_cohesion: number;
  lexical_resource: number;
  grammatical_range: number;
};

export function computeWritingBand(rubric: WritingBandCriteria): number {
  return Math.round((rubric.task_response + rubric.coherence_cohesion + rubric.lexical_resource
    + rubric.grammatical_range) / 4 * 2) / 2;
}

export const writingCriteria = [
  ['task_response', 'Task Response'],
  ['coherence_cohesion', 'Coherence & Cohesion'],
  ['lexical_resource', 'Lexical Resource'],
  ['grammatical_range', 'Grammatical Range & Accuracy'],
] as const satisfies ReadonlyArray<readonly [keyof WritingBandCriteria, string]>;

export function readWritingRubric(value: string | null | undefined): WritingBandCriteria | null {
  if (!value) return null;
  try {
    const rubric = JSON.parse(value) as WritingBandCriteria | null;
    return rubric && writingCriteria.every(([key]) => Number.isFinite(rubric[key])) ? rubric : null;
  } catch { return null; }
}

export function countWords(value: string): number {
  return value.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}
