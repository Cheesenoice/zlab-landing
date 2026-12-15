import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, ClipboardList, Clock3 } from 'lucide-react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { sampleQuizzes } from '@/lib/public/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Kho đề mẫu IELTS và Cambridge KET | ZLAB',
  description: 'Làm thử đề tiếng Anh miễn phí với đồng hồ bấm giờ, kết quả tức thì và giải thích từng câu.',
  alternates: { canonical: '/tests' },
};

export default function TestsPage() {
  const quizzes = sampleQuizzes();
  return (
    <PublicFrame current="/tests">
      <PageHeader title="Kho đề mẫu" description="Thử sức với các bài trắc nghiệm tiếng Anh. Bạn có thể xem điểm và lời giải ngay sau khi nộp bài." />
      {quizzes.length ? <div className="portal-test-grid">
        {quizzes.map((quiz) => <article className="portal-card portal-test-card" key={quiz.id}>
          <ClipboardList className="portal-test-icon" size={25} aria-hidden="true" />
          <p className="portal-article-category">{quiz.category.includes('KET') || quiz.category.includes('CAMBRIDGE') ? 'Cambridge KET' : quiz.category === 'IELTS' ? 'IELTS' : 'Tiếng Anh'}</p>
          <h2>{quiz.title}</h2>
          {quiz.description && <p className="portal-muted">{quiz.description}</p>}
          <p className="portal-test-facts"><span className="portal-mark">{quiz.question_count} câu</span><span><Clock3 size={17} /> <span className="portal-mark">{quiz.duration_minutes}</span> phút</span></p>
          <Link className="portal-button portal-button-primary" href={`/tests/${encodeURIComponent(quiz.id)}`}>Xem đề mẫu <ArrowUpRight size={17} /></Link>
        </article>)}
      </div> : <EmptyState title="Chưa có đề mẫu" description="Quay lại sau để xem các đề mới của ZLAB." />}
    </PublicFrame>
  );
}
