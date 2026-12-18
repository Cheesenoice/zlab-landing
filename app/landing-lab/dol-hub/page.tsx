import type { Metadata } from 'next';
import DolHubLanding from '@/components/landing/DolHubLanding';
import {
  landingSettings,
  latestPostPreviews,
  publicClasses,
  publicCourses,
  publicSampleTests,
} from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Mẫu 7: DOL Tự Học Hub',
};

export default function DolHubLandingPage() {
  const { content } = landingSettings();
  return (
    <DolHubLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
