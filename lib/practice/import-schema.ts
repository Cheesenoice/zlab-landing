import type { PracticeSkillType, ZlabPracticeImportV1 } from '@/lib/types/zlab';

export type PracticeImportValidation = { success: true; data: ZlabPracticeImportV1 } | { success: false; errors: string[] };

const skills: PracticeSkillType[] = ['GENERAL', 'READING', 'LISTENING', 'WRITING'];
const types = ['MCQ', 'TFNG', 'FILL_BLANK', 'MATCHING', 'ESSAY'] as const;
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function validatePracticeImportJson(raw: unknown): PracticeImportValidation {
  const errors: string[] = [];
  if (!isRecord(raw)) return { success: false, errors: ['Payload must be an object'] };
  if (raw.schema_version !== 1) errors.push('schema_version must be 1');
  for (const key of ['title', 'subject', 'category'] as const) if (typeof raw[key] !== 'string' || !raw[key].trim()) errors.push(`${key} must be a nonempty string`);
  if (!skills.includes(raw.skill_type as PracticeSkillType)) errors.push('skill_type is invalid');
  if (!Number.isInteger(raw.duration_minutes) || Number(raw.duration_minutes) < 1 || Number(raw.duration_minutes) > 1440) errors.push('duration_minutes must be an integer from 1 to 1440');
  if (!Array.isArray(raw.sections) || raw.sections.length < 1) errors.push('sections must contain at least one section');
  const ids = new Set<string>();
  const sections = Array.isArray(raw.sections) ? raw.sections : [];
  sections.forEach((section, sectionIndex) => {
    if (!isRecord(section)) { errors.push(`sections[${sectionIndex}] must be an object`); return; }
    if (typeof section.id !== 'string' || !section.id.trim() || ids.has(section.id)) errors.push(`sections[${sectionIndex}].id must be unique and nonempty`);
    else ids.add(section.id);
    if (typeof section.label !== 'string' || !section.label.trim()) errors.push(`sections[${sectionIndex}].label is required`);
    if (typeof section.instructions_md !== 'string') errors.push(`sections[${sectionIndex}].instructions_md is required`);
    for (const key of ['passage_md', 'audio_url', 'audio_script', 'writing_prompt'] as const) if (section[key] !== undefined && section[key] !== null && typeof section[key] !== 'string') errors.push(`sections[${sectionIndex}].${key} must be a string or null`);
    if (section.writing_min_words !== undefined && section.writing_min_words !== null && (!Number.isInteger(section.writing_min_words) || Number(section.writing_min_words) < 1)) errors.push(`sections[${sectionIndex}].writing_min_words must be a positive integer`);
    if (!Array.isArray(section.questions) || section.questions.length === 0) { errors.push(`sections[${sectionIndex}].questions must be nonempty`); return; }
    section.questions.forEach((question, questionIndex) => {
      const label = `sections[${sectionIndex}].questions[${questionIndex}]`;
      if (!isRecord(question)) { errors.push(`${label} must be an object`); return; }
      if (typeof question.id !== 'string' || !question.id.trim() || ids.has(question.id)) errors.push(`${label}.id must be unique and nonempty`);
      else ids.add(question.id);
      if (!types.includes(question.question_type as typeof types[number])) errors.push(`${label}.question_type is invalid`);
      if (!Number.isInteger(question.order_index) || Number(question.order_index) < 1) errors.push(`${label}.order_index must be a positive integer`);
      if (typeof question.question_text !== 'string' || !question.question_text.trim()) errors.push(`${label}.question_text is required`);
      if (typeof question.points !== 'number' || !Number.isFinite(question.points) || question.points <= 0) errors.push(`${label}.points must be positive`);
      const kind = question.question_type;
      if (kind === 'MCQ' || kind === 'MATCHING') {
        if (!Array.isArray(question.options) || question.options.length < 2 || question.options.some((option) => typeof option !== 'string')) errors.push(`${label}.options must contain at least two strings`);
        if (typeof question.correct_option !== 'string' || !question.correct_option.trim()) errors.push(`${label}.correct_option is required`);
      } else if (kind === 'TFNG' && !['TRUE', 'FALSE', 'NOT GIVEN'].includes(String(question.correct_option))) errors.push(`${label}.correct_option must be TRUE, FALSE, or NOT GIVEN`);
      else if (kind === 'FILL_BLANK' && (!Array.isArray(question.accepted_answers) || !question.accepted_answers.length || question.accepted_answers.some((answer) => typeof answer !== 'string' || !answer.trim()))) errors.push(`${label}.accepted_answers must contain strings`);
      if (question.explanation !== undefined && question.explanation !== null && typeof question.explanation !== 'string') errors.push(`${label}.explanation must be a string or null`);
    });
  });
  if (errors.length) return { success: false, errors };
  return { success: true, data: raw as unknown as ZlabPracticeImportV1 };
}

export const practiceImportTemplates: Record<'READING' | 'LISTENING' | 'WRITING', ZlabPracticeImportV1> = {
  READING: { schema_version: 1, title: 'Academic Reading Practice', subject: 'English', category: 'IELTS', skill_type: 'READING', duration_minutes: 20, sections: [{ id: 'reading-1', label: 'Reading Passage', instructions_md: 'Read the passage and answer each question.', passage_md: '[A] Add paragraph A.\n\n[B] Add paragraph B.\n\n[C] Add paragraph C.\n\n[D] Add paragraph D.', questions: [{ id: 'reading-q1', order_index: 1, question_type: 'TFNG', question_text: 'The passage states that ...', options: ['TRUE', 'FALSE', 'NOT GIVEN'], correct_option: 'NOT GIVEN', explanation: '', points: 1 }] }] },
  LISTENING: { schema_version: 1, title: 'Listening Section 1 Practice', subject: 'English', category: 'IELTS', skill_type: 'LISTENING', duration_minutes: 12, sections: [{ id: 'listening-1', label: 'Section 1', instructions_md: 'Listen and complete the form.', audio_url: null, audio_script: '[Speaker 1]: Add dialogue here.', questions: [{ id: 'listening-q1', order_index: 1, question_type: 'FILL_BLANK', question_text: 'Registration number: ____', options: [], accepted_answers: ['AB123'], explanation: '', points: 1 }] }] },
  WRITING: { schema_version: 1, title: 'Writing Task 2 Practice', subject: 'English', category: 'IELTS', skill_type: 'WRITING', duration_minutes: 40, sections: [{ id: 'writing-1', label: 'Task 2', instructions_md: 'Write an essay in response to the prompt.', writing_prompt: 'Add the Task 2 prompt here.', writing_min_words: 250, questions: [{ id: 'writing-q1', order_index: 1, question_text: 'Write your response.', question_type: 'ESSAY', options: [], correct_option: null, explanation: '', points: 9 }] }] },
};

export const SAMPLE_PRACTICE_IMPORTS = practiceImportTemplates;
