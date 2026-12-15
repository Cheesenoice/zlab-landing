import { all, managedClass, roster } from '@/lib/api/db';
import { authorized, json, STAFF, type IdContext } from '@/lib/api/http';

export async function GET(_request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    const item = managedClass(id, user);
    const sessions = all<{ id: string }>(`
      SELECT * FROM attendance_sessions WHERE class_id = ? ORDER BY session_number, id`, id);
    const records = all<{ session_id: string }>(`
      SELECT r.*, u.full_name AS student_name FROM attendance_records r
      JOIN attendance_sessions s ON s.id = r.session_id JOIN users u ON u.id = r.student_id
      WHERE s.class_id = ? ORDER BY u.full_name, r.id`, id);
    const grouped = new Map<string, typeof records>();
    for (const record of records) {
      const group = grouped.get(record.session_id) ?? [];
      group.push(record);
      grouped.set(record.session_id, group);
    }
    return json({
      class: item,
      students: roster(id),
      attendance_sessions: sessions.map((session) => ({ ...session, records: grouped.get(session.id) ?? [] })),
      materials: all('SELECT * FROM materials WHERE class_id = ? ORDER BY created_at DESC, id', id),
      progress_reports: all('SELECT * FROM progress_reports WHERE class_id = ? ORDER BY updated_at DESC, id', id),
      quizzes: all('SELECT * FROM quizzes WHERE class_id = ? ORDER BY created_at DESC, id', id),
    });
  });
}
