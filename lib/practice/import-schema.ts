import type { LinearExplanationData, PracticeSkillType, PracticeVocabularyItem, ZlabPracticeImportV1 } from '@/lib/types/zlab';

export type PracticeImportValidation = { success: true; data: ZlabPracticeImportV1 } | { success: false; errors: string[] };

const skills: PracticeSkillType[] = ['GENERAL', 'READING', 'LISTENING', 'WRITING'];
const types = ['MCQ', 'TFNG', 'FILL_BLANK', 'NOTE_COMPLETION', 'MATCHING', 'ESSAY'] as const;
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const nonempty = (value: unknown): value is string => typeof value === 'string' && Boolean(value.trim());
const optionalString = (value: unknown) => value === undefined || typeof value === 'string';

export function isPracticeVocabulary(value: unknown): value is PracticeVocabularyItem[] {
  return Array.isArray(value) && value.every((item) => isRecord(item)
    && nonempty(item.word) && nonempty(item.meaning_vi)
    && optionalString(item.pos) && optionalString(item.ipa) && optionalString(item.example));
}

export function isLinearExplanation(value: unknown): value is LinearExplanationData {
  return isRecord(value) && Array.isArray(value.steps) && value.steps.length > 0
    && value.steps.every((step) => isRecord(step) && nonempty(step.title) && nonempty(step.body)
      && optionalString(step.highlight_quote))
    && (value.paraphrases === undefined || (Array.isArray(value.paraphrases)
      && value.paraphrases.every((pair) => isRecord(pair) && nonempty(pair.question_text) && nonempty(pair.passage_text))))
    && optionalString(value.distractor_note);
}

