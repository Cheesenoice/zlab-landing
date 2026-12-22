import { randomUUID } from 'node:crypto';
import type { SQLInputValue } from 'node:sqlite';
import { getDb } from '@/lib/db/client';
import type { SessionUser } from '@/lib/types/zlab';
import { fail } from './http';

type Row = Record<string, string | number | bigint | null | Uint8Array>;
export type Values = Record<string, SQLInputValue>;
type Table = 'programs' | 'users' | 'courses' | 'classes' | 'posts' | 'materials' | 'quizzes' | 'consultation_leads' | 'assignments';

export const now = () => new Date().toISOString();

export function one<T = Row>(sql: string, ...params: SQLInputValue[]): T | undefined {
  const row = getDb().prepare(sql).get(...params) as unknown as T | undefined;
  return row ? { ...row } : undefined;
}

export function all<T = Row>(sql: string, ...params: SQLInputValue[]): T[] {
  return (getDb().prepare(sql).all(...params) as unknown as T[]).map((row) => ({ ...row }));
}

export function run(sql: string, ...params: SQLInputValue[]) {
  return getDb().prepare(sql).run(...params);
}

export function transaction<T>(action: () => T): T {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// Table and column names passed here come exclusively from server code.
export function insert(table: Table, values: Values): string {
  const id = randomUUID();
  const fields = Object.keys(values);
  run(`INSERT INTO ${table} (id, ${fields.join(', ')}) VALUES (?, ${fields.map(() => '?').join(', ')})`,
    id, ...Object.values(values));
  return id;
}

export function update(table: Table, id: string, values: Values): void {
  const fields = Object.keys(values);
  if (fields.length === 0) fail(400, 'No supported fields to update');
  const result = run(`UPDATE ${table} SET ${fields.map((key) => `${key} = ?`).join(', ')} WHERE id = ?`,
    ...Object.values(values), id);
  if (!result.changes) fail(404, 'Record not found');
}

export function remove(table: Table, id: string): void {
  if (!run(`DELETE FROM ${table} WHERE id = ?`, id).changes) fail(404, 'Record not found');
}

export const userColumns = 'id, email, username, full_name, phone, role, status, created_at';

export const classSelect = `
  SELECT c.*, co.title AS course_title, t.full_name AS teacher_name,
    (SELECT COUNT(*) FROM class_enrollments e WHERE e.class_id = c.id AND e.status = 'ACTIVE') AS enrolled_count
  FROM classes c JOIN courses co ON co.id = c.course_id JOIN users t ON t.id = c.teacher_id
`;

export function managedClass(id: string, user: SessionUser) {
  const item = one<Row & { teacher_id: string; enrolled_count: number }>(`${classSelect} WHERE c.id = ?`, id);
  if (!item) fail(404, 'Class not found');
  if (user.role !== 'ADMIN' && item.teacher_id !== user.id) fail(403, 'Class is assigned to another teacher');
  return item;
}

export function roster(classId: string) {
  return all(`
    SELECT u.id, u.full_name, u.email, u.username, u.status AS user_status,
           e.id AS enrollment_id, e.student_id, e.enrolled_at, e.status
    FROM class_enrollments e JOIN users u ON u.id = e.student_id
    WHERE e.class_id = ? AND e.status = 'ACTIVE' ORDER BY u.full_name, u.id
  `, classId);
}

export function isEnrolled(classId: string, studentId: string): boolean {
  return Boolean(one(`SELECT 1 FROM class_enrollments
    WHERE class_id = ? AND student_id = ? AND status = 'ACTIVE'`, classId, studentId));
}

export function requireActiveStudent(studentId: string): void {
  if (!one("SELECT id FROM users WHERE id = ? AND role = 'STUDENT' AND status = 'ACTIVE'", studentId)) {
    fail(400, 'student_id must identify an active student');
  }
}

export function settings() {
  return Object.fromEntries(all<{ key: string; value_json: string }>(
    'SELECT key, value_json FROM site_settings ORDER BY key',
  ).map(({ key, value_json }) => [key, JSON.parse(value_json) as unknown]));
}
