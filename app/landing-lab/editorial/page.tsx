import type { Metadata } from 'next';
import EditorialLanding from '@/components/landing/EditorialLanding';
import { landingSettings, latestPostPreviews, publicClasses, publicCourses, publicSampleTests } from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  const { seo } = landingSettings();
  return {
    title: `Mẫu Editorial Campus | ${seo.title}`,
    description: seo.description,
  };
}

export default function EditorialLandingPage() {
  const { content } = landingSettings();
  return (
    <EditorialLanding
      content={content}
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
      posts={latestPostPreviews()}
    />
  );
}
