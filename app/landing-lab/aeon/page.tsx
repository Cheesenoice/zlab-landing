import type { Metadata } from 'next';
import AeonLanding from '@/components/landing/AeonLanding';
import {
  landingSettings,
  latestPostPreviews,
  publicClasses,
  publicCourses,
  publicSampleTests,
} from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Mẫu 9: AEON Square Minimalist',
};

export default function AeonLandingPage() {
  const { content } = landingSettings();
  return (
    <AeonLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
