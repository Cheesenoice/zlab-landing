import type { QuizQuestion } from '@/lib/types/zlab';

export type GradeResult = { is_correct: boolean | null; earned: number };

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');

export function gradeQuestion(question: QuizQuestion, studentAnswer: string | null | undefined): GradeResult {
  if (question.question_type === 'ESSAY') return { is_correct: null, earned: 0 };
  if (studentAnswer == null) return { is_correct: false, earned: 0 };
  const answer = normalize(studentAnswer);
  let accepted: string[];
  if (question.question_type === 'FILL_BLANK') {
    accepted = question.accepted_answers_json
      ? JSON.parse(question.accepted_answers_json) as string[]
      : question.correct_option.split('|');
  } else if (question.question_type === 'TFNG') {
    accepted = [question.correct_option];
  } else {
    accepted = [question.correct_option];
  }
  const isCorrect = accepted.some((value) => normalize(value) === answer);
  return { is_correct: isCorrect, earned: isCorrect ? question.points : 0 };
}

export function computeWritingBand(rubric: {
  task_response: number;
  coherence_cohesion: number;
  lexical_resource: number;
  grammatical_range: number;
}): number {
  return Math.round((rubric.task_response + rubric.coherence_cohesion + rubric.lexical_resource
    + rubric.grammatical_range) / 4 * 2) / 2;
}
