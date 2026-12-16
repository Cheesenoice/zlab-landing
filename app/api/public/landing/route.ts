import { all, classSelect, settings } from '@/lib/api/db';
import { json, respond } from '@/lib/api/http';
import { sampleQuizzes } from '@/lib/public/data';

export async function GET() {
  return respond(() => json({
    site_settings: settings(),
    classes: all(`${classSelect}
      WHERE c.is_public_schedule = 1 AND c.status IN ('OPEN', 'ONGOING')
      ORDER BY c.start_date, c.id`),
    posts: all(`SELECT * FROM posts WHERE status = 'PUBLISHED'
      ORDER BY published_at DESC, id LIMIT 6`),
    quizzes: sampleQuizzes(),
  }));
}
