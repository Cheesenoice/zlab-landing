import type { CourseCategory } from '@/lib/types/zlab';

export const categories: Record<CourseCategory, string> = {
  IELTS: 'IELTS',
  CAMBRIDGE: 'Cambridge KET',
  THCS_THPT: 'Tiếng Anh THCS–THPT',
  TOAN_VAN: 'Toán & Ngữ văn',
};

export interface PublicClass {
  id: string;
  code: string;
  name: string;
  course_title: string;
  category: CourseCategory;
  level_label: string;
  tuition_fee: number | null;
  duration_text: string | null;
  teacher_name: string;
  campus: string;
  schedule_text: string;
  start_date: string;
  max_students: number;
  enrolled_count: number;
  status: 'OPEN' | 'ONGOING';
}

export interface PublicCourse {
  id: string;
  code: string;
  title: string;
  category: CourseCategory;
  level_label: string;
  description: string | null;
  duration_text: string | null;
  tuition_fee: number | null;
  open_class_count: number;
  open_seat_count: number;
}

export interface PublicSampleTest {
  id: string;
  title: string;
  duration_minutes: number;
  question_count: number;
}

export interface LandingContent {
  note: string;
  title: string;
  lead: string;
  announcement: string;
  phone: string;
  phoneHref: string;
  zaloUrl: string;
  facebookUrl?: string;
  address: string;
  hours?: string;
  mapUrl?: string;
}

export interface PublicPostPreview {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
}

export function localDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(+date) ? value : new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

export const remainingSeats = (item: PublicClass) => Math.max(0, item.max_students - item.enrolled_count);

export function formatTuition(fee: number | null): string {
  return fee === null ? 'Liên hệ' : `${fee.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}đ`;
}
