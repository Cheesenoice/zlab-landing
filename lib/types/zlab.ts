export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'INACTIVE';

export interface User {
  id: string; email: string; username: string; password_hash: string; full_name: string;
  phone: string | null; role: UserRole; status: UserStatus; created_at: string;
}
export interface SiteSettings { key: string; value_json: string; updated_at: string }
export type CourseCategory = 'IELTS' | 'CAMBRIDGE' | 'THCS_THPT' | 'TOAN_VAN';
export interface Course {
  id: string; code: string; title: string; category: CourseCategory; level_label: string;
  tuition_fee: number | null; duration_text: string | null; description: string | null;
  is_published: boolean; created_at: string;
}
export interface ClassItem {
  id: string; code: string; name: string; course_id: string; teacher_id: string; campus: string;
  schedule_text: string; start_date: string; max_students: number;
  status: 'OPEN' | 'ONGOING' | 'COMPLETED'; is_public_schedule: boolean; created_at: string;
}
export interface ClassEnrollment {
  id: string; class_id: string; student_id: string; enrolled_at: string; status: 'ACTIVE' | 'DROPPED';
}
export interface AttendanceSession {
  id: string; class_id: string; session_number: number; session_date: string; topic: string | null;
  notes: string | null; created_by: string; created_at: string;
}
export interface AttendanceRecord {
  id: string; session_id: string; student_id: string; status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  note: string | null; updated_by: string; updated_at: string;
}
export interface Material {
  id: string; class_id: string; title: string; type: 'LESSON' | 'THEORY' | 'HOMEWORK' | 'FILE';
  content_md: string | null; file_url: string | null; due_date: string | null;
  created_by: string; created_at: string;
}
export interface Quiz {
  id: string; class_id: string | null; title: string; subject: string; category: string;
  description: string | null; duration_minutes: number; is_sample: boolean; is_published: boolean;
  created_by: string; created_at: string;
}
export interface QuizQuestion {
  id: string; quiz_id: string; order_index: number; question_text: string; options_json: string;
  correct_option: string; explanation: string | null; points: number;
}
export interface QuizAttempt {
  id: string; quiz_id: string; student_id: string; answers_json: string; score: number | null;
  max_score: number | null; started_at: string; submitted_at: string | null; teacher_feedback: string | null;
}
export interface ProgressReport {
  id: string; class_id: string; student_id: string; period_label: string; absent_count: number;
  homework_completion: number | null; listening_score: number | null; listening_note: string | null;
  reading_score: number | null; reading_note: string | null; speaking_score: number | null;
  speaking_note: string | null; writing_score: number | null; writing_note: string | null;
  general_comment: string | null; next_month_plan: string | null; created_by: string; updated_at: string;
}
export interface Post {
  id: string; title: string; slug: string; excerpt: string | null; content_md: string;
  cover_image: string | null; category: string; status: 'DRAFT' | 'PUBLISHED'; seo_title: string | null;
  seo_description: string | null; author_id: string; published_at: string | null; updated_at: string;
}
export type SessionUser = Pick<User, 'id' | 'email' | 'username' | 'full_name' | 'role'>;
