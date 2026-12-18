import type { Metadata } from 'next';
import JourneyLanding from '@/components/landing/JourneyLanding';
import {
  landingSettings,
  latestPostPreviews,
  publicClasses,
  publicCourses,
  publicSampleTests,
} from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Mẫu 5: Journey Roadmap & Comparison',
};

export default function JourneyLandingPage() {
  const { content } = landingSettings();
  return (
    <JourneyLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
