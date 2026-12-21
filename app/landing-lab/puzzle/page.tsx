import type { Metadata } from 'next';
import PuzzleLanding from '@/components/landing/puzzle/PuzzleLanding';
import { landingSettings, publicClasses, publicCourses } from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Mẫu 10: ZLAB Puzzle',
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
