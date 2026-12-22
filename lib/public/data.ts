import { getDb } from '@/lib/db/client';
import { extractHintText, publicOptions, publicSectionsJson } from '@/lib/api/quizzes';
import type { CatalogProgram } from './shared';
import type { CourseCategory, Post, Quiz } from '@/lib/types/zlab';
import type { LandingContent, PublicClass, PublicCourse, PublicPostPreview, PublicSampleTest } from './shared';

const plain = <T,>(row: T | undefined): T | undefined => (row ? { ...row } : undefined);
const plainAll = <T,>(rows: T[]): T[] => rows.map((row) => ({ ...row }));

export function publicPrograms() {
  return plainAll(getDb().prepare('SELECT * FROM programs WHERE is_published=1 ORDER BY sort_order,title').all() as unknown as CatalogProgram[]);
}

export function publicCourses(category?: CourseCategory): PublicCourse[] {
  return plainAll(getDb().prepare(`
    WITH open_classes AS (
      SELECT c.course_id,
        MAX(0, c.max_students - (SELECT COUNT(*) FROM class_enrollments e
          WHERE e.class_id = c.id AND e.status = 'ACTIVE')) AS seats
      FROM classes c
      WHERE c.is_public_schedule = 1 AND c.status = 'OPEN'
        AND substr(c.start_date, 1, 10) >= date('now', '+7 hours')
    ), availability AS (
      SELECT course_id, COUNT(*) AS open_class_count, SUM(seats) AS open_seat_count
      FROM open_classes WHERE seats > 0 GROUP BY course_id
    )
    SELECT co.short_title,co.audience,co.focus,co.fee_period,co.program_id,co.color,co.image_url,co.sort_order,co.id, co.code, co.title, co.category, co.level_label, co.description, co.duration_text, co.tuition_fee,
      COALESCE(a.open_class_count, 0) AS open_class_count, COALESCE(a.open_seat_count, 0) AS open_seat_count
    FROM courses co JOIN programs p ON p.id=co.program_id AND p.is_published=1
    LEFT JOIN availability a ON a.course_id = co.id
    WHERE co.is_published = 1 AND (? IS NULL OR co.category = ?)
    ORDER BY p.sort_order,co.sort_order,co.created_at, co.title, co.id
  `).all(category ?? null, category ?? null) as unknown as PublicCourse[]);
}

export function publicClasses(category?: CourseCategory): PublicClass[] {
  return plainAll(getDb().prepare(`
    SELECT c.description,c.is_demo,c.color,c.image_url,c.sort_order,c.id, c.course_id, c.code, c.name, co.title AS course_title, co.category, co.level_label,
           co.tuition_fee, co.duration_text, u.full_name AS teacher_name, c.campus, c.schedule_text, c.start_date,
           c.max_students, c.status,
           (SELECT COUNT(*) FROM class_enrollments e WHERE e.class_id = c.id AND e.status = 'ACTIVE') AS enrolled_count
    FROM classes c JOIN courses co ON co.id = c.course_id AND co.is_published=1 JOIN programs p ON p.id=co.program_id AND p.is_published=1 JOIN users u ON u.id = c.teacher_id
    WHERE c.is_public_schedule = 1 AND c.status IN ('OPEN', 'ONGOING')
      AND (? IS NULL OR co.category = ?)
    ORDER BY c.sort_order, CASE c.status WHEN 'OPEN' THEN 0 ELSE 1 END, c.start_date, c.id
  `).all(category ?? null, category ?? null) as unknown as PublicClass[]);
}

export function latestPostPreviews(): PublicPostPreview[] {
  return plainAll(getDb().prepare(`SELECT id, title, slug, excerpt FROM posts WHERE status = 'PUBLISHED'
    ORDER BY published_at DESC, id LIMIT 3`).all() as unknown as PublicPostPreview[]);
}

export type ArticleSummary = Pick<Post, 'id' | 'title' | 'slug' | 'excerpt' | 'cover_image' | 'category' | 'published_at' | 'updated_at'> & {
  text_length: number;
};

const articleSummary = `SELECT id, title, slug, excerpt, cover_image, category, published_at, updated_at,
  LENGTH(content_md) AS text_length FROM posts WHERE status = 'PUBLISHED'`;

export function publishedPosts(): ArticleSummary[] {
  return plainAll(getDb().prepare(`${articleSummary} ORDER BY published_at DESC, id`).all() as unknown as ArticleSummary[]);
}

export function publishedPost(slug: string): Post | undefined {
  return plain(getDb().prepare("SELECT * FROM posts WHERE slug = ? AND status = 'PUBLISHED'").get(slug) as unknown as Post | undefined);
}

export type SampleQuiz = Pick<Quiz, 'id' | 'title' | 'description' | 'subject' | 'category' | 'duration_minutes' | 'skill_type' | 'passage_md' | 'audio_url' | 'writing_prompt' | 'writing_min_words' | 'sections_json' | 'test_code' | 'difficulty_label' | 'note_template_md'> & {
  class_id: string | null;
  is_sample: 1;
  is_published: 1;
  question_count: number;
};

const sampleSelect = `SELECT q.id, q.title, q.description, q.subject, q.category, q.duration_minutes,
  q.skill_type, q.passage_md, q.audio_url, q.writing_prompt, q.writing_min_words, q.sections_json,
  q.test_code, q.difficulty_label, q.note_template_md, q.class_id, q.is_sample, q.is_published,
  (SELECT COUNT(*) FROM quiz_questions x WHERE x.quiz_id = q.id) AS question_count
  FROM quizzes q WHERE q.is_published = 1 AND q.is_sample = 1`;

