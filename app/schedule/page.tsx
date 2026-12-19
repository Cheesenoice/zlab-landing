import type { Metadata } from 'next';
import Link from 'next/link';
import AeonScheduleStudio from '@/components/landing/AeonScheduleStudio';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { publicClasses, publicCourses } from '@/lib/public/data';
import { categories } from '@/lib/public/shared';
import type { CourseCategory } from '@/lib/types/zlab';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Lịch học và sơ đồ lớp còn chỗ tại Nhà Bè | ZLAB',
  description: 'Chọn cặp ngày, lọc theo khóa học và xem sơ đồ chỗ ngồi từng lớp IELTS, Cambridge, THCS–THPT tại ZLAB.',
  alternates: { canonical: '/schedule' },
};

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[]; course?: string | string[] }>;
}) {
  const { category, course } = await searchParams;
  const selectedCategory = typeof category === 'string' && Object.hasOwn(categories, category)
    ? (category as CourseCategory)
    : undefined;
  const selectedCourse = typeof course === 'string' ? course : undefined;

  const classes = publicClasses();
  const courses = publicCourses();

  return (
    <PublicFrame current="/schedule">
      <PageHeader
        title="Lịch học & Chọn chỗ tại ZLAB"
        description="Chọn cặp ngày học, lọc theo chương trình và xem sĩ số, sơ đồ chỗ ngồi trực tiếp của từng lớp tại Nhà Bè."
      />
      {classes.length ? (
        <AeonScheduleStudio
          classes={classes}
          courses={courses}
          initialCategory={selectedCategory}
          initialCourse={selectedCourse}
        />
      ) : (
        <EmptyState
          title="Chưa có lịch lớp đang mở"
          description="Liên hệ ZLAB để được tư vấn lịch khai giảng đợt tiếp theo."
          action={<Link href="/courses" className="portal-button portal-button-quiet">Xem chương trình học</Link>}
        />
      )}
    </PublicFrame>
  );
}
