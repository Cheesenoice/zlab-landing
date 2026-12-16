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
export const consultationLeadStatuses = ['NEW', 'CONTACTED', 'SCHEDULED', 'ENROLLED', 'CLOSED'] as const;
export type ConsultationLeadStatus = typeof consultationLeadStatuses[number];

export interface ConsultationLead {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  target_course: string | null;
  preferred_schedule: string | null;
  source_page: string;
  status: ConsultationLeadStatus;
  notes: string | null;
  automation_status: 'PENDING' | 'SENT' | 'PARTIAL' | 'FAILED';
  assigned_to: string | null;
  consent_at: string;
  created_at: string;
  updated_at: string;
}

export type AutomationDeliveryStatus = 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'DRY_RUN';
export const automationChannels = ['GOOGLE_SHEETS', 'TELEGRAM', 'ZALO_OA', 'GMAIL'] as const;

export interface AutomationWebhook {
  id: string;
  channel: typeof automationChannels[number];
  endpoint_url: string;
  config_json: string;
  is_enabled: boolean;
  last_triggered_at: string | null;
  last_status: AutomationDeliveryStatus | null;
  created_at: string;
  updated_at: string;
}

export interface AutomationLog {
  id: string;
  webhook_id: string;
  lead_id: string | null;
  channel: AutomationWebhook['channel'];
  event_type: string;
  idempotency_key: string;
  status: AutomationDeliveryStatus;
  attempt_count: number;
  response_code: number | null;
  response_body: string | null;
  payload_json: string | null;
  error_message: string | null;
  next_retry_at: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface TimetableSlot {
  id: string;
  class_id: string;
  day_of_week: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  start_time: string;
  end_time: string;
  room: string;
  teacher_id: string;
  effective_from: string;
  effective_to: string | null;
  status: 'ACTIVE' | 'CANCELLED';
  created_at: string;
  updated_at: string;
}

export interface Assignment {
  id: string;
  class_id: string;
  title: string;
  instructions_md: string;
  attachment_url: string | null;
  due_at: string | null;
  max_score: number;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AssignmentSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  text_answer: string | null;
  file_url: string | null;
  link_url: string | null;
  submitted_at: string;
  status: 'SUBMITTED' | 'LATE' | 'GRADED';
  score: number | null;
  teacher_feedback: string | null;
  graded_by: string | null;
  graded_at: string | null;
}

export type PracticeSkillType = 'GENERAL' | 'READING' | 'LISTENING' | 'WRITING';
export type PracticeQuestionType = 'MCQ' | 'TFNG' | 'FILL_BLANK' | 'NOTE_COMPLETION' | 'MATCHING' | 'ESSAY';
export type PracticeGradingStatus = 'AUTO_GRADED' | 'PENDING_REVIEW' | 'GRADED';

export interface PracticeVocabularyItem {
  word: string;
  pos?: string;
  ipa?: string;
  meaning_vi: string;
  example?: string;
}

export interface LinearExplanationStep {
  title: string;
  body: string;
  highlight_quote?: string;
}

export interface LinearExplanationData {
  steps: LinearExplanationStep[];
  paraphrases?: { question_text: string; passage_text: string }[];
  distractor_note?: string;
}

export type WritingRubric = {
  coherence_cohesion: number;
  lexical_resource: number;
  grammatical_range_accuracy: number;
  feedback?: string;
} & (
  | { task_achievement: number; task_response?: never }
  | { task_response: number; task_achievement?: never }
);

type PracticeImportQuestionBase = Pick<QuizQuestion, 'order_index' | 'question_text' | 'points'> & {
  id: string;
  explanation?: string | null;
  evidence_id?: string;
  evidence_paragraph?: number;
  evidence_quote?: string;
  explanation_steps?: LinearExplanationData;
};

export type PracticeImportQuestionV1 = PracticeImportQuestionBase & (
  | { question_type: 'MCQ' | 'MATCHING'; options: string[]; correct_option: string; accepted_answers?: [] }
  | { question_type: 'TFNG'; options: ['TRUE', 'FALSE', 'NOT GIVEN']; correct_option: 'TRUE' | 'FALSE' | 'NOT GIVEN'; accepted_answers?: [] }
  | { question_type: 'FILL_BLANK' | 'NOTE_COMPLETION'; options?: []; correct_option?: null; accepted_answers: [string, ...string[]] }
  | { question_type: 'ESSAY'; options?: []; correct_option?: null; accepted_answers?: [] }
);

export interface PracticeImportSectionV1 {
  id: string;
  label: string;
  instructions_md: string;
  passage_md?: string | null;
  audio_url?: string | null;
  audio_script?: string | null;
  writing_prompt?: string | null;
  writing_min_words?: number | null;
  questions: PracticeImportQuestionV1[];
}

export interface ZlabPracticeImportV1 {
  schema_version?: 1 | 2;
  test_code?: string;
  difficulty_label?: string;
  note_template_md?: string;
  vocabulary?: PracticeVocabularyItem[];
  title: string;
  subject: string;
  category: string;
  skill_type: PracticeSkillType;
  duration_minutes: number;
  sections: PracticeImportSectionV1[];
}

export interface ZlabPracticeImportV2 extends ZlabPracticeImportV1 {
  schema_version: 2;
}

export interface Quiz {
  id: string; class_id: string | null; title: string; subject: string; category: string;
  description: string | null; duration_minutes: number; is_sample: boolean; is_published: boolean;
  created_by: string; created_at: string;
  skill_type: PracticeSkillType;
  passage_md: string | null;
  audio_url: string | null;
  audio_script: string | null;
  writing_prompt: string | null;
  writing_min_words: number | null;
  sections_json: string | null;
  import_schema_version: string | null;
  vocabulary_json: string | null;
  note_template_md: string | null;
  test_code: string | null;
  difficulty_label: string | null;
}
export interface QuizQuestion {
  id: string; quiz_id: string; order_index: number; question_text: string; options_json: string;
  correct_option: string; explanation: string | null; points: number;
  question_type: PracticeQuestionType;
  section_label: string | null;
  accepted_answers_json: string | null;
  evidence_id: string | null;
  evidence_paragraph: number | null;
  evidence_quote: string | null;
  explanation_steps_json: string | null;
}
export interface QuizAttempt {
  id: string; quiz_id: string; student_id: string; answers_json: string; score: number | null;
  max_score: number | null; started_at: string; submitted_at: string | null; teacher_feedback: string | null;
  writing_text: string | null;
  word_count: number | null;
  rubric_json: string | null;
  grading_status: PracticeGradingStatus;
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
