import type { Metadata } from 'next';
import PuzzleLanding from '@/components/landing/puzzle/PuzzleLanding';
import { landingSettings, publicClasses, publicCourses } from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Anh ngữ ZLAB Nhà Bè | Khóa học và kho đề tiếng Anh miễn phí',
  description: 'Tìm lớp tiếng Anh THCS, THPT, Cambridge và IELTS tại ZLAB Nhà Bè. Làm đề miễn phí có bấm giờ và đọc hướng dẫn tự học từng kỹ năng.',
};

export default function PuzzleLandingPage() {
  const { content } = landingSettings();
  return (
    <PuzzleLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
    />
  );
}
