import { ADMIN, authorized, body, fail, json } from '@/lib/api/http';
import { activeTimetableSlots, timetableDay, timetableReferences } from '@/lib/timetable/api';
import { suggestSlots } from '@/lib/timetable/scheduler';

export const runtime = 'nodejs';

export function POST(request: Request) {
  return authorized(ADMIN, async () => {
    const input = await body(request);
    const { class_id: classId, teacher_id: teacherId } = timetableReferences(input.class_id, input.teacher_id);
    const days = input.preferred_days;
    if (days !== undefined && (!Array.isArray(days) || days.length > 7)) {
      fail(400, 'Hãy chọn tối đa bảy ngày trong tuần.');
    }
    const excludeSlotId = input.exclude_slot_id;
    if (excludeSlotId !== undefined && (typeof excludeSlotId !== 'string' || !excludeSlotId.trim())) {
      fail(400, 'Buổi học cần chỉnh sửa không hợp lệ.');
    }

    const suggestions = suggestSlots({
      existingSlots: activeTimetableSlots().filter((slot) => slot.id !== excludeSlotId),
      classId,
      teacherId,
      preferredDays: days?.map(timetableDay),
    });
    return json({ suggestions });
  });
}
