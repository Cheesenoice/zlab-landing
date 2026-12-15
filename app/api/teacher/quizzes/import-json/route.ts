import { randomUUID } from 'node:crypto';
import { getDb } from '@/lib/db/client';
import { authorized, body, fail, json, STAFF } from '@/lib/api/http';
import { validatePracticeImportJson } from '@/lib/practice/import-schema';

export async function POST(request: Request) {
  return authorized(STAFF, async (user) => {
    const input = await body(request);
    const validation = validatePracticeImportJson(input);
    if (!validation.success) fail(400, validation.errors.join('; '));
    const payload = validation.data;
    const db = getDb();
    db.exec('BEGIN IMMEDIATE');
    try {
      const id = randomUUID();
      const sections = payload.sections;
      const values = {
        id, class_id: null, title: payload.title, subject: payload.subject, category: payload.category,
        description: null, duration_minutes: payload.duration_minutes, is_sample: 1, is_published: 0,
        created_by: user.id, created_at: new Date().toISOString(), skill_type: payload.skill_type,
        passage_md: sections.map((section) => section.passage_md).filter(Boolean).join('\n\n') || null,
        audio_url: sections.find((section) => section.audio_url)?.audio_url ?? null,
        audio_script: sections.map((section) => section.audio_script).filter(Boolean).join('\n\n') || null,
        writing_prompt: sections.find((section) => section.writing_prompt)?.writing_prompt ?? null,
        writing_min_words: sections.find((section) => section.writing_min_words)?.writing_min_words ?? null,
        sections_json: JSON.stringify(sections.map(({ questions: _questions, ...section }) => section)),
        import_schema_version: '1',
      };
      const names = Object.keys(values);
      db.prepare(`INSERT INTO quizzes (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`).run(...Object.values(values));
      const insertQuestion = db.prepare(`INSERT INTO quiz_questions
        (id, quiz_id, order_index, question_text, options_json, correct_option, explanation, points,
         question_type, section_label, accepted_answers_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      let offset = 0;
      for (const section of sections) {
        for (const question of section.questions) {
          const options = question.options ?? [];
          const correct = question.correct_option ?? (question.accepted_answers?.join('|') ?? '');
          const accepted = question.accepted_answers ? JSON.stringify(question.accepted_answers) : null;
          insertQuestion.run(question.id, id, offset + question.order_index, question.question_text,
            JSON.stringify(options), correct, question.explanation ?? null, question.points,
            question.question_type, section.label, accepted);
        }
        offset += Math.max(...section.questions.map((question) => question.order_index));
      }
      const quiz = db.prepare('SELECT q.*, (SELECT COUNT(*) FROM quiz_questions x WHERE x.quiz_id = q.id) AS question_count FROM quizzes q WHERE q.id = ?').get(id);
      db.exec('COMMIT');
      return json({ quiz }, 201);
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  });
}
