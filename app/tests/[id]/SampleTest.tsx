'use client';

import { PracticeRunner } from '@/components/practice/PracticeRunner';
import type { SampleQuestion, SampleQuiz } from '@/lib/public/data';

export function SampleTest({ quiz, questions }: { quiz: SampleQuiz; questions: SampleQuestion[] }) {
  return <PracticeRunner quiz={quiz} questions={questions} backHref="/tests" backLabel="Kho đề miễn phí" />;
}
