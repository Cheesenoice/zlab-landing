import type { Metadata } from 'next';
import InteractiveWidgetsLab from '@/components/landing/InteractiveWidgetsLab';
import { publicClasses, publicCourses, publicSampleTests } from '@/lib/public/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ZLAB Interactive Widgets Lab — 8 Tính năng tương tác',
};

export default function WidgetsLabPage() {
  return (
    <InteractiveWidgetsLab
      courses={publicCourses()}
      classes={publicClasses()}
      tests={publicSampleTests()}
    />
  );
}
