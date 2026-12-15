import type { DatabaseSync } from 'node:sqlite';

export const schemaSql = `
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, username TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL, full_name TEXT NOT NULL, phone TEXT,
 role TEXT NOT NULL CHECK(role IN ('STUDENT','TEACHER','ADMIN')),
 status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','INACTIVE')), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS site_settings (
 key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS courses (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
 category TEXT NOT NULL CHECK(category IN ('IELTS','CAMBRIDGE','THCS_THPT','TOAN_VAN')),
 level_label TEXT NOT NULL, tuition_fee REAL, duration_text TEXT, description TEXT,
 is_published INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0,1)), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS classes (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, course_id TEXT NOT NULL REFERENCES courses(id),
 teacher_id TEXT NOT NULL REFERENCES users(id), campus TEXT NOT NULL, schedule_text TEXT NOT NULL,
 start_date TEXT NOT NULL, max_students INTEGER NOT NULL CHECK(max_students > 0),
 status TEXT NOT NULL CHECK(status IN ('OPEN','ONGOING','COMPLETED')),
 is_public_schedule INTEGER NOT NULL DEFAULT 0 CHECK(is_public_schedule IN (0,1)), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS class_enrollments (
 id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
 student_id TEXT NOT NULL REFERENCES users(id), enrolled_at TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('ACTIVE','DROPPED')), UNIQUE(class_id, student_id)
);
CREATE TABLE IF NOT EXISTS attendance_sessions (
 id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
 session_number INTEGER NOT NULL, session_date TEXT NOT NULL, topic TEXT, notes TEXT,
 created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, UNIQUE(class_id, session_number)
);
CREATE TABLE IF NOT EXISTS attendance_records (
 id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
 student_id TEXT NOT NULL REFERENCES users(id), status TEXT NOT NULL CHECK(status IN ('PRESENT','ABSENT','LATE','EXCUSED')),
 note TEXT, updated_by TEXT NOT NULL REFERENCES users(id), updated_at TEXT NOT NULL, UNIQUE(session_id, student_id)
);
CREATE TABLE IF NOT EXISTS materials (
 id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE, title TEXT NOT NULL,
 type TEXT NOT NULL CHECK(type IN ('LESSON','THEORY','HOMEWORK','FILE')), content_md TEXT, file_url TEXT,
 due_date TEXT, created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quizzes (
 id TEXT PRIMARY KEY, class_id TEXT REFERENCES classes(id) ON DELETE CASCADE, title TEXT NOT NULL,
 subject TEXT NOT NULL, category TEXT NOT NULL, description TEXT, duration_minutes INTEGER NOT NULL CHECK(duration_minutes > 0),
 is_sample INTEGER NOT NULL DEFAULT 0 CHECK(is_sample IN (0,1)),
 is_published INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0,1)),
 created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS quiz_questions (
 id TEXT PRIMARY KEY, quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
 order_index INTEGER NOT NULL, question_text TEXT NOT NULL, options_json TEXT NOT NULL,
 correct_option TEXT NOT NULL, explanation TEXT, points INTEGER NOT NULL DEFAULT 1 CHECK(points > 0),
 UNIQUE(quiz_id, order_index)
);
CREATE TABLE IF NOT EXISTS quiz_attempts (
 id TEXT PRIMARY KEY, quiz_id TEXT NOT NULL REFERENCES quizzes(id), student_id TEXT NOT NULL REFERENCES users(id),
 answers_json TEXT NOT NULL DEFAULT '{}', score REAL, max_score REAL, started_at TEXT NOT NULL,
 submitted_at TEXT, teacher_feedback TEXT
);
CREATE TABLE IF NOT EXISTS progress_reports (
 id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
 student_id TEXT NOT NULL REFERENCES users(id), period_label TEXT NOT NULL, absent_count INTEGER NOT NULL DEFAULT 0,
 homework_completion REAL, listening_score REAL, listening_note TEXT, reading_score REAL, reading_note TEXT,
 speaking_score REAL, speaking_note TEXT, writing_score REAL, writing_note TEXT,
 general_comment TEXT, next_month_plan TEXT, created_by TEXT NOT NULL REFERENCES users(id), updated_at TEXT NOT NULL,
 UNIQUE(class_id, student_id, period_label)
);
CREATE TABLE IF NOT EXISTS posts (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, excerpt TEXT, content_md TEXT NOT NULL,
 cover_image TEXT, category TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('DRAFT','PUBLISHED')),
 seo_title TEXT, seo_description TEXT, author_id TEXT NOT NULL REFERENCES users(id), published_at TEXT, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON class_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_session_date ON attendance_sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_quizzes_class ON quizzes(class_id);
CREATE INDEX IF NOT EXISTS idx_posts_status_date ON posts(status, published_at);
`;

export function initSchema(db: DatabaseSync): void {
  db.exec(schemaSql);
}