export function validatePracticeImportJson(raw: unknown): PracticeImportValidation {
  const errors: string[] = [];
  if (!isRecord(raw)) return { success: false, errors: ['Dữ liệu phải là một đối tượng JSON.'] };
  if (raw.schema_version !== undefined && raw.schema_version !== 1 && raw.schema_version !== 2) errors.push('schema_version phải là 1 hoặc 2.');
  for (const key of ['test_code', 'difficulty_label', 'note_template_md'] as const) {
    if (!optionalString(raw[key])) errors.push(`${key} phải là chuỗi.`);
  }
  if (raw.vocabulary !== undefined && !isPracticeVocabulary(raw.vocabulary)) {
    errors.push('vocabulary phải là một danh sách gồm các mục có word và meaning_vi.');
  }
  for (const key of ['title', 'subject', 'category'] as const) if (typeof raw[key] !== 'string' || !raw[key].trim()) errors.push(`${key} phải là chuỗi có nội dung.`);
  if (!skills.includes(raw.skill_type as PracticeSkillType)) errors.push('skill_type không hợp lệ.');
  if (!Number.isInteger(raw.duration_minutes) || Number(raw.duration_minutes) < 1 || Number(raw.duration_minutes) > 1440) errors.push('duration_minutes phải là số nguyên từ 1 đến 1440.');
  if (!Array.isArray(raw.sections) || raw.sections.length < 1) errors.push('sections phải có ít nhất một phần.');
  const ids = new Set<string>();
  const sections = Array.isArray(raw.sections) ? raw.sections : [];
  sections.forEach((section, sectionIndex) => {
    if (!isRecord(section)) { errors.push(`sections[${sectionIndex}] phải là một đối tượng JSON.`); return; }
    if (typeof section.id !== 'string' || !section.id.trim() || ids.has(section.id)) errors.push(`sections[${sectionIndex}].id phải có nội dung và không được trùng.`);
    else ids.add(section.id);
    if (typeof section.label !== 'string' || !section.label.trim()) errors.push(`sections[${sectionIndex}].label là trường bắt buộc.`);
    if (typeof section.instructions_md !== 'string') errors.push(`sections[${sectionIndex}].instructions_md là trường bắt buộc.`);
    for (const key of ['passage_md', 'audio_url', 'audio_script', 'writing_prompt'] as const) if (section[key] !== undefined && section[key] !== null && typeof section[key] !== 'string') errors.push(`sections[${sectionIndex}].${key} phải là chuỗi hoặc null.`);
    if (section.writing_min_words !== undefined && section.writing_min_words !== null && (!Number.isInteger(section.writing_min_words) || Number(section.writing_min_words) < 1)) errors.push(`sections[${sectionIndex}].writing_min_words phải là số nguyên dương.`);
    if (!Array.isArray(section.questions) || section.questions.length === 0) { errors.push(`sections[${sectionIndex}].questions phải có ít nhất một câu hỏi.`); return; }
    const orderIndices = new Set<number>();
    section.questions.forEach((question, questionIndex) => {
      const label = `sections[${sectionIndex}].questions[${questionIndex}]`;
      if (!isRecord(question)) { errors.push(`${label} phải là một đối tượng JSON.`); return; }
      if (typeof question.id !== 'string' || !question.id.trim() || ids.has(question.id)) errors.push(`${label}.id phải có nội dung và không được trùng.`);
      else ids.add(question.id);
      if (!types.includes(question.question_type as typeof types[number])) errors.push(`${label}.question_type không hợp lệ.`);
      if (typeof question.order_index !== 'number' || !Number.isSafeInteger(question.order_index) || question.order_index < 1
        || orderIndices.has(question.order_index)) errors.push(`${label}.order_index phải là số nguyên dương và không được trùng trong cùng phần.`);
      else orderIndices.add(question.order_index);
      if (typeof question.question_text !== 'string' || !question.question_text.trim()) errors.push(`${label}.question_text là trường bắt buộc.`);
      if (typeof question.points !== 'number' || !Number.isFinite(question.points) || question.points <= 0) errors.push(`${label}.points phải là số dương.`);
      if (question.options !== undefined && (!Array.isArray(question.options) || !question.options.every(nonempty))) {
        errors.push(`${label}.options phải là một danh sách các chuỗi có nội dung.`);
      }
      if (question.correct_option != null && typeof question.correct_option !== 'string') {
        errors.push(`${label}.correct_option phải là chuỗi hoặc null.`);
      }
      if (question.accepted_answers !== undefined && (!Array.isArray(question.accepted_answers)
        || !question.accepted_answers.every(nonempty))) errors.push(`${label}.accepted_answers phải là một danh sách các chuỗi có nội dung.`);
      const kind = question.question_type;
      if (kind === 'MCQ' || kind === 'MATCHING') {
        if (!Array.isArray(question.options) || question.options.length < 2 || question.options.some((option) => typeof option !== 'string')) errors.push(`${label}.options phải chứa ít nhất hai lựa chọn.`);
        if (typeof question.correct_option !== 'string' || !question.correct_option.trim()) errors.push(`${label}.correct_option là trường bắt buộc.`);
      } else if (kind === 'TFNG' && !['TRUE', 'FALSE', 'NOT GIVEN'].includes(String(question.correct_option))) errors.push(`${label}.correct_option phải là TRUE, FALSE hoặc NOT GIVEN.`);
      else if ((kind === 'FILL_BLANK' || kind === 'NOTE_COMPLETION')
        && (!Array.isArray(question.accepted_answers) || !question.accepted_answers.length || !question.accepted_answers.every(nonempty))) {
        errors.push(`${label}.accepted_answers phải chứa ít nhất một đáp án có nội dung.`);
      }
      if (question.explanation !== undefined && question.explanation !== null && typeof question.explanation !== 'string') errors.push(`${label}.explanation phải là chuỗi hoặc null.`);
      for (const key of ['evidence_id', 'evidence_quote'] as const) {
        if (!optionalString(question[key])) errors.push(`${label}.${key} phải là chuỗi.`);
      }
      if (question.evidence_paragraph !== undefined && (!Number.isSafeInteger(question.evidence_paragraph)
        || Number(question.evidence_paragraph) < 1)) errors.push(`${label}.evidence_paragraph phải là số nguyên dương.`);
      if (question.explanation_steps !== undefined && !isLinearExplanation(question.explanation_steps)) {
        errors.push(`${label}.explanation_steps phải có các bước hợp lệ. Có thể thêm paraphrases và distractor_note.`);
      }
    });
  });
  if (errors.length) return { success: false, errors };
  return { success: true, data: raw as unknown as ZlabPracticeImportV1 };
}

