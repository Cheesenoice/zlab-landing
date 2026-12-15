import { one } from '@/lib/api/db';
import { authorized, json, STUDENT } from '@/lib/api/http';
import { enrolledClasses, studentAttempts, studentMaterials, studentQuizzes } from '@/lib/api/student';

export async function GET() {
  return authorized(STUDENT, (user) => {
    const attendance = one(`
      SELECT COUNT(*) AS total, COUNT(CASE WHEN r.status = 'PRESENT' THEN 1 END) AS present,
        COUNT(CASE WHEN r.status = 'ABSENT' THEN 1 END) AS absent,
        COUNT(CASE WHEN r.status = 'LATE' THEN 1 END) AS late,
        COUNT(CASE WHEN r.status = 'EXCUSED' THEN 1 END) AS excused
      FROM attendance_records r JOIN attendance_sessions s ON s.id = r.session_id
      JOIN class_enrollments e ON e.class_id = s.class_id AND e.student_id = r.student_id
      WHERE r.student_id = ? AND e.status = 'ACTIVE'`, user.id);
    return json({
      classes: enrolledClasses(user.id),
      attendance_summary: attendance,
      recent_materials: studentMaterials(user.id, 10),
      recent_homework: studentMaterials(user.id, 10, true),
      recent_quiz_attempts: studentAttempts(user.id, 10),
      pending_quizzes: studentQuizzes(user, true),
    });
  });
}

