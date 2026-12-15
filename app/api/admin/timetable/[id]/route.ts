import { now, one, run, transaction } from '@/lib/api/db';
import { ADMIN, authorized, body, fail, json, type IdContext } from '@/lib/api/http';
import { getDb } from '@/lib/db/client';
import { timetableConflictResponse, timetableValues } from '@/lib/timetable/api';
import { syncClassScheduleText } from '@/lib/timetable/scheduler';
import type { TimetableSlot } from '@/lib/types/zlab';

export const runtime = 'nodejs';

function findSlot(id: string): TimetableSlot {
  const slot = one<TimetableSlot>('SELECT * FROM timetable_slots WHERE id = ?', id);
  if (!slot) fail(404, 'Buổi học này không còn trong thời khóa biểu.');
  return slot;
}

export function PATCH(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    const input = await body(request);
    return transaction(() => {
      const current = findSlot(id);
      const slot = timetableValues(input, current);
      const conflict = timetableConflictResponse(slot, id);
      if (conflict) return conflict;

      run(`
        UPDATE timetable_slots SET class_id = ?, teacher_id = ?, day_of_week = ?, start_time = ?, end_time = ?,
          room = ?, status = ?, effective_from = ?, effective_to = ?, updated_at = ?
        WHERE id = ?
      `, slot.class_id, slot.teacher_id, slot.day_of_week, slot.start_time, slot.end_time, slot.room, slot.status,
      slot.effective_from, slot.effective_to, now(), id);
      const db = getDb();
      syncClassScheduleText(db, slot.class_id);
      if (current.class_id !== slot.class_id) syncClassScheduleText(db, current.class_id);
      return json({ slot: findSlot(id) });
    });
  });
}

export function DELETE(_request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    return transaction(() => {
      const slot = findSlot(id);
      run('DELETE FROM timetable_slots WHERE id = ?', id);
      syncClassScheduleText(getDb(), slot.class_id);
      return new Response(null, { status: 204 });
    });
  });
}
