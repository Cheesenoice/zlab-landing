import { all, classSelect } from './db';
import type { SessionUser } from '@/lib/types/zlab';
import { publicSectionsJson } from './quizzes';

export function enrolledClasses(userId: string) {
  return all<{ id: string }>(`${classSelect}
    JOIN class_enrollments e ON e.class_id = c.id
    WHERE e.student_id = ? AND e.status = 'ACTIVE' ORDER BY c.start_date DESC, c.id`, userId);
}

export function studentMaterials(userId: string, limit: number, homeworkOnly = false) {
  return all<{ class_id: string }>(`
    SELECT m.*, c.name AS class_name FROM materials m JOIN classes c ON c.id = m.class_id
    JOIN class_enrollments e ON e.class_id = m.class_id
    WHERE e.student_id = ? AND e.status = 'ACTIVE' AND (? = 0 OR m.type = 'HOMEWORK')
    ORDER BY m.created_at DESC, m.id LIMIT ?
  `, userId, Number(homeworkOnly), limit);
}

export function studentAttempts(userId: string, limit: number) {
  return all(`
    SELECT a.id, a.quiz_id, q.title AS quiz_title, a.score, a.max_score, a.started_at, a.submitted_at,
           a.teacher_feedback
    FROM quiz_attempts a JOIN quizzes q ON q.id = a.quiz_id WHERE a.student_id = ?
    ORDER BY a.submitted_at DESC, a.started_at DESC, a.id LIMIT ?
  `, userId, limit);
}

export function studentQuizzes(user: SessionUser, pending = false) {
  const quizzes = all<{ sections_json: string | null }>(`SELECT q.id, q.class_id, q.title, q.subject, q.category, q.description, q.duration_minutes,
      q.is_sample, q.is_published, q.created_by, q.created_at, q.skill_type, q.passage_md, q.audio_url,
      q.writing_prompt, q.writing_min_words, q.sections_json, q.test_code, q.difficulty_label, q.note_template_md,
      (SELECT COUNT(*) FROM quiz_questions x WHERE x.quiz_id = q.id) AS question_count
    FROM quizzes q WHERE q.is_published = 1 AND (q.is_sample = 1 OR ? = 'ADMIN' OR EXISTS (
      SELECT 1 FROM class_enrollments e WHERE e.class_id = q.class_id AND e.student_id = ? AND e.status = 'ACTIVE'
    )) AND (? = 0 OR (q.is_sample = 0 AND NOT EXISTS (
      SELECT 1 FROM quiz_attempts a WHERE a.quiz_id = q.id AND a.student_id = ? AND a.submitted_at IS NOT NULL
    )))
    ORDER BY q.created_at DESC, q.id
  `, user.role, user.id, Number(pending), user.id);
  return quizzes.map((quiz) => ({ ...quiz, sections_json: publicSectionsJson(quiz.sections_json) }));
}

export function ownAttendance(userId: string, classId: string | null) {
  return all(`
    SELECT r.id, r.session_id, s.class_id, c.name AS class_name, s.session_date, s.session_number,
           s.topic, r.status, r.note, r.updated_at
    FROM attendance_records r JOIN attendance_sessions s ON s.id = r.session_id
    JOIN classes c ON c.id = s.class_id
    WHERE r.student_id = ? AND (? IS NULL OR s.class_id = ?)
    ORDER BY s.session_date DESC, s.session_number DESC, r.id
  `, userId, classId, classId);
}
