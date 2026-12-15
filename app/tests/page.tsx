import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, ClipboardList, Clock3 } from 'lucide-react';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { FilteredTestCards, SkillBadge } from '@/components/practice/SkillFilter';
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
      <PageHeader title="Kho đề mẫu" description="Luyện đọc, nghe, viết và làm đề tổng hợp với đồng hồ bấm giờ và phần xem lại bài làm." />
      <FilteredTestCards empty={quizzes.length ? 'Chưa có đề mẫu cho kỹ năng này.' : 'Chưa có đề mẫu. Quay lại sau để xem đề mới của ZLAB.'}
        entries={quizzes.map((quiz) => ({ id: quiz.id, skill: quiz.skill_type, card: <>
          <ClipboardList className="portal-test-icon" size={25} aria-hidden="true" />
          <SkillBadge skill={quiz.skill_type} />
          <h2>{quiz.title}</h2>
          {quiz.description && <p className="portal-muted">{quiz.description}</p>}
          <p className="portal-test-facts"><span className="portal-mark">{quiz.question_count} câu</span><span><Clock3 size={17} /> <span className="portal-mark">{quiz.duration_minutes}</span> phút</span></p>
          <Link className="portal-button portal-button-primary" href={`/tests/${encodeURIComponent(quiz.id)}`}>Xem đề mẫu <ArrowUpRight size={17} /></Link>
        </> }))} />
    </PublicFrame>
  );
}
