import { randomUUID } from 'node:crypto';
import { notes, readFields } from '@/lib/api/admin';
import { all, isEnrolled, managedClass, now, one, run, transaction } from '@/lib/api/db';
import { authorized, body, fail, json, number, STAFF, text } from '@/lib/api/http';

const skillScore = (value: unknown, field: string) => value === null ? null : number(value, field, 0, 10);
const reportFields = {
  absent_count: (value: unknown, field: string) => number(value, field, 0, 10_000, true),
  // A fraction (0 to 1), as stored by the Task 1 seed.
  homework_completion: (value: unknown, field: string) => value === null ? null : number(value, field, 0, 1),
  listening_score: skillScore,
  listening_note: notes,
  reading_score: skillScore,
  reading_note: notes,
  speaking_score: skillScore,
  speaking_note: notes,
  writing_score: skillScore,
  writing_note: notes,
  general_comment: notes,
  next_month_plan: notes,
};

export async function GET(request: Request) {
  return authorized(STAFF, (user) => {
    const query = new URL(request.url).searchParams;
    const classId = text(query.get('classId') ?? query.get('class_id'), 'classId');
    managedClass(classId, user);
    return json({ progress_reports: all(`
      SELECT r.*, u.full_name AS student_name FROM progress_reports r
      JOIN users u ON u.id = r.student_id WHERE r.class_id = ? ORDER BY r.updated_at DESC, r.id
    `, classId) });
  });
}

async function saveReport(request: Request) {
  return authorized(STAFF, async (user) => {
    const input = await body(request);
    const classId = text(input.class_id ?? input.classId, 'class_id');
    const studentId = text(input.student_id ?? input.studentId, 'student_id');
    const period = text(input.period_label, 'period_label', 120);
    const fields = readFields(input, reportFields, true);
    const keys = Object.keys(fields);
    if (keys.length === 0) fail(400, 'Provide at least one report field');

    return transaction(() => {
      managedClass(classId, user);
      if (!isEnrolled(classId, studentId)) fail(400, 'Student must be enrolled in the class');
      const existing = one<{ id: string }>(
        'SELECT id FROM progress_reports WHERE class_id = ? AND student_id = ? AND period_label = ?',
        classId, studentId, period,
      );
      const id = existing?.id ?? randomUUID();
      run(`INSERT INTO progress_reports
        (id, class_id, student_id, period_label, created_by, updated_at, ${keys.join(', ')})
        VALUES (?, ?, ?, ?, ?, ?, ${keys.map(() => '?').join(', ')})
        ON CONFLICT(class_id, student_id, period_label) DO UPDATE SET updated_at = excluded.updated_at,
          ${keys.map((key) => `${key} = excluded.${key}`).join(', ')}`,
      id, classId, studentId, period, user.id, now(), ...Object.values(fields));
      return json({ progress_report: one('SELECT * FROM progress_reports WHERE id = ?', id) }, existing ? 200 : 201);
    });
  });
}

export async function POST(request: Request) { return saveReport(request); }
export async function PUT(request: Request) { return saveReport(request); }
