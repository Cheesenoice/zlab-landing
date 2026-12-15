import { all } from '@/lib/api/db';
import { authorized, json, STUDENT } from '@/lib/api/http';
import { ownAttendance } from '@/lib/api/student';

export async function GET(request: Request) {
  return authorized(STUDENT, (user) => {
    const query = new URL(request.url).searchParams;
    const classId = query.get('classId') ?? query.get('class_id');
    return json({
      attendance_records: ownAttendance(user.id, classId),
      progress_reports: all(`
        SELECT r.*, c.name AS class_name, u.full_name AS teacher_name
        FROM progress_reports r JOIN classes c ON c.id = r.class_id JOIN users u ON u.id = r.created_by
        WHERE r.student_id = ? AND (? IS NULL OR r.class_id = ?)
        ORDER BY r.updated_at DESC, r.id
      `, user.id, classId, classId),
    });
  });
}
