import type { Metadata } from 'next';
import CampusLanding from '@/components/landing/CampusLanding';
import {
  landingSettings,
  latestPostPreviews,
  publicClasses,
  publicCourses,
  publicSampleTests,
} from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Mẫu 6: Campus Magazine & Quick Trial',
};

export default function CampusLandingPage() {
  const { content } = landingSettings();
  return (
    <CampusLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
