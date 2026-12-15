import type { Metadata } from 'next';
import LandingClient from '@/components/landing/LandingClient';
import { landingSettings, latestPostPreviews, publicClasses } from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  const { seo } = landingSettings();
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: '/' },
    openGraph: { title: seo.title, description: seo.description, url: '/', images: [seo.image] },
  };
}

export default function Home() {
  const { content } = landingSettings();
  return <LandingClient content={content} classes={publicClasses()} posts={latestPostPreviews()} />;
}



