import type { Metadata } from 'next';
import Link from 'next/link';
import { ConsultationModal } from '@/components/portal/ConsultationModal';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { consultationCourse } from '@/lib/public/consultation';
import { landingSettings, publicCourses } from '@/lib/public/data';
import { formatTuition } from '@/lib/public/shared';
import { byProgramAndLevel, programOrder } from '@/lib/public/course-order';
import type { CourseCategory } from '@/lib/types/zlab';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Khóa học tiếng Anh, IELTS, Toán và Ngữ văn tại Nhà Bè | ZLAB',
  description: 'Xem mục tiêu, học phí, thời lượng và số chỗ còn trống của các khóa học tại ZLAB Nhà Bè.',
  alternates: { canonical: '/courses' },
};

const filters = {
  IELTS: 'IELTS',
  CAMBRIDGE: 'Cambridge',
  THCS_THPT: 'THCS–THPT',
  TOAN_VAN: 'Toán & Ngữ văn',
} satisfies Record<CourseCategory, string>;

export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const { category } = await searchParams;
  const selected = typeof category === 'string' && Object.hasOwn(filters, category) ? category as CourseCategory : undefined;
  const courses = byProgramAndLevel(publicCourses(selected));
  const { content } = landingSettings();

  return (
    <PublicFrame current="/courses">
      <PageHeader title="Khóa học tại ZLAB"
        description="Xem mục tiêu, thời lượng và học phí từng khóa để chọn lớp phù hợp tại Nhà Bè." />
      <nav className="portal-tabs portal-filter-row" aria-label="Lọc theo nhóm khóa học">
        <Link href="/courses" aria-current={!selected ? 'page' : undefined}>Tất cả</Link>
        {programOrder.map(key => (
          <Link key={key} href={`/courses?category=${key}`} aria-current={selected === key ? 'page' : undefined}>{filters[key]}</Link>
        ))}
      </nav>
      {courses.length ? (
        <div className="portal-course-catalog">
          {courses.map((course) => (
            <article className="portal-card portal-catalog-course" key={course.id}>
              <span className="portal-badge" data-tone="info">{course.level_label}</span>
              <h2>{course.title}</h2>
              {course.description && <p className="portal-muted">{course.description}</p>}
              <dl className="portal-course-facts">
                <div><dt>Thời lượng</dt><dd>{course.duration_text || 'Liên hệ'}</dd></div>
                <div><dt>Học phí</dt><dd className={course.tuition_fee === null ? undefined : 'portal-mark'}>{formatTuition(course.tuition_fee)}</dd></div>
              </dl>
              <p className="portal-course-availability">
                {course.open_class_count
                  ? <><span><strong className="portal-mark">{course.open_class_count}</strong> lớp đang mở</span>
                    <span>{course.open_seat_count ? <>Còn <strong className="portal-mark">{course.open_seat_count}</strong> chỗ</> : 'Đã đủ chỗ'}</span></>
                  : 'Chưa có lớp đang mở'}
              </p>
              <div className="portal-actions">
                <Link className="portal-btn portal-button-quiet" href={`/schedule?category=${course.category}`}>Xem lịch lớp</Link>
                <ConsultationModal contact={content} sourcePage="/courses" label="Đăng ký tư vấn"
                  initialCourse={consultationCourse(course.category, course.title)} interest={course.title} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="Chưa có khóa học trong nhóm này" description="Xem các nhóm khác hoặc liên hệ ZLAB để hỏi về lớp sắp mở."
          action={<Link className="portal-btn portal-button-quiet" href="/contact">Liên hệ ZLAB</Link>} />
      )}
    </PublicFrame>
  );
}
