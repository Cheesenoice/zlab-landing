import { randomUUID } from 'node:crypto';
import { all, isEnrolled, managedClass, now, one, run, transaction } from '@/lib/api/db';
import { authorized, body, choice, date, fail, json, list, nullableText, number, object, STAFF, text } from '@/lib/api/http';

type Session = {
  id: string;
  class_id: string;
  session_number: number;
  session_date: string;
  topic: string | null;
  notes: string | null;
};

export async function POST(request: Request) {
  return authorized(STAFF, async (user) => {
    const payload = await body(request);
    const input = payload.session === undefined ? payload : object(payload.session, 'session');
    const sessionId = input.session_id ?? input.sessionId ?? input.id;
    const records = list(payload.records ?? input.records ?? [], 'records', 1000).map((value) => {
      const record = object(value, 'record');
      return {
        studentId: text(record.student_id ?? record.studentId, 'student_id'),
        status: choice(record.status, 'status', ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
        note: record.note === undefined ? null : nullableText(record.note, 'note', 2000),
      };
    });
    if (new Set(records.map((record) => record.studentId)).size !== records.length) {
      fail(400, 'Attendance records must have distinct student IDs');
    }

    return transaction(() => {
      const byId = sessionId === undefined ? undefined : one<Session>(
        'SELECT * FROM attendance_sessions WHERE id = ?', text(sessionId, 'session_id'),
      );
      if (sessionId !== undefined && !byId) fail(404, 'Attendance session not found');
      const classId = text(input.class_id ?? input.classId ?? byId?.class_id, 'class_id');
      if (byId && byId.class_id !== classId) fail(400, 'Session belongs to a different class');
      managedClass(classId, user);

      const sessionNumber = number(input.session_number ?? input.sessionNumber ?? byId?.session_number,
        'session_number', 1, 10_000, true);
      const existing = byId ?? one<Session>(
        'SELECT * FROM attendance_sessions WHERE class_id = ? AND session_number = ?', classId, sessionNumber,
      );
      const day = date(input.session_date ?? existing?.session_date, 'session_date');
      const topic = input.topic === undefined ? existing?.topic ?? null : nullableText(input.topic, 'topic');
      const notes = input.notes === undefined ? existing?.notes ?? null : nullableText(input.notes, 'notes', 10_000);
      const timestamp = now();
      const id = existing?.id ?? randomUUID();
      if (existing) {
        run(`UPDATE attendance_sessions SET session_number = ?, session_date = ?, topic = ?, notes = ?
          WHERE id = ?`, sessionNumber, day, topic, notes, id);
      } else {
        run(`INSERT INTO attendance_sessions
          (id, class_id, session_number, session_date, topic, notes, created_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, id, classId, sessionNumber, day, topic, notes, user.id, timestamp);
      }
      for (const record of records) {
        if (!isEnrolled(classId, record.studentId)) fail(400, 'Every attendance student must be enrolled in the class');
        run(`INSERT INTO attendance_records (id, session_id, student_id, status, note, updated_by, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(session_id, student_id) DO UPDATE SET status = excluded.status, note = excluded.note,
            updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
        randomUUID(), id, record.studentId, record.status, record.note, user.id, timestamp);
      }
      return json({
        session: one('SELECT * FROM attendance_sessions WHERE id = ?', id),
        records: all('SELECT * FROM attendance_records WHERE session_id = ? ORDER BY student_id', id),
      }, existing ? 200 : 201);
    });
  });
}
