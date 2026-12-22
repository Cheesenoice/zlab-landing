import { topics, schedules } from '../../components/landing/puzzle/published-programs.ts';
import type { DatabaseSync } from 'node:sqlite';
import { seedLeadsAndWebhooks } from './seed-leads.ts';

type Migration = {
  id: string;
  up: (db: DatabaseSync) => void;
};

function addMissingColumns(
  db: DatabaseSync,
  table: 'quizzes' | 'quiz_questions' | 'quiz_attempts',
  columns: Record<string, string>,
): void {
  const existing = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(({ name }) => name));
  for (const [name, definition] of Object.entries(columns)) {
    if (!existing.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
  }
}

const migrations: readonly Migration[] = [
  {
    id: '001_v2_leads_and_webhooks',
    up: (db) => db.exec(`
      CREATE TABLE IF NOT EXISTS consultation_leads (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        target_course TEXT,
        preferred_schedule TEXT,
        source_page TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'CONTACTED', 'SCHEDULED', 'ENROLLED', 'CLOSED')),
        notes TEXT,
        automation_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (automation_status IN ('PENDING', 'SUCCESS', 'PARTIAL', 'FAILED', 'SKIPPED')),
        assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
        consent_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_leads_status_date ON consultation_leads(status, created_at);
      CREATE INDEX IF NOT EXISTS idx_leads_phone ON consultation_leads(phone);

      CREATE TABLE IF NOT EXISTS automation_webhooks (
        id TEXT PRIMARY KEY,
        channel TEXT NOT NULL CHECK (channel IN ('GOOGLE_SHEETS', 'TELEGRAM', 'ZALO_OA', 'GMAIL')),
        endpoint_url TEXT NOT NULL,
        config_json TEXT NOT NULL DEFAULT '{}',
        is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0, 1)),
        last_triggered_at TEXT,
        last_status TEXT CHECK (last_status IN ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS automation_logs (
        id TEXT PRIMARY KEY,
        webhook_id TEXT NOT NULL REFERENCES automation_webhooks(id),
        lead_id TEXT REFERENCES consultation_leads(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL,
        idempotency_key TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED')),
        attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
        response_code INTEGER,
        error_message TEXT,
        next_retry_at TEXT,
        created_at TEXT NOT NULL,
        completed_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_automation_retry ON automation_logs(status, next_retry_at);
    `),
  },
  {
    id: '002_v2_timetable_slots',
    up: (db) => db.exec(`
      CREATE TABLE IF NOT EXISTS timetable_slots (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
        start_time TEXT NOT NULL CHECK (start_time GLOB '[0-2][0-9]:[0-5][0-9]' AND start_time < '24:00'),
        end_time TEXT NOT NULL CHECK (end_time GLOB '[0-2][0-9]:[0-5][0-9]' AND end_time < '24:00' AND end_time > start_time),
        room TEXT NOT NULL,
        teacher_id TEXT NOT NULL REFERENCES users(id),
        effective_from TEXT NOT NULL,
        effective_to TEXT CHECK (effective_to >= effective_from),
        status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CANCELLED')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_timetable_teacher_day ON timetable_slots(teacher_id, day_of_week);
      CREATE INDEX IF NOT EXISTS idx_timetable_room_day ON timetable_slots(room, day_of_week);
      CREATE INDEX IF NOT EXISTS idx_timetable_class_day ON timetable_slots(class_id, day_of_week);
    `),
  },
  {
    id: '003_v2_classroom_assignments',
    up: (db) => db.exec(`
      CREATE TABLE IF NOT EXISTS assignments (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        instructions_md TEXT NOT NULL,
        attachment_url TEXT,
        due_at TEXT,
        max_score REAL NOT NULL DEFAULT 10 CHECK (max_score > 0),
        status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED')),
        created_by TEXT NOT NULL REFERENCES users(id),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_assignments_class_due ON assignments(class_id, due_at);

      CREATE TABLE IF NOT EXISTS assignment_submissions (
        id TEXT PRIMARY KEY,
        assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL REFERENCES users(id),
        text_answer TEXT,
        file_url TEXT,
        link_url TEXT,
        submitted_at TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('SUBMITTED', 'LATE', 'GRADED')),
        score REAL CHECK (score >= 0),
        teacher_feedback TEXT,
        graded_by TEXT REFERENCES users(id),
        graded_at TEXT,
        UNIQUE (assignment_id, student_id)
      );
      CREATE INDEX IF NOT EXISTS idx_assignment_submissions_student ON assignment_submissions(student_id);
    `),
  },
  {
    id: '004_v2_ielts_practice_extensions',
    up(db) {
      addMissingColumns(db, 'quizzes', {
        skill_type: "TEXT NOT NULL DEFAULT 'GENERAL' CHECK (skill_type IN ('GENERAL', 'READING', 'LISTENING', 'WRITING'))",
        passage_md: 'TEXT',
        audio_url: 'TEXT',
        audio_script: 'TEXT',
        writing_prompt: 'TEXT',
        writing_min_words: 'INTEGER CHECK (writing_min_words > 0)',
        sections_json: 'TEXT',
        import_schema_version: 'TEXT',
      });
      addMissingColumns(db, 'quiz_questions', {
        question_type: "TEXT NOT NULL DEFAULT 'MCQ' CHECK (question_type IN ('MCQ', 'TFNG', 'FILL_BLANK', 'MATCHING', 'ESSAY'))",
        section_label: 'TEXT',
        accepted_answers_json: 'TEXT',
      });
      addMissingColumns(db, 'quiz_attempts', {
        writing_text: 'TEXT',
        word_count: 'INTEGER CHECK (word_count >= 0)',
        rubric_json: 'TEXT',
        grading_status: "TEXT NOT NULL DEFAULT 'AUTO_GRADED' CHECK (grading_status IN ('AUTO_GRADED', 'PENDING_REVIEW', 'GRADED'))",
      });
    },
  },
  {
    id: '005_v2_automation_delivery_details',
    up(db) {
      db.exec(`
        CREATE TEMP TABLE saved_automation_logs AS SELECT * FROM automation_logs;
        DROP TABLE automation_logs;

        ALTER TABLE consultation_leads RENAME TO previous_consultation_leads;
        CREATE TABLE consultation_leads (
          id TEXT PRIMARY KEY,
          full_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT,
          target_course TEXT,
          preferred_schedule TEXT,
          source_page TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'CONTACTED', 'SCHEDULED', 'ENROLLED', 'CLOSED')),
          notes TEXT,
          automation_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (automation_status IN ('PENDING', 'SENT', 'PARTIAL', 'FAILED')),
          assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
          consent_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        INSERT INTO consultation_leads
          SELECT id, full_name, phone, email, target_course, preferred_schedule, source_page, status, notes,
            CASE automation_status WHEN 'SUCCESS' THEN 'SENT' WHEN 'SKIPPED' THEN 'PENDING' ELSE automation_status END,
            assigned_to, consent_at, created_at, updated_at
          FROM previous_consultation_leads;
        DROP TABLE previous_consultation_leads;
        CREATE INDEX idx_leads_status_date ON consultation_leads(status, created_at);
        CREATE INDEX idx_leads_phone ON consultation_leads(phone);

        ALTER TABLE automation_webhooks RENAME TO previous_automation_webhooks;
        CREATE TABLE automation_webhooks (
          id TEXT PRIMARY KEY,
          channel TEXT NOT NULL CHECK (channel IN ('GOOGLE_SHEETS', 'TELEGRAM', 'ZALO_OA', 'GMAIL')),
          endpoint_url TEXT NOT NULL,
          config_json TEXT NOT NULL DEFAULT '{}',
          is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0, 1)),
          last_triggered_at TEXT,
          last_status TEXT CHECK (last_status IN ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'DRY_RUN')),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        INSERT INTO automation_webhooks
          SELECT id, channel, endpoint_url, config_json, is_enabled, last_triggered_at, last_status, created_at, updated_at
          FROM previous_automation_webhooks;
        DROP TABLE previous_automation_webhooks;

        CREATE TABLE automation_logs (
          id TEXT PRIMARY KEY,
          webhook_id TEXT NOT NULL REFERENCES automation_webhooks(id),
          lead_id TEXT REFERENCES consultation_leads(id) ON DELETE SET NULL,
          channel TEXT NOT NULL CHECK (channel IN ('GOOGLE_SHEETS', 'TELEGRAM', 'ZALO_OA', 'GMAIL')),
          event_type TEXT NOT NULL,
          idempotency_key TEXT NOT NULL UNIQUE,
          status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'DRY_RUN')),
          attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
          response_code INTEGER,
          response_body TEXT,
          payload_json TEXT,
          error_message TEXT,
          next_retry_at TEXT,
          created_at TEXT NOT NULL,
          completed_at TEXT
        );
        INSERT INTO automation_logs (
          id, webhook_id, lead_id, channel, event_type, idempotency_key, status, attempt_count,
          response_code, error_message, next_retry_at, created_at, completed_at
        )
          SELECT logs.id, logs.webhook_id, logs.lead_id, webhooks.channel, logs.event_type,
            logs.idempotency_key, logs.status, logs.attempt_count, logs.response_code, logs.error_message,
            logs.next_retry_at, logs.created_at, logs.completed_at
          FROM saved_automation_logs logs JOIN automation_webhooks webhooks ON webhooks.id = logs.webhook_id;
        DROP TABLE saved_automation_logs;
        CREATE INDEX idx_automation_retry ON automation_logs(status, next_retry_at);
        CREATE INDEX idx_automation_history ON automation_logs(created_at);
        CREATE INDEX idx_automation_lead_history ON automation_logs(lead_id, created_at);
      `);
      seedLeadsAndWebhooks(db);
    },
  },
  {
    id: '006_v2_private_assignment_uploads',
    up: (db) => db.exec(`
      CREATE TABLE IF NOT EXISTS private_assignment_uploads (
        filename TEXT PRIMARY KEY,
        uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_assignment_submissions_file ON assignment_submissions(file_url);
    `),
  },
  {
    id: '007_v3_rich_practice_review',
    up(db) {
      addMissingColumns(db, 'quizzes', {
        vocabulary_json: 'TEXT',
        note_template_md: 'TEXT',
        test_code: 'TEXT',
        difficulty_label: 'TEXT',
      });
      // SQLite cannot change the question type CHECK constraint in place.
      db.exec(`
        CREATE TABLE quiz_questions_v3 (
          id TEXT PRIMARY KEY,
          quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
          order_index INTEGER NOT NULL,
          question_text TEXT NOT NULL,
          options_json TEXT NOT NULL,
          correct_option TEXT NOT NULL,
          explanation TEXT,
          points INTEGER NOT NULL DEFAULT 1 CHECK (points > 0),
          question_type TEXT NOT NULL DEFAULT 'MCQ' CHECK (question_type IN
            ('MCQ', 'TFNG', 'FILL_BLANK', 'NOTE_COMPLETION', 'MATCHING', 'ESSAY')),
          section_label TEXT,
          accepted_answers_json TEXT,
          UNIQUE (quiz_id, order_index)
        );
        INSERT INTO quiz_questions_v3
          (id, quiz_id, order_index, question_text, options_json, correct_option, explanation,
           points, question_type, section_label, accepted_answers_json)
        SELECT id, quiz_id, order_index, question_text, options_json, correct_option, explanation,
          points, question_type, section_label, accepted_answers_json
        FROM quiz_questions;
        DROP TABLE quiz_questions;
        ALTER TABLE quiz_questions_v3 RENAME TO quiz_questions;
      `);
      addMissingColumns(db, 'quiz_questions', {
        evidence_id: 'TEXT',
        evidence_paragraph: 'INTEGER',
        evidence_quote: 'TEXT',
        explanation_steps_json: 'TEXT',
      });
    },
  },
  {
    id: '008_program_catalog',
    up(db) {
      db.exec(`
        CREATE TABLE programs (
          id TEXT PRIMARY KEY, category TEXT NOT NULL, title TEXT NOT NULL, subtitle TEXT,
          sticker INTEGER NOT NULL DEFAULT 0, is_published INTEGER NOT NULL DEFAULT 1,
          color TEXT, image_url TEXT, sort_order INTEGER NOT NULL DEFAULT 100
        );
        ALTER TABLE courses ADD COLUMN program_id TEXT REFERENCES programs(id) ON DELETE RESTRICT;
        CREATE INDEX courses_program ON courses(program_id);
        ALTER TABLE courses ADD COLUMN color TEXT;
        ALTER TABLE courses ADD COLUMN image_url TEXT;
        ALTER TABLE courses ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 100;
        ALTER TABLE classes ADD COLUMN color TEXT;
        ALTER TABLE classes ADD COLUMN image_url TEXT;
        ALTER TABLE classes ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 100;
      `);
      const defaults = [
  {
    key: 'THCS_THPT', slug: 'tieng-anh-pho-thong', title: 'Tiếng Anh THCS–THPT',
    subtitle: 'Ôn ngữ pháp, luyện giao tiếp và ôn thi tiếng Anh vào lớp 10.',
    color: '#ffea85', photo: 'hero-classroom', sticker: 0,
  },
  {
    key: 'CAMBRIDGE', slug: 'cambridge', title: 'Cambridge',
    subtitle: 'KET tiêu chuẩn, KET toàn diện và lộ trình lên PET (B1).',
    color: '#d7c6ff', photo: 'cambridge-class', sticker: 1,
  },
  {
    key: 'IELTS', slug: 'ielts', title: 'IELTS',
    subtitle: 'Pre-IELTS, Foundation, Heroer và Intensive theo từng mức điểm.',
    color: '#99ebd8', photo: 'speaking-1on1', sticker: 2,
  },
  {
    key: 'TOAN_VAN', slug: 'toan-ngu-van', title: 'Toán & Ngữ văn',
    subtitle: 'Lớp theo khối 6–9 và nhóm bổ trợ Toán, Văn cho học sinh lớp 6–8.',
    color: '#ffc9a7', photo: 'reading-lab', sticker: 3,
  },
];
      defaults.forEach((g,i) => {
        db.prepare('INSERT INTO programs VALUES (?,?,?,?,?,1,?,?,?)').run(g.slug,g.key,g.title,g.subtitle,g.sticker,g.color,'/assets/demo/'+g.photo+'.jpg',10*i+10);
        db.prepare('UPDATE courses SET program_id=? WHERE category=?').run(g.slug,g.key);
      });
      db.exec(`
        UPDATE courses SET is_published=0 WHERE id IN ('crs-thcs-thpt','crs-toan-van')
          AND EXISTS (SELECT 1 FROM schema_migrations WHERE id='seed_puzzle_programs_v1');
        CREATE TRIGGER program_default AFTER INSERT ON courses WHEN NEW.program_id IS NULL BEGIN
          UPDATE courses SET program_id=(SELECT id FROM programs WHERE category=NEW.category ORDER BY sort_order,id LIMIT 1) WHERE id=NEW.id;
        END;
      `);
    },
  },
  {
    id: '009_puzzle_content',
    up(db) {
      db.exec(`
        ALTER TABLE programs ADD COLUMN description TEXT;
        ALTER TABLE programs ADD COLUMN reference_schedule TEXT;
        ALTER TABLE programs ADD COLUMN schedule_notice TEXT;
        ALTER TABLE courses ADD COLUMN short_title TEXT;
        ALTER TABLE courses ADD COLUMN audience TEXT;
        ALTER TABLE courses ADD COLUMN focus TEXT;
        ALTER TABLE courses ADD COLUMN fee_period TEXT;
        ALTER TABLE classes ADD COLUMN description TEXT;
        ALTER TABLE classes ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0 CHECK(is_demo IN (0,1));
        UPDATE classes SET is_demo=1 WHERE id LIKE 'demo-class-%' OR id LIKE 'cls-%';
      `);
      const original = {THCS_THPT:'tieng-anh-pho-thong',CAMBRIDGE:'cambridge',IELTS:'ielts',TOAN_VAN:'toan-ngu-van'};
      for (const key of Object.keys(original) as Array<keyof typeof original>) {
        const history = schedules[key].map(row => row.join(' · ')).join('\n\n');
        db.prepare('UPDATE programs SET reference_schedule=?,schedule_notice=? WHERE id=?')
          .run(history,'Liên hệ ZLAB để xác nhận lịch mới và học phí.',original[key]);
        topics[key].forEach((topic,index) => {
          db.prepare(`UPDATE courses SET short_title=?, focus=?, sort_order=CASE WHEN sort_order=100 THEN ? ELSE sort_order END
            WHERE code=? AND program_id=?`).run(topic.label,topic.focus,(index+1)*10,topic.code,original[key]);
        });
      }
    },
  },
];

export function runMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const findApplied = db.prepare('SELECT id FROM schema_migrations WHERE id = ?');
  const recordApplied = db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)');

  for (const { id, up } of migrations) {
    if (findApplied.get(id)) continue;

    // Check again under the write lock in case another process applied it.
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!findApplied.get(id)) {
        up(db);
        recordApplied.run(id, new Date().toISOString());
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw new Error(`SQLite migration failed: ${id}`, { cause: error });
    }
  }
}
