import type { Metadata } from 'next';
import PuzzleLanding from '@/components/landing/puzzle/PuzzleLanding';
import { landingSettings, publicClasses, publicCourses } from '@/lib/public/data';
import './landing-lab/landing-lab.css';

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
  return (
    <div className="ll-root"><PuzzleLanding content={content} courses={publicCourses()} classes={publicClasses()} /></div>
  );
}



