export interface CampusRoomSpec {
  code: string;
  floor: number;
  sizeTier: 'SMALL' | 'LARGE';
  standardCapacity: number;
  maxFlexExtra: number;
  label: string;
}

export const CAMPUS_ROOMS: CampusRoomSpec[] = [
  { code: 'P101', floor: 1, sizeTier: 'SMALL', standardCapacity: 12, maxFlexExtra: 2, label: 'Tầng 1 · Phòng nhỏ (12 chỗ)' },
  { code: 'P102', floor: 1, sizeTier: 'SMALL', standardCapacity: 14, maxFlexExtra: 2, label: 'Tầng 1 · Phòng nhỏ (14 chỗ)' },
  { code: 'P201', floor: 2, sizeTier: 'SMALL', standardCapacity: 14, maxFlexExtra: 2, label: 'Tầng 2 · Phòng nhỏ (14 chỗ)' },
  { code: 'P202', floor: 2, sizeTier: 'SMALL', standardCapacity: 16, maxFlexExtra: 2, label: 'Tầng 2 · Phòng nhỏ (16 chỗ)' },
  { code: 'P301', floor: 3, sizeTier: 'LARGE', standardCapacity: 24, maxFlexExtra: 2, label: 'Tầng 3 · Phòng lớn (24 chỗ)' },
  { code: 'P302', floor: 3, sizeTier: 'LARGE', standardCapacity: 26, maxFlexExtra: 2, label: 'Tầng 3 · Phòng lớn (26 chỗ)' },
  { code: 'P401', floor: 4, sizeTier: 'LARGE', standardCapacity: 26, maxFlexExtra: 4, label: 'Tầng 4 · Hội trường (26 chỗ)' },
];

export const PHYSICAL_ROOM_CODES = CAMPUS_ROOMS.map((r) => r.code);

export function extractRoomCode(scheduleText: string): string | null {
  const match = scheduleText.match(/\b(P[1-4]0[1-2])\b/i);
  return match ? match[1].toUpperCase() : null;
}

export function getRoomSpec(roomCode?: string | null): CampusRoomSpec | null {
  if (!roomCode) return null;
  const upper = roomCode.trim().toUpperCase();
  return CAMPUS_ROOMS.find((r) => r.code === upper) ?? null;
}
