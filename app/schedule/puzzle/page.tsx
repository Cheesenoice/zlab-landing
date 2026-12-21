import type { Metadata } from 'next';
import { Lora } from 'next/font/google';
import PuzzleScheduleStudio from '@/components/landing/puzzle/PuzzleScheduleStudio';
import { landingSettings, publicClasses, publicCourses } from '@/lib/public/data';
import { categories } from '@/lib/public/shared';
import type { CourseCategory } from '@/lib/types/zlab';
import s from '@/components/landing/puzzle/puzzle-schedule.module.css';

const serif = Lora({ style: 'italic', weight: '500', subsets: ['latin', 'vietnamese'], variable: '--serif' });

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Lịch học & Chọn chỗ (ZLAB Puzzle) | ZLAB',
  description: 'Chọn cặp ngày học, lọc theo chương trình và xem sơ đồ chỗ ngồi lớp học phong cách ZLAB Puzzle.',
};

export default async function PuzzleSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[]; course?: string | string[] }>;
}) {
  const { category, course } = await searchParams;
  const selectedCategory = typeof category === 'string' && Object.hasOwn(categories, category)
    ? (category as CourseCategory)
    : undefined;
  const selectedCourse = typeof course === 'string' ? course : undefined;

  const { content } = landingSettings();
  const classes = publicClasses();
  const courses = publicCourses();

  return (
    <div className={[s.page, serif.variable].join(' ')}>
      <PuzzleScheduleStudio
        classes={classes}
        courses={courses}
        contact={content}
        initialCategory={selectedCategory}
        initialCourse={selectedCourse}
      />
    </div>
  );
}
