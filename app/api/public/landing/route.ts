import { all, classSelect, settings } from '@/lib/api/db';
import { json, respond } from '@/lib/api/http';

export async function GET() {
  return respond(() => json({
    site_settings: settings(),
    classes: all(`${classSelect}
      WHERE c.is_public_schedule = 1 AND c.status IN ('OPEN', 'ONGOING')
      ORDER BY c.start_date, c.id`),
    posts: all(`SELECT * FROM posts WHERE status = 'PUBLISHED'
      ORDER BY published_at DESC, id LIMIT 6`),
    quizzes: all(`SELECT q.*,
      (SELECT COUNT(*) FROM quiz_questions x WHERE x.quiz_id = q.id) AS question_count
      FROM quizzes q WHERE q.is_sample = 1 AND q.is_published = 1 ORDER BY q.created_at DESC, q.id`),
  }));
}