function safeSampleQuiz(row: SampleQuiz): SampleQuiz {
  return { ...row, sections_json: publicSectionsJson(row.sections_json) };
}

export function sampleQuizzes(): SampleQuiz[] {
  return plainAll(getDb().prepare(`${sampleSelect} ORDER BY q.created_at DESC, q.id`).all() as unknown as SampleQuiz[]).map(safeSampleQuiz);
}

export function publicSampleTests(): PublicSampleTest[] {
  return plainAll(getDb().prepare(`${sampleSelect}
    AND EXISTS (SELECT 1 FROM quiz_questions x WHERE x.quiz_id = q.id)
    ORDER BY q.created_at DESC, q.id LIMIT 3
  `).all() as unknown as SampleQuiz[]).map(({ id, title, duration_minutes, question_count }) => ({
    id, title, duration_minutes, question_count,
  }));
}

export function sampleQuiz(id: string): SampleQuiz | undefined {
  const quiz = plain(getDb().prepare(`${sampleSelect} AND q.id = ?`).get(id) as unknown as SampleQuiz | undefined);
  return quiz ? safeSampleQuiz(quiz) : undefined;
}

export type SampleQuestion = Pick<import('@/lib/types/zlab').QuizQuestion,
  'id' | 'order_index' | 'question_text' | 'points' | 'question_type' | 'section_label'> & {
  options: string[];
  evidence_paragraph?: number | null;
  evidence_quote?: string | null;
  hint_text?: string | null;
};

export function sampleQuestions(id: string): SampleQuestion[] {
  const rows = getDb().prepare(`
    SELECT x.id, x.order_index, x.question_text, x.options_json, x.points, x.question_type, x.section_label,
      x.evidence_paragraph, x.evidence_quote, x.explanation_steps_json
    FROM quiz_questions x JOIN quizzes q ON q.id = x.quiz_id
    WHERE q.id = ? AND q.is_published = 1 AND q.is_sample = 1 ORDER BY x.order_index, x.id
  `).all(id) as unknown as (Omit<SampleQuestion, 'options' | 'hint_text'> & { options_json: string; explanation_steps_json: string | null })[];
  return rows.map(({ options_json, explanation_steps_json, ...question }) => ({
    ...question,
    options: publicOptions(options_json),
    hint_text: extractHintText(explanation_steps_json),
  }));
}

function string(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function webUrl(value: unknown): string | undefined {
  const input = string(value);
  if (!input || /[\u0000-\u0020\\]/.test(input)) return;
  if (input.startsWith('/') && !input.startsWith('//')) return input;
  try {
    const url = new URL(input);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    return;
  }
}

export function landingSettings(): { content: LandingContent; seo: { title: string; description: string; image: string } } {
  const rows = getDb().prepare("SELECT key, value_json FROM site_settings WHERE key LIKE 'landing.%'").all() as unknown as {
    key: string;
    value_json: string;
  }[];
  const values = new Map<string, unknown>();
  for (const row of rows) {
    try { values.set(row.key, JSON.parse(row.value_json) as unknown); } catch { /* Use the default for invalid JSON. */ }
  }
  const hero = record(values.get('landing.hero'));
  const contact = record(values.get('landing.contact'));
  const seo = record(values.get('landing.seo'));
  const announcement = values.get('landing.announcement');
  const configuredPhone = string(contact.phone);
  const digits = configuredPhone?.replace(/\D/g, '') ?? '';
  const phone = digits.length >= 8 && !/^0900(?:0){6}$/.test(digits) ? configuredPhone ?? '0768 939 169' : '0768 939 169';
  const phoneHref = phone.replace(/[^+\d]/g, '');
  const zalo = string(contact.zalo_url ?? contact.zalo ?? contact.zalo_phone);
  const zaloUrl = webUrl(zalo) ?? `https://zalo.me/${(zalo?.replace(/\D/g, '') || phoneHref).replace(/^\+84/, '0').replace(/\D/g, '')}`;
  const facebookUrl = webUrl(contact.facebook_url ?? contact.facebook);
  return {
    content: {
      note: string(hero.note ?? hero.eyebrow) ?? '',
      title: string(hero.title) ?? 'Học hết mình.\nBật chất\nriêng bạn.',
      lead: string(hero.lead ?? hero.subtitle) ?? 'Tiếng Anh, IELTS, Toán và Văn tại Nhà Bè. Bắt đầu cùng ZLAB, từ chính bạn hôm nay.',
      announcement: string(hero.announcement) ?? string(announcement) ?? string(record(announcement).text) ?? 'Little steps. Big moves.',
      phone, phoneHref, zaloUrl,
      facebookUrl: facebookUrl && !facebookUrl.startsWith('/') ? facebookUrl : undefined,
      address: string(contact.address) ?? '1914 Huỳnh Tấn Phát, xã Nhà Bè, Thành phố Hồ Chí Minh',
      hours: string(contact.hours),
      mapUrl: webUrl(contact.map_url),
    },
    seo: {
      title: string(seo.title) ?? 'ZLAB — Học hết mình. Bật chất riêng bạn.',
      description: string(seo.description) ?? 'IELTS, Cambridge KET, tiếng Anh, Toán và Văn tại Nhà Bè. Tìm lớp phù hợp cùng ZLAB.',
      image: webUrl(seo.image ?? seo.cover_image) ?? '/assets/logo.png',
    },
  };
}
