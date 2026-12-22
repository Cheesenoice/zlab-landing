import { notFound, redirect } from 'next/navigation';
import { publicPrograms, publicCourses } from '@/lib/public/data';
import { catalogUrl } from '@/components/landing/puzzle/programs-data';

// Keep existing bookmarks that use the full course title.
export default async function PuzzleSchedulePage({ searchParams }: PageProps<'/schedule/puzzle'>) {
  const { category, course } = await searchParams;
  if (typeof course === 'string' && course) {
    const match = publicCourses().find(item =>
      [item.title, item.code].some(value => value.toLowerCase() === course.trim().toLowerCase()));
    if (!match || (category && category !== match.category)) notFound();
    redirect(catalogUrl(match.program_id!, match.code));
  }
  const group = publicPrograms().find(item => item.category === category);
  if (group) redirect(catalogUrl(group.id));
  redirect('/landing-lab/puzzle#chi-tiet-khoa-hoc');
}
