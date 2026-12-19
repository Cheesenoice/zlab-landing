import type { DatabaseSync } from 'node:sqlite';
import type { TimetableSlot } from '../types/zlab.ts';
import { PHYSICAL_ROOM_CODES } from './rooms.ts';

export { CAMPUS_ROOMS, extractRoomCode, getRoomSpec, type CampusRoomSpec } from './rooms.ts';

export type TimetableDay = TimetableSlot['day_of_week'];
export type TimetableCandidate = Pick<TimetableSlot,
  'class_id' | 'teacher_id' | 'day_of_week' | 'start_time' | 'end_time' | 'room'
> & Partial<Pick<TimetableSlot, 'status'>>;
export type TimetableConflict = {
  type: 'TEACHER_CONFLICT' | 'ROOM_CONFLICT' | 'CLASS_CONFLICT';
  conflicting_slot_id: string;
  message: string;
};
export type TimetableSuggestion = Pick<TimetableCandidate, 'day_of_week' | 'start_time' | 'end_time' | 'room'> & {
  score: number;
  reason: string;
};

export const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export const DEFAULT_ROOMS = [...PHYSICAL_ROOM_CODES, 'Online'] as const;
const SHIFTS = [
  ['08:00', '10:00'],
  ['14:00', '16:00'],
  ['17:30', '19:30'],
  ['18:00', '20:00'],
  ['19:00', '21:00'],
  ['19:30', '21:30'],
] as const;

export const dayLabel = (day: TimetableDay) => day === 7 ? 'Chủ nhật' : `Thứ ${day + 1}`;
export const roomKey = (room: string) => room.trim().toLowerCase();

export function toMinutes(time: string): number {
  if (!/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) return NaN;
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const [startA, endA, startB, endB] = [aStart, aEnd, bStart, bEnd].map(toMinutes);
  return Math.max(startA, startB) < Math.min(endA, endB);
}

export function detectConflicts(
  existingSlots: readonly TimetableSlot[],
  candidate: TimetableCandidate,
  excludeSlotId?: string,
): { hasConflict: boolean; conflicts: TimetableConflict[] } {
  const conflicts: TimetableConflict[] = [];
  if (candidate.status === 'CANCELLED') return { hasConflict: false, conflicts };

  const room = roomKey(candidate.room);
  for (const slot of existingSlots) {
    if (slot.id === excludeSlotId || slot.status !== 'ACTIVE' || slot.day_of_week !== candidate.day_of_week
      || !overlaps(candidate.start_time, candidate.end_time, slot.start_time, slot.end_time)) continue;

    const time = `${dayLabel(slot.day_of_week)} · ${slot.start_time}–${slot.end_time}`;
    if (slot.teacher_id === candidate.teacher_id && slot.class_id !== candidate.class_id) {
      conflicts.push({ type: 'TEACHER_CONFLICT', conflicting_slot_id: slot.id, message: `Giáo viên đang dạy lớp khác vào ${time}.` });
    }
    if (roomKey(slot.room) === room) {
      conflicts.push({ type: 'ROOM_CONFLICT', conflicting_slot_id: slot.id, message: `Phòng ${slot.room} đã có lịch vào ${time}.` });
    }
    if (slot.class_id === candidate.class_id) {
      conflicts.push({ type: 'CLASS_CONFLICT', conflicting_slot_id: slot.id, message: `Lớp đã có buổi học vào ${time}.` });
    }
  }
  return { hasConflict: conflicts.length > 0, conflicts };
}

export function suggestSlots({ existingSlots, teacherId, classId, preferredDays = DAYS, rooms = DEFAULT_ROOMS }: {
  existingSlots: readonly TimetableSlot[];
  teacherId: string;
  classId: string;
  preferredDays?: readonly TimetableDay[];
  rooms?: readonly string[];
}): TimetableSuggestion[] {
  const suggestions: TimetableSuggestion[] = [];
  const classRooms = new Set(existingSlots
    .filter((slot) => slot.status === 'ACTIVE' && slot.class_id === classId)
    .map((slot) => roomKey(slot.room)));
  const uniqueRooms = new Map(rooms.map((room) => [roomKey(room), room.trim()]));
  uniqueRooms.delete('');

  for (const day_of_week of new Set(preferredDays)) {
    for (const [start_time, end_time] of SHIFTS) {
      for (const [key, room] of uniqueRooms) {
        const slot = { day_of_week, start_time, end_time, room };
        if (detectConflicts(existingSlots, { ...slot, class_id: classId, teacher_id: teacherId }).hasConflict) continue;

        const familiarRoom = classRooms.has(key);
        const popularShift = day_of_week <= 5 ? start_time >= '17:30' : start_time === '08:00';
        suggestions.push({
          ...slot,
          score: 80 + (familiarRoom ? 12 : 0) + (popularShift ? 6 : 0),
          reason: familiarRoom ? 'Phòng lớp thường học, cả lớp và giáo viên đều rảnh.'
            : popularShift ? 'Ca học phổ biến, phòng và giáo viên đều còn trống.'
              : 'Phòng, giáo viên và lớp đều còn trống.',
        });
      }
    }
  }

  return suggestions.sort((a, b) => b.score - a.score).slice(0, 8);
}

export function syncClassScheduleText(db: DatabaseSync, classId: string): void {
  type ScheduleRow = Pick<TimetableSlot, 'day_of_week' | 'start_time' | 'end_time' | 'room'>;
  const slots = db.prepare(`
    SELECT day_of_week, start_time, end_time, room FROM timetable_slots
    WHERE class_id = ? AND status = 'ACTIVE'
    ORDER BY day_of_week, start_time, end_time, room
  `).all(classId) as unknown as ScheduleRow[];
  const groups = new Map<string, { label: string; days: Set<TimetableDay> }>();
  for (const slot of slots) {
    const key = JSON.stringify([slot.start_time, slot.end_time, roomKey(slot.room)]);
    let group = groups.get(key);
    if (!group) {
      group = { label: `${slot.start_time}–${slot.end_time} · ${slot.room}`, days: new Set() };
      groups.set(key, group);
    }
    group.days.add(slot.day_of_week);
  }
  const schedule = Array.from(groups.values(), ({ label, days }) => `${Array.from(days, dayLabel).join(' & ')} · ${label}`);
  db.prepare('UPDATE classes SET schedule_text = ? WHERE id = ?').run(schedule.join(' / ') || 'Chưa có lịch học', classId);
}
