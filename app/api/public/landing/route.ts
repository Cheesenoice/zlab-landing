import { all, classSelect, settings } from '@/lib/api/db';
import { json, respond } from '@/lib/api/http';
import { publicPrograms, publicCourses, sampleQuizzes } from '@/lib/public/data';

export async function GET() {
  return respond(() => json({
    site_settings: settings(),
    programs: publicPrograms(),
    courses: publicCourses(),
    classes: all(`${classSelect}
      JOIN programs p ON p.id=co.program_id AND p.is_published=1
      WHERE co.is_published=1 AND c.is_public_schedule = 1 AND c.status IN ('OPEN', 'ONGOING')
      ORDER BY c.sort_order, c.start_date, c.id`),
    posts: all(`SELECT * FROM posts WHERE status = 'PUBLISHED'
      ORDER BY published_at DESC, id LIMIT 6`),
    quizzes: sampleQuizzes(),
  }));
}
