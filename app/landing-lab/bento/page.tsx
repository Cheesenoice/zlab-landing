import type { Metadata } from 'next';
import BentoLanding from '@/components/landing/BentoLanding';
import {
  landingSettings,
  latestPostPreviews,
  publicClasses,
  publicCourses,
  publicSampleTests,
} from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Mẫu 4: Bento Grid & Band Calculator',
};

export default function BentoLandingPage() {
  const { content } = landingSettings();
  return (
    <BentoLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