export const practiceImportTemplates: Record<'READING' | 'LISTENING' | 'WRITING', ZlabPracticeImportV1> = {
  READING: {
    schema_version: 2, test_code: 'Reading Test 1', difficulty_label: 'Band 6.0–7.0',
    title: 'The old library', subject: 'English', category: 'IELTS', skill_type: 'READING', duration_minutes: 20,
    note_template_md: '## The old library\n\n- Source of funding: {{1}}',
    vocabulary: [{ word: 'donation', pos: 'noun', ipa: '/dəʊˈneɪʃən/', meaning_vi: 'khoản quyên góp' }],
    sections: [{
      id: 'reading-1', label: 'Điền vào ghi chú', instructions_md: 'Điền một từ trong bài đọc vào mỗi chỗ trống.',
      passage_md: 'The library was built with donations from local residents.',
      questions: [{
        id: 'reading-q1', order_index: 1, question_type: 'NOTE_COMPLETION', question_text: 'Source of funding: ____',
        accepted_answers: ['donations'], points: 1,
        evidence_id: 'location-1', evidence_paragraph: 1, evidence_quote: 'built with donations from local residents',
        explanation_steps: {
          steps: [
            { title: 'Phân tích câu hỏi và dự đoán', body: 'Cần một danh từ chỉ nguồn tiền xây thư viện.' },
            { title: 'Tìm thông tin liên quan', body: 'Tìm câu nói về việc xây thư viện.', highlight_quote: 'built with donations from local residents' },
            { title: 'Đọc theo mạch ý', body: 'Cụm “built with” dẫn đến nguồn tiền dùng để xây thư viện.' },
            { title: 'Chọn từ điền vào ô trống', body: 'Điền “donations”, từ chỉ các khoản quyên góp.' },
          ],
          paraphrases: [{ question_text: 'source of funding', passage_text: 'built with donations' }],
          distractor_note: '“Local residents” chỉ người đóng góp. Câu hỏi yêu cầu nguồn tiền.',
        },
      }],
    }],
  },
  LISTENING: { schema_version: 1, title: 'Listening Section 1 Practice', subject: 'English', category: 'IELTS', skill_type: 'LISTENING', duration_minutes: 12, sections: [{ id: 'listening-1', label: 'Section 1', instructions_md: 'Listen and complete the form.', audio_url: null, audio_script: '[Speaker 1]: Add dialogue here.', questions: [{ id: 'listening-q1', order_index: 1, question_type: 'FILL_BLANK', question_text: 'Registration number: ____', options: [], accepted_answers: ['AB123'], explanation: '', points: 1 }] }] },
  WRITING: { schema_version: 1, title: 'Writing Task 2 Practice', subject: 'English', category: 'IELTS', skill_type: 'WRITING', duration_minutes: 40, sections: [{ id: 'writing-1', label: 'Task 2', instructions_md: 'Write an essay in response to the prompt.', writing_prompt: 'Add the Task 2 prompt here.', writing_min_words: 250, questions: [{ id: 'writing-q1', order_index: 1, question_text: 'Write your response.', question_type: 'ESSAY', options: [], correct_option: null, explanation: '', points: 9 }] }] },
};

export const SAMPLE_PRACTICE_IMPORTS = practiceImportTemplates;

export const ZLAB_LLM_SYSTEM_PROMPT_V2 = `Extract an IELTS practice test from the supplied images or PDF. Return a single JSON object without Markdown fences or commentary.
Use schema_version: 2, title, subject, category, skill_type (GENERAL, READING, LISTENING, WRITING), duration_minutes (positive integer), and sections (nonempty array). Include test_code and difficulty_label when supplied. Preserve the English test material and paragraph breaks. Write interface instructions, explanations, and vocabulary meanings in natural Vietnamese.
Each section has id, label, instructions_md, and questions. Include passage_md, audio_url, audio_script, writing_prompt, or writing_min_words only when available and relevant. Use unique string IDs across sections and questions and unique positive order_index values within each section.
Each question has id, order_index, question_text, question_type and positive points. MCQ and MATCHING use options and an option letter in correct_option. TFNG uses options ["TRUE","FALSE","NOT GIVEN"] and one of those strings in correct_option. FILL_BLANK and NOTE_COMPLETION use a nonempty string array in accepted_answers. ESSAY has no answer key. Use a supplied answer key when available. Flag uncertain answers in explanation.
For NOTE_COMPLETION include note_template_md at the root, with numbered placeholders such as {{1}} that match question order in the combined test. Keep the answers out of the public question text, instructions, and note template.
Place evidence_id (for example "location-1"), evidence_paragraph (1-based within the combined passage), and evidence_quote (an exact passage substring) on the question where supported by the source. Omit unavailable evidence. For explanation_steps use an object with steps (four items with title, body, and optional highlight_quote), optional paraphrases (pairs with question_text and passage_text), and optional distractor_note. Explain what to predict, where to find the evidence, how the ideas connect, and how to select the answer.
Include vocabulary as an array with word, meaning_vi, and optional pos, ipa, and example. Use these English JSON keys exactly.`;
