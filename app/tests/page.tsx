import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Clock3 } from 'lucide-react';
import { ZlabBookShelf } from '@/components/landing/ZlabBookShelf';
import { getTestIllustration } from '@/components/landing/zlab-books';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { FilteredTestCards, SkillBadge } from '@/components/practice/SkillFilter';
import { sampleQuizzes } from '@/lib/public/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Kho đề miễn phí IELTS và Cambridge KET | ZLAB',
  description: 'Làm thử đề tiếng Anh miễn phí với đồng hồ bấm giờ, kết quả tức thì và giải thích từng câu.',
  alternates: { canonical: '/tests' },
};

export default function TestsPage() {
  const quizzes = sampleQuizzes();
  return (
    <PublicFrame current="/tests">
      <PageHeader title="Kho đề miễn phí" description="Luyện đọc, nghe, viết và làm đề tổng hợp với đồng hồ bấm giờ và phần xem lại bài làm." />
      <section style={{ marginBottom: 32 }}>
        <ZlabBookShelf testCount={quizzes.length} />
      </section>
      <FilteredTestCards empty={quizzes.length ? 'Chưa có đề mẫu cho kỹ năng này.' : 'Chưa có đề mẫu. Quay lại sau để xem đề mới của ZLAB.'}
        entries={quizzes.map((quiz, index) => ({ id: quiz.id, skill: quiz.skill_type,
          searchText: [quiz.title, quiz.test_code, quiz.difficulty_label, quiz.skill_type, quiz.subject, quiz.category, quiz.description].join(' '),
          card: <>
          <div className="zbook-thumb-banner">
            <img src={getTestIllustration(index, quiz.skill_type)} alt="" />
          </div>
          <div className="practice-library-meta">
            <SkillBadge skill={quiz.skill_type} /><span className="practice-badge practice-free">Miễn phí</span>
            {quiz.difficulty_label && <span className="practice-badge practice-difficulty">{quiz.difficulty_label}</span>}
          </div>
          {quiz.test_code && <p className="portal-code practice-library-code">{quiz.test_code}</p>}
          <h2>{quiz.title}</h2>
          {quiz.description && <p className="portal-muted">{quiz.description}</p>}
          <p className="portal-test-facts"><span className="portal-mark">{quiz.question_count} câu</span><span><Clock3 size={17} /> <span className="portal-mark">{quiz.duration_minutes}</span> phút</span></p>
          <Link className="portal-button portal-button-primary" href={`/tests/${encodeURIComponent(quiz.id)}`}>Làm bài ngay <ArrowUpRight size={17} /></Link>
        </> }))} />
    </PublicFrame>
  );
}
