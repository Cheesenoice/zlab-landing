import type { CourseCategory } from '@/lib/types/zlab';
import type { PublicCourse } from './shared';

// Levels are comparable within each program. New codes follow the known levels.
const levels: Record<CourseCategory, string[]> = {
  THCS_THPT: ['ENG-THCS', 'ENG-10', 'ENG-THPT', 'ENG-SPEAK', 'ENG-THCS-THPT'],
  CAMBRIDGE: ['CAM-KET', 'CAM-KET-PLUS', 'CAM-PET'],
  IELTS: ['PRE-IELTS', 'IELTS-FOUNDATION', 'IELTS-HERO', 'IELTS-65', 'IELTS-SKILLS'],
  TOAN_VAN: ['MATH-69', 'LIT-69', 'TV-SUPPORT', 'TOAN-VAN-6-9'],
};

export const programOrder = Object.keys(levels) as CourseCategory[];

function levelOf(course: PublicCourse) {
  const codes = levels[course.category];
  const index = codes.indexOf(course.code);
  return index < 0 ? codes.length : index;
}

export function byProgramAndLevel(courses: PublicCourse[]) {
  return [...courses].sort((a, b) =>
    programOrder.indexOf(a.category) - programOrder.indexOf(b.category) ||
    (a.sort_order ?? 100) - (b.sort_order ?? 100) ||
    levelOf(a) - levelOf(b)
  );
}
