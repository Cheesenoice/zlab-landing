import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { sampleQuestions, sampleQuiz } from '@/lib/public/data';
import { SampleTest } from './SampleTest';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const quiz = sampleQuiz(id);
  if (!quiz) return { title: 'Không tìm thấy đề mẫu | ZLAB', robots: { index: false } };
  return {
    title: `${quiz.title} | Đề mẫu ZLAB`,
    description: quiz.description ?? 'Luyện đề tiếng Anh và xem lại bài làm sau khi nộp.',
    alternates: { canonical: `/tests/${encodeURIComponent(id)}` },
  };
}

export default async function SampleTestPage({ params }: Props) {
  const { id } = await params;
  const quiz = sampleQuiz(id);
  if (!quiz) notFound();
  const questions = sampleQuestions(id);
  return (
    <PublicFrame current="/tests">
      <Link className="portal-text-link practice-back" href="/tests"><ArrowLeft size={17} aria-hidden="true" /> Kho đề mẫu</Link>
      {questions.length ? <SampleTest quiz={quiz} questions={questions} /> : <EmptyState title="Đề này chưa có câu hỏi" />}
    </PublicFrame>
  );
}
