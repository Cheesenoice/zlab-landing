import { randomUUID } from 'node:crypto';
import { all, now, one, run, transaction } from '@/lib/api/db';
import { ADMIN, authorized, body, json } from '@/lib/api/http';
import { getDb } from '@/lib/db/client';
import { calendarSelect, timetableConflictResponse, timetableValues, type CalendarClass, type CalendarConflict, type CalendarSlot, type CalendarTeacher } from '@/lib/timetable/api';
import { detectConflicts, syncClassScheduleText } from '@/lib/timetable/scheduler';
import type { TimetableSlot } from '@/lib/types/zlab';

export const runtime = 'nodejs';

export function GET() {
  return authorized(ADMIN, () => {
    const slots = all<CalendarSlot>(`${calendarSelect} ORDER BY s.day_of_week, s.start_time, s.end_time, c.code, s.id`);
    const classes = all<CalendarClass>('SELECT id, code, name, teacher_id FROM classes ORDER BY name, id');
    const teachers = all<CalendarTeacher>("SELECT id, full_name FROM users WHERE role = 'TEACHER' ORDER BY full_name, id");
    const conflicts: CalendarConflict[] = [];
    const previous: CalendarSlot[] = [];
    for (const slot of slots) {
      if (slot.status !== 'ACTIVE') continue;
      const result = detectConflicts(previous, slot);
      conflicts.push(...result.conflicts.map((conflict) => ({ ...conflict, slot_id: slot.id })));
      previous.push(slot);
    }
    return json({ slots, classes, teachers, conflicts });
  });
}

export function POST(request: Request) {
  return authorized(ADMIN, async () => {
    const input = await body(request);
    return transaction(() => {
      const slot = timetableValues(input);
      const conflict = timetableConflictResponse(slot);
      if (conflict) return conflict;

      const id = randomUUID();
      const timestamp = now();
      run(`
        INSERT INTO timetable_slots
          (id, class_id, teacher_id, day_of_week, start_time, end_time, room, status,
           effective_from, effective_to, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, id, slot.class_id, slot.teacher_id, slot.day_of_week, slot.start_time, slot.end_time, slot.room, slot.status,
      slot.effective_from, slot.effective_to, timestamp, timestamp);
      syncClassScheduleText(getDb(), slot.class_id);
      return json({ slot: one<TimetableSlot>('SELECT * FROM timetable_slots WHERE id = ?', id) }, 201);
    });
  });
}
