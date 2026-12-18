import type { Metadata } from 'next';
import ZimLanding from '@/components/landing/ZimLanding';
import { landingSettings, latestPostPreviews, publicClasses, publicCourses, publicSampleTests } from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  const { seo } = landingSettings();
  return {
    title: `Mẫu ZIM Academy | ${seo.title}`,
    description: seo.description,
  };
}

export default function ZimLandingPage() {
  const { content } = landingSettings();
  return (
    <ZimLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
