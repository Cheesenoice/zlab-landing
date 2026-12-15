import type { CourseCategory } from '@/lib/types/zlab';

export const consultationCourses = ['IELTS', 'Pre-IELTS', 'Cambridge KET', 'Tiếng Anh phổ thông', 'Toán & Ngữ văn'] as const;
export const consultationSchedules = ['Tối 2-4', 'Tối 3-5', 'Cuối tuần', 'Linh hoạt'] as const;

export type ConsultationCourse = typeof consultationCourses[number];

const courseByCategory = {
  IELTS: 'IELTS',
  CAMBRIDGE: 'Cambridge KET',
  THCS_THPT: 'Tiếng Anh phổ thông',
  TOAN_VAN: 'Toán & Ngữ văn',
} satisfies Record<CourseCategory, ConsultationCourse>;

export function consultationCourse(category: CourseCategory, title: string): ConsultationCourse {
  if (category === 'IELTS' && /\bpre[\s-]*ielts\b/i.test(title)) return 'Pre-IELTS';
  return courseByCategory[category];
}
