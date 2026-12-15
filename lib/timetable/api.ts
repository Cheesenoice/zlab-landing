import { all, one } from '@/lib/api/db';
import { date, fail, json, type Input } from '@/lib/api/http';
import type { ClassItem, CourseCategory, TimetableSlot } from '@/lib/types/zlab';
import { DAYS, detectConflicts, toMinutes, type TimetableCandidate, type TimetableConflict, type TimetableDay } from './scheduler';

export type CalendarSlot = TimetableSlot & {
  code: string;
  name: string;
  class_status: ClassItem['status'];
  category: CourseCategory;
  teacher_name: string;
};
export type CalendarClass = Pick<ClassItem, 'id' | 'code' | 'name' | 'teacher_id'>;
export type CalendarTeacher = { id: string; full_name: string };
export type CalendarConflict = TimetableConflict & { slot_id: string };
export type CalendarData = {
  slots: CalendarSlot[];
  classes: CalendarClass[];
  teachers: CalendarTeacher[];
  conflicts: CalendarConflict[];
};

export const calendarSelect = `
  SELECT s.*, c.code, c.name, c.status AS class_status, co.category, u.full_name AS teacher_name
  FROM timetable_slots s
  JOIN classes c ON c.id = s.class_id
  JOIN courses co ON co.id = c.course_id
  JOIN users u ON u.id = s.teacher_id
`;

export function timetableDay(value: unknown): TimetableDay {
  const day = DAYS.find((day) => day === value);
  if (day === undefined) fail(400, 'Hãy chọn một ngày hợp lệ trong tuần.');
  return day;
}

export function timetableReferences(classId: unknown, teacherId: unknown) {
  if (typeof classId !== 'string' || !classId.trim()) fail(400, 'Hãy chọn lớp học.');
  if (typeof teacherId !== 'string' || !teacherId.trim()) fail(400, 'Hãy chọn giáo viên.');

  const class_id = classId.trim();
  const teacher_id = teacherId.trim();
  const item = one<{ start_date: string }>('SELECT start_date FROM classes WHERE id = ?', class_id);
  if (!item) fail(400, 'Lớp học đã chọn không còn tồn tại.');
  if (!one("SELECT id FROM users WHERE id = ? AND role = 'TEACHER'", teacher_id)) {
    fail(400, 'Giáo viên đã chọn không còn tồn tại.');
  }
  return { class_id, teacher_id, start_date: item.start_date };
}

function timetableTime(value: unknown, label: string): string {
  if (typeof value !== 'string' || !Number.isFinite(toMinutes(value))) {
    fail(400, `${label} phải có định dạng giờ và phút, ví dụ 18:00.`);
  }
  return value;
}

export function timetableValues(input: Input, current?: TimetableSlot) {
  const { class_id, teacher_id, start_date } = timetableReferences(
    input.class_id === undefined ? current?.class_id : input.class_id,
    input.teacher_id === undefined ? current?.teacher_id : input.teacher_id,
  );
  const day_of_week = timetableDay(input.day_of_week === undefined ? current?.day_of_week : input.day_of_week);
  const start_time = timetableTime(input.start_time === undefined ? current?.start_time : input.start_time, 'Giờ bắt đầu');
  const end_time = timetableTime(input.end_time === undefined ? current?.end_time : input.end_time, 'Giờ kết thúc');
  if (start_time >= end_time) fail(400, 'Giờ kết thúc phải sau giờ bắt đầu.');

  const room = input.room === undefined ? current?.room : input.room;
  if (typeof room !== 'string' || !room.trim() || room.trim().length > 100) {
    fail(400, 'Hãy nhập tên phòng học tối đa 100 ký tự.');
  }

  const rawStatus = input.status === undefined ? current?.status ?? 'ACTIVE' : input.status;
  if (rawStatus !== 'ACTIVE' && rawStatus !== 'CANCELLED') fail(400, 'Trạng thái buổi học không hợp lệ.');
  const status: TimetableSlot['status'] = rawStatus;
  const effective_from = input.effective_from === undefined
    ? current?.effective_from ?? start_date : date(input.effective_from, 'effective_from');
  const effective_to = input.effective_to === undefined ? current?.effective_to ?? null
    : input.effective_to === null ? null : date(input.effective_to, 'effective_to');
  if (effective_to !== null && effective_to < effective_from) fail(400, 'Ngày kết thúc phải từ ngày áp dụng trở đi.');

  return { class_id, teacher_id, day_of_week, start_time, end_time, room: room.trim(), status, effective_from, effective_to };
}

export function activeTimetableSlots(): TimetableSlot[] {
  return all<TimetableSlot>("SELECT * FROM timetable_slots WHERE status = 'ACTIVE' ORDER BY day_of_week, start_time, id");
}

export function timetableConflictResponse(candidate: TimetableCandidate, excludeSlotId?: string) {
  const { hasConflict, conflicts } = detectConflicts(activeTimetableSlots(), candidate, excludeSlotId);
  if (hasConflict) return json({ error: 'Buổi học bị trùng lịch.', conflicts }, 409);
}
