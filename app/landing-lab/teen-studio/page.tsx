import type { Metadata } from 'next';
import TeenStudioLanding from '@/components/landing/TeenStudioLanding';
import {
  landingSettings,
  latestPostPreviews,
  publicClasses,
  publicCourses,
  publicSampleTests,
} from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Mẫu 8: Teen Studio (Cấp 2 & Cấp 3)',
};

export default function TeenStudioLandingPage() {
  const { content } = landingSettings();
  return (
    <TeenStudioLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
