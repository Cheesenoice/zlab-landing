import type { Metadata } from 'next';
import PrepLanding from '@/components/landing/PrepLanding';
import { landingSettings, latestPostPreviews, publicClasses, publicCourses, publicSampleTests } from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  const { seo } = landingSettings();
  return {
    title: `Mẫu Prep Practice-First | ${seo.title}`,
    description: seo.description,
  };
}

export default function PrepLandingPage() {
  const { content } = landingSettings();
  return (
    <PrepLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
