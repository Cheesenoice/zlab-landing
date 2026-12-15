import type { DatabaseSync } from 'node:sqlite';
import { syncClassScheduleText } from '../timetable/scheduler.ts';

const schedules = [
  { classIds: ['cls-pre-t24'], days: [1, 3], start: '18:00', end: '20:00', room: 'P101' },
  { classIds: ['cls-ielts-found', 'cls-ielts-f1'], days: [2, 4], start: '19:00', end: '21:00', room: 'P102' },
  { classIds: ['cls-ket-a2'], days: [6, 7], start: '08:30', end: '10:30', room: 'P201' },
  { classIds: ['cls-math-8', 'cls-toan-van'], days: [2, 4], start: '17:30', end: '19:00', room: 'P202' },
] as const;

export function seedTimetable(db: DatabaseSync): void {
  const findClass = db.prepare('SELECT teacher_id, start_date FROM classes WHERE id = ?');
  const insert = db.prepare(`
    INSERT OR IGNORE INTO timetable_slots
      (id, class_id, day_of_week, start_time, end_time, room, teacher_id, effective_from, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  for (const { classIds, days, start, end, room } of schedules) {
    for (const classId of classIds) {
      const item = findClass.get(classId) as { teacher_id: string; start_date: string } | undefined;
      if (!item) continue;
      for (const day of days) {
        insert.run(`slot-${classId}-${day}`, classId, day, start, end, room, item.teacher_id, item.start_date, now, now);
      }
      syncClassScheduleText(db, classId);
      break;
    }
  }
}
