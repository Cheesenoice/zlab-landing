import { all, one } from '@/lib/api/db';
import { ADMIN, authorized, json } from '@/lib/api/http';

export async function GET() {
  return authorized(ADMIN, () => {
    const cutoff = new Date(Date.now() - 7 * 86400_000).toISOString();
    const counts = one(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'STUDENT' AND status = 'ACTIVE') AS active_students,
        (SELECT COUNT(*) FROM users WHERE role = 'TEACHER' AND status = 'ACTIVE') AS teachers,
        (SELECT COUNT(*) FROM classes) AS classes,
        (SELECT COALESCE(SUM(MAX(0, c.max_students - (SELECT COUNT(*) FROM class_enrollments e
          WHERE e.class_id = c.id AND e.status = 'ACTIVE'))), 0)
          FROM classes c WHERE c.status = 'OPEN') AS open_seats,
        (SELECT COUNT(*) FROM posts WHERE status = 'PUBLISHED') AS published_posts,
        (SELECT COUNT(*) FROM quiz_attempts a JOIN users u ON u.id = a.student_id
          WHERE a.submitted_at >= ? AND u.role = 'STUDENT') AS recent_quiz_attempts_count
    `, cutoff);
    const recent_quiz_attempts = all(`
      SELECT a.id, a.quiz_id, q.title AS quiz_title, a.student_id, u.full_name AS student_name,
             a.score, a.max_score, a.submitted_at
      FROM quiz_attempts a JOIN quizzes q ON q.id = a.quiz_id JOIN users u ON u.id = a.student_id
      WHERE a.submitted_at >= ? AND u.role = 'STUDENT' ORDER BY a.submitted_at DESC, a.id LIMIT 10
    `, cutoff);
    return json({ ...counts, recent_quiz_attempts });
  });
}
