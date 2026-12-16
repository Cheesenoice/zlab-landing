'use client';

import Link from 'next/link';
import { ArrowDown, ArrowUp, Copy, Plus, Search, Sparkles, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Toast } from '@/components/portal/Toast';
import { SkillBadge, skillLabels } from '@/components/practice/SkillFilter';
import { acceptedBlankAnswers, computeWritingBand, isBlankQuestion, readWritingRubric, writingCriteria, type WritingBandCriteria } from '@/lib/practice/grading';
import { SAMPLE_PRACTICE_IMPORTS, validatePracticeImportJson, ZLAB_LLM_SYSTEM_PROMPT_V2 } from '@/lib/practice/import-schema';
import { splitReadingParagraphs } from '@/lib/practice/passage';
import { fold } from '@/lib/public/editorial';
import { localDate } from '@/lib/public/shared';
import type { ClassItem, PracticeQuestionType, PracticeSkillType, Quiz, QuizAttempt, QuizQuestion } from '@/lib/types/zlab';

type QuizRow = Omit<Quiz, 'is_published' | 'is_sample'> & {
  is_published: number | boolean; is_sample: number | boolean; question_count: number;
};
type ClassChoice = Pick<ClassItem, 'id' | 'code' | 'name'>;
type Attempt = Omit<QuizAttempt, 'answers_json'> & { student_name: string };
type Question = {
  key: string; id?: string; question_text: string; options: string[]; correct_option: string; explanation: string; points: number;
  question_type: PracticeQuestionType; section_label: string | null; acceptedAnswers: string;
};
type Editor = {
  id?: string; title: string; subject: string; category: string; description: string; scope: string;
  duration: string; published: boolean; questions: Question[]; questionsChanged: boolean;
  skill_type: PracticeSkillType; passage_md: string; audio_url: string; audio_script: string;
  writing_prompt: string; writing_min_words: string;
};
type FeedbackPanel = { quiz: QuizRow; attempts: Attempt[] };
type RubricDraft = Partial<Record<keyof WritingBandCriteria, string>>;

const endpoint = '/api/teacher/quizzes';
const sampleScope = 'public-sample';
const questionTypes = {
  MCQ: 'Trắc nghiệm', TFNG: 'Đúng / Sai / Không có thông tin', FILL_BLANK: 'Điền vào chỗ trống',
  NOTE_COMPLETION: 'Điền vào ghi chú',
  MATCHING: 'Nối đáp án', ESSAY: 'Tự luận',
} satisfies Record<PracticeQuestionType, string>;
const truthOptions = ['TRUE', 'FALSE', 'NOT GIVEN'];
const importSkills = ['READING', 'LISTENING', 'WRITING'] as const;
const optionKey = (index: number) => String.fromCharCode(65 + index);
const hasChoices = (type: PracticeQuestionType) => type === 'MCQ' || type === 'MATCHING';
const splitAnswers = (value: string) => value.split(/[,|]/).map((answer) => answer.trim()).filter(Boolean);
const isWritingAttempt = (attempt: Attempt) => attempt.writing_text != null || attempt.grading_status === 'PENDING_REVIEW';

function validRubric(draft: RubricDraft | undefined): WritingBandCriteria | null {
  if (!draft) return null;
  const values = writingCriteria.map(([key]) => [key, Number(draft[key] || NaN)] as const);
  if (values.some(([, value]) => !Number.isFinite(value) || value < 0 || value > 9 || !Number.isInteger(value * 2))) return null;
  return Object.fromEntries(values) as WritingBandCriteria;
}

async function read<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', ...init });
  if (!response.ok) {
    const result = await response.json().catch(() => null) as { error?: string } | null;
    const reason = result?.error ?? '';
    if (response.status === 409 && reason.includes('move')) throw new Error('Đề đã có bài nộp nên không thể chuyển sang lớp khác.');
    if (response.status === 409 && reason.includes('referenced')) throw new Error('Đề đã có bài nộp. Bạn có thể chuyển đề về bản nháp để giữ lại lịch sử.');
    if (response.status === 400) throw new Error('Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường đã nhập.');
    if (response.status === 403) throw new Error('Bạn không có quyền quản lý đề này.');
    if (response.status === 404) throw new Error('Không tìm thấy đề hoặc bài nộp.');
    throw new Error('Chưa thể hoàn tất thao tác. Vui lòng thử lại.');
  }
  return response.json() as Promise<T>;
}

const payload = (method: 'POST' | 'PATCH', data: unknown): RequestInit => ({
  method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
});
const quizPath = (id: string) => `${endpoint}/${encodeURIComponent(id)}`;

function optionText(value: string) { return value.replace(/^[A-H][.)]\s+/i, ''); }

function readStringArray(serialized: string | null): string[] {
  if (!serialized) return [];
  try {
    const value: unknown = JSON.parse(serialized);
    return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch { return []; }
}

function fromStored(question: QuizQuestion): Question {
  const type = question.question_type ?? 'MCQ';
  const answers = isBlankQuestion(type) ? acceptedBlankAnswers(question) : [];
  return { key: question.id, id: question.id, question_text: question.question_text,
    options: readStringArray(question.options_json).map(optionText), correct_option: question.correct_option,
    explanation: question.explanation ?? '', points: question.points, question_type: type,
    section_label: question.section_label, acceptedAnswers: answers.join(' | ') };
}

function initialEditor(quiz?: QuizRow, questions: QuizQuestion[] = []): Editor {
  return {
    id: quiz?.id, title: quiz?.title ?? '', subject: quiz?.subject ?? '', category: quiz?.category ?? '', description: quiz?.description ?? '',
    scope: quiz?.class_id ?? sampleScope, duration: String(quiz?.duration_minutes ?? 15), published: Boolean(quiz?.is_published),
    skill_type: quiz?.skill_type ?? 'GENERAL', passage_md: quiz?.passage_md ?? '', audio_url: quiz?.audio_url ?? '',
    audio_script: quiz?.audio_script ?? '', writing_prompt: quiz?.writing_prompt ?? '',
    writing_min_words: quiz?.writing_min_words == null ? '' : String(quiz.writing_min_words),
    questions: questions.map(fromStored), questionsChanged: false,
  };
}

export default function TeacherQuizzes() {
  const [items, setItems] = useState<{ managed: QuizRow[]; publicSamples: QuizRow[]; classes: ClassChoice[] } | null>(null);
  const [scope, setScope] = useState('');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [feedback, setFeedback] = useState<FeedbackPanel | null>(null);
  const [feedbackText, setFeedbackText] = useState<Record<string, string>>({});
  const [rubrics, setRubrics] = useState<Record<string, RubricDraft>>({});
  const [feedbackPending, setFeedbackPending] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<QuizRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [openError, setOpenError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  const [scanOpen, setScanOpen] = useState(false);
  const [raw, setRaw] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [studioTab, setStudioTab] = useState<'import' | 'prompt'>('import');
  const [loadingFile, setLoadingFile] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const validation = useMemo(() => {
    if (!raw.trim()) return null;
    try { return validatePracticeImportJson(JSON.parse(raw)); }
    catch { return { success: false as const, errors: ['JSON chưa đúng cú pháp.'] }; }
  }, [raw]);
  const preview = validation?.success ? validation.data : null;
  const previewQuestions = preview?.sections.flatMap((section) => section.questions) ?? [];
  const keys = useRef(0);
  const dismiss = useCallback(() => setNotice(''), []);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    void Promise.all([
      read<{ quizzes: QuizRow[] }>(endpoint, options),
      read<{ classes: ClassChoice[] }>('/api/teacher/classes', options),
      read<{ quizzes: QuizRow[] }>('/api/public/landing', options).catch(() => ({ quizzes: [] })),
    ]).then(([managed, classes, publicData]) => {
      if (controller.signal.aborted) return;
      setItems({ managed: managed.quizzes, publicSamples: publicData.quizzes, classes: classes.classes });
    }).catch((reason: unknown) => { if (!controller.signal.aborted) setLoadError(reason instanceof Error ? reason.message : 'Chưa tải được kho đề.'); });
    return () => controller.abort();
  }, [retry]);

  const managedIds = new Set(items?.managed.map(({ id }) => id));
  const rows = [...(items?.managed ?? []), ...(items?.publicSamples ?? []).filter(({ id }) => !managedIds.has(id))]
    .filter((item) => (!scope || (scope === sampleScope ? item.is_sample : item.class_id === scope))
      && fold(`${item.title} ${item.subject} ${item.category}`).includes(fold(search.trim())));

  function change<K extends keyof Editor>(key: K, value: Editor[K]) {
    setEditor((previous) => previous ? { ...previous, [key]: value } : previous);
  }

  function changeQuestions(action: (questions: Question[]) => Question[]) {
    setEditor((previous) => previous ? { ...previous, questions: action(previous.questions), questionsChanged: true } : previous);
  }

  function addQuestion() {
    const type = editor?.skill_type === 'WRITING' ? 'ESSAY' : 'MCQ';
    const question: Question = {
      key: `draft-${++keys.current}`, question_text: '', question_type: type, section_label: null, acceptedAnswers: '',
      options: type === 'MCQ' ? ['', '', '', ''] : [], correct_option: type === 'MCQ' ? 'A' : '', explanation: '', points: type === 'ESSAY' ? 9 : 1,
    };
    changeQuestions((list) => list.length < 200 ? [...list, question] : list);
  }

  function move(index: number, direction: -1 | 1) {
    changeQuestions((list) => {
      const copy = [...list];
      const target = index + direction;
      if (target >= 0 && target < copy.length) [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  async function open(quiz: QuizRow, mode: 'editor' | 'feedback') {
    if (reading) return;
    setError(''); setOpenError(''); setReading(quiz.id);
    try {
      const detail = await read<{ quiz: QuizRow; attempts: Attempt[]; questions: QuizQuestion[] }>(quizPath(quiz.id));
      if (mode === 'editor') setEditor(initialEditor(detail.quiz, detail.questions));
      else {
        setFeedback({ quiz: detail.quiz, attempts: detail.attempts });
        setFeedbackText(Object.fromEntries(detail.attempts.map((attempt) => [attempt.id, attempt.teacher_feedback ?? ''] as const)));
        setRubrics(Object.fromEntries(detail.attempts.map((attempt) => {
          const rubric = readWritingRubric(attempt.rubric_json);
          return [attempt.id, rubric ? Object.fromEntries(writingCriteria.map(([key]) => [key, String(rubric[key])])) : {}];
        })));
      }
    } catch (reason) { setOpenError(reason instanceof Error ? reason.message : 'Chưa tải được đề.'); }
    finally { setReading(null); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy) return;
    setError('');
    if (editor.published && !editor.questions.length) { setError('Hãy thêm ít nhất một câu hỏi trước khi đăng đề.'); return; }
    if (!editor.id || editor.questionsChanged) {
      const invalid = editor.questions.findIndex((question) => !question.question_text.trim()
        || !Number.isFinite(question.points) || question.points <= 0 || question.points > 1000
        || (hasChoices(question.question_type) && (question.options.length < 2 || question.options.some((option) => !option.trim())
          || !question.options.some((_, index) => optionKey(index) === question.correct_option)))
        || (question.question_type === 'TFNG' && !truthOptions.includes(question.correct_option))
        || (isBlankQuestion(question.question_type) && !splitAnswers(question.acceptedAnswers).length));
      if (invalid >= 0) { setError(`Kiểm tra nội dung, đáp án và điểm của câu ${invalid + 1}.`); return; }
    }
    const original = items?.managed.find(({ id }) => id === editor.id);
    const changedScope = !original || (original.class_id ?? sampleScope) !== editor.scope;
    const meta = {
      title: editor.title, subject: editor.subject, category: editor.category, description: editor.description,
      ...(changedScope ? { class_id: editor.scope === sampleScope ? null : editor.scope, is_sample: editor.scope === sampleScope } : {}),
      duration_minutes: Number(editor.duration), is_published: editor.published,
      skill_type: editor.skill_type, passage_md: editor.passage_md, audio_url: editor.audio_url,
      audio_script: editor.audio_script, writing_prompt: editor.writing_prompt,
      writing_min_words: editor.writing_min_words ? Number(editor.writing_min_words) : null,
    };
    const outgoing = !editor.id || editor.questionsChanged ? {
      ...meta,
      questions: editor.questions.map(({ key, acceptedAnswers, ...question }, index) => {
        const accepted = isBlankQuestion(question.question_type) ? splitAnswers(acceptedAnswers) : null;
        return {
          ...question, order_index: index + 1,
          options: hasChoices(question.question_type) ? question.options : question.question_type === 'TFNG' ? truthOptions : [],
          correct_option: accepted ? accepted.join('|') : question.question_type === 'ESSAY' ? null : question.correct_option,
          accepted_answers: accepted,
        };
      }),
    } : meta;
    setBusy(true);
    try {
      const result = await read<{ quiz: QuizRow }>(editor.id ? quizPath(editor.id) : endpoint, payload(editor.id ? 'PATCH' : 'POST', outgoing));
      setItems((previous) => previous && {
        ...previous,
        managed: [result.quiz, ...previous.managed.filter(({ id }) => id !== result.quiz.id)],
        publicSamples: result.quiz.is_sample && result.quiz.is_published ? previous.publicSamples : previous.publicSamples.filter(({ id }) => id !== result.quiz.id),
      });
      setEditor(null); setNotice('Đã lưu đề.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa thể lưu đề.'); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!deleting || busy) return;
    setBusy(true); setError('');
    try {
      await read(quizPath(deleting.id), { method: 'DELETE' });
      setItems((previous) => previous && {
        ...previous, managed: previous.managed.filter(({ id }) => id !== deleting.id),
        publicSamples: previous.publicSamples.filter(({ id }) => id !== deleting.id),
      });
      setDeleting(null); setNotice('Đã xóa đề.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa thể xóa đề.'); }
    finally { setBusy(false); }
  }

  async function saveFeedback(event: FormEvent<HTMLFormElement>, row: Attempt) {
    event.preventDefault();
    if (!feedback || feedbackPending) return;
    const { id } = row;
    const writing = isWritingAttempt(row);
    const rubric = writing ? validRubric(rubrics[id]) : null;
    if (writing && !rubric) { setError('Hãy nhập đủ bốn mức điểm từ 0 đến 9, theo bước 0,5.'); return; }
    setFeedbackPending(id); setError('');
    try {
      const { attempt } = await read<{ attempt: Omit<Attempt, 'student_name'> }>(
        `${quizPath(feedback.quiz.id)}/attempts/${encodeURIComponent(id)}`,
        payload('PATCH', { teacher_feedback: feedbackText[id] ?? '', ...(rubric ? { rubric } : {}) }),
      );
      setFeedback((previous) => previous && { ...previous, attempts: previous.attempts.map((item) => item.id === id ? { ...item, ...attempt } : item) });
      setFeedbackText((previous) => ({ ...previous, [id]: attempt.teacher_feedback ?? '' }));
      setNotice(writing ? 'Đã lưu điểm và nhận xét.' : 'Đã lưu nhận xét.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa thể lưu nhận xét.'); }
    finally { setFeedbackPending(null); }
  }

  function openScanner() {
    setRaw('');
    setScanError('');
    setCopyStatus('');
    setStudioTab('import');
    setScanOpen(true);
  }

  async function loadJsonFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.json')) {
      setScanError('Hãy chọn tệp có đuôi .json.');
      return;
    }
    setLoadingFile(true);
    setScanError('');
    try { setRaw((await file.text()).replace(/^\uFEFF/, '')); }
    catch { setScanError('Chưa thể đọc tệp JSON.'); }
    finally { setLoadingFile(false); }
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(ZLAB_LLM_SYSTEM_PROMPT_V2);
      setCopyStatus('Đã sao chép System Prompt.');
    } catch {
      const prompt = document.getElementById('studio-prompt');
      if (prompt instanceof HTMLTextAreaElement) { prompt.focus(); prompt.select(); }
      setCopyStatus('Hãy sao chép phần prompt đã chọn.');
    }
  }

  async function scan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview || scanning || loadingFile) return;
    setScanError('');
    setScanning(true);
    try {
      const { quiz } = await read<{ quiz: QuizRow }>(`${endpoint}/import-json`, payload('POST', preview));
      setItems((previous) => previous && { ...previous, managed: [quiz, ...previous.managed] });
      setScope(''); setSearch('');
      setScanOpen(false); setNotice('Đã nhập đề dưới dạng bản nháp.');
    } catch (reason) { setScanError(reason instanceof Error ? reason.message : 'Chưa thể nhập đề.'); }
    finally { setScanning(false); }
  }

  const content = <>
    <PageHeader title="Kho đề & bài tập" description="Soạn đề, giao bài cho lớp và chấm bài nộp."
      action={<div className="portal-actions practice-teacher">
        <button className="portal-btn portal-btn-secondary" type="button" disabled={!items || Boolean(reading)} onClick={openScanner}>
          <Sparkles size={17} aria-hidden="true" /> Nhập đề từ JSON</button>
        <button className="portal-btn portal-btn-primary" type="button" disabled={!items || Boolean(reading)}
          onClick={() => { setError(''); setEditor(initialEditor()); }}><Plus size={17} aria-hidden="true" /> Tạo đề</button>
      </div>} />
    <div className="portal-filter-row">
      <div className="portal-form portal-field"><label htmlFor="quiz-filter">Lọc theo lớp</label><select id="quiz-filter" value={scope} onChange={(event) => setScope(event.target.value)}>
        <option value="">Tất cả đề</option><option value={sampleScope}>Đề mẫu công khai</option>
        {items?.classes.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.code}</option>)}
      </select></div>
      <div className="portal-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Tìm đề" placeholder="Tìm tiêu đề, môn hoặc chủ đề…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
    </div>
    {openError && <p className="portal-form-error" role="alert">{openError}</p>}
    {loadError ? <EmptyState title="Chưa tải được kho đề" description={loadError}
      action={<button className="portal-btn portal-btn-secondary" type="button" onClick={() => { setLoadError(''); setRetry((n) => n + 1); }}>Tải lại</button>} />
      : !items ? <p className="portal-muted" role="status">Đang tải kho đề…</p> : !rows.length ? <EmptyState title="Không có đề phù hợp" />
      : <div className="portal-table-wrap" role="region" tabIndex={0} aria-label="Danh sách đề thi"><table className="portal-table">
        <thead><tr><th scope="col">Đề</th><th scope="col">Phạm vi</th><th scope="col">Thời lượng</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.id}>
          <td><strong>{item.title}</strong><small>{item.subject} · {item.category}</small><SkillBadge skill={item.skill_type} /></td>
          <td>{item.is_sample ? 'Đề mẫu công khai' : items.classes.find(({ id }) => id === item.class_id)?.name ?? 'Lớp học'}</td>
          <td className="portal-mark">{item.duration_minutes} phút<small>{item.question_count} câu</small></td>
          <td><StatusBadge status={item.is_published ? 'PUBLISHED' : 'DRAFT'} /></td>
          <td>{managedIds.has(item.id) ? <div className="portal-actions">
            <button className="portal-btn portal-btn-ghost" type="button" disabled={Boolean(reading)} onClick={() => void open(item, 'editor')}>{reading === item.id ? 'Đang tải…' : 'Sửa đề'}</button>
            <button className="portal-btn portal-btn-ghost" type="button" disabled={Boolean(reading)} onClick={() => void open(item, 'feedback')}>Bài nộp</button>
            <button className="portal-btn portal-btn-danger" type="button" disabled={Boolean(reading)} onClick={() => { setError(''); setDeleting(item); }}>Xóa</button>
          </div> : <Link href={`/tests/${encodeURIComponent(item.id)}`} className="portal-text-link">Xem đề mẫu</Link>}</td>
        </tr>)}</tbody>
      </table></div>}
    {editor && <Modal open onOpenChange={(open) => { if (!open && !busy && !scanOpen) setEditor(null); }}
      title={editor.id ? 'Sửa đề thi' : 'Tạo đề thi'} description="Cấu hình đề, sau đó thêm câu hỏi và kiểm tra đáp án trước khi đăng.">
      <form className="portal-form practice-teacher" onSubmit={save}>
        <div className="portal-form-grid">
          <div className="portal-field portal-field-wide"><label htmlFor="quiz-title">Tiêu đề</label><input id="quiz-title" required maxLength={500} value={editor.title} onChange={(event) => change('title', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="quiz-subject">Môn học</label><input id="quiz-subject" required maxLength={500} value={editor.subject} onChange={(event) => change('subject', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="quiz-category">Chủ đề</label><input id="quiz-category" required maxLength={500} value={editor.category} onChange={(event) => change('category', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="quiz-scope">Phạm vi</label><select id="quiz-scope" value={editor.scope} onChange={(event) => change('scope', event.target.value)}>
            <option value={sampleScope}>Đề mẫu công khai</option>{items?.classes.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.code}</option>)}
          </select></div>
          <div className="portal-field"><label htmlFor="quiz-duration">Thời lượng (phút)</label><input id="quiz-duration" type="number" step={1} min={1} max={1440} required value={editor.duration} onChange={(event) => change('duration', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="quiz-skill">Kỹ năng</label><select id="quiz-skill" value={editor.skill_type}
            onChange={(event) => change('skill_type', event.target.value as PracticeSkillType)}>
            {Object.entries(skillLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></div>
          <div className="portal-field portal-field-wide"><label htmlFor="quiz-description">Mô tả</label><textarea id="quiz-description" rows={2} maxLength={10000} value={editor.description} onChange={(event) => change('description', event.target.value)} /></div>
          {editor.skill_type === 'READING' && <div className="portal-field portal-field-wide">
            <label htmlFor="quiz-passage">Bài đọc</label>
            <textarea id="quiz-passage" rows={7} maxLength={100000} value={editor.passage_md} onChange={(event) => change('passage_md', event.target.value)}
              placeholder="Dùng [A], [B]… để đánh dấu các đoạn." />
          </div>}
          {editor.skill_type === 'LISTENING' && <>
            <div className="portal-field portal-field-wide"><label htmlFor="quiz-audio">Đường dẫn bản ghi âm</label>
              <input id="quiz-audio" maxLength={2000} value={editor.audio_url} onChange={(event) => change('audio_url', event.target.value)} placeholder="https://…" /></div>
            <div className="portal-field portal-field-wide"><label htmlFor="quiz-transcript">Nội dung bài nghe sau khi nộp</label>
              <textarea id="quiz-transcript" rows={6} maxLength={100000} value={editor.audio_script} onChange={(event) => change('audio_script', event.target.value)} /></div>
          </>}
          {editor.skill_type === 'WRITING' && <>
            <div className="portal-field portal-field-wide"><label htmlFor="quiz-writing-prompt">Đề bài viết</label>
              <textarea id="quiz-writing-prompt" rows={5} maxLength={20000} value={editor.writing_prompt} onChange={(event) => change('writing_prompt', event.target.value)} /></div>
            <div className="portal-field"><label htmlFor="quiz-word-target">Số từ tối thiểu</label>
              <input id="quiz-word-target" type="number" min={1} max={100000} step={1} placeholder="250"
                value={editor.writing_min_words} onChange={(event) => change('writing_min_words', event.target.value)} /></div>
          </>}
          <label className="portal-check"><input type="checkbox" checked={editor.published} onChange={(event) => change('published', event.target.checked)} /> Đăng đề</label>
        </div>
        <div className="portal-section-header"><h2>Câu hỏi ({editor.questions.length})</h2><div className="portal-actions">
          <button type="button" className="portal-btn portal-btn-secondary" disabled={busy || editor.questions.length >= 200} onClick={addQuestion}><Plus size={17} /> Thêm câu</button>
        </div></div>
        {editor.questions.map((question, index) => {
          const update = (fields: Partial<Question>) => changeQuestions((list) => list.map((item) => item.key === question.key ? { ...item, ...fields } : item));
          const prefix = `quiz-question-${question.key}`;
          const choiceQuestion = hasChoices(question.question_type);
          const correctOptions = choiceQuestion ? question.options.map((_, optionIndex) => optionKey(optionIndex)) : truthOptions;
          return <fieldset className="portal-card portal-form" key={question.key}>
            <legend><strong>Câu {index + 1}</strong></legend>
            <div className="portal-actions">
              <button className="portal-icon-button" type="button" disabled={busy || index === 0} aria-label={`Đưa câu ${index + 1} lên`} onClick={() => move(index, -1)}><ArrowUp size={17} /></button>
              <button className="portal-icon-button" type="button" disabled={busy || index === editor.questions.length - 1} aria-label={`Đưa câu ${index + 1} xuống`} onClick={() => move(index, 1)}><ArrowDown size={17} /></button>
              <button className="portal-btn portal-btn-danger" type="button" disabled={busy} onClick={() => changeQuestions((list) => list.filter(({ key }) => key !== question.key))}>Xóa câu</button>
            </div>
            <div className="portal-field"><label htmlFor={`${prefix}-text`}>Nội dung câu hỏi</label><textarea id={`${prefix}-text`} rows={2} required maxLength={10000} value={question.question_text} onChange={(event) => update({ question_text: event.target.value })} /></div>
            <div className="portal-form-grid">
              <div className="portal-field"><label htmlFor={`${prefix}-type`}>Dạng câu hỏi</label>
                <select id={`${prefix}-type`} value={question.question_type} onChange={(event) => {
                  const type = event.target.value as PracticeQuestionType;
                  const reuseOptions = hasChoices(type) && choiceQuestion;
                  update({
                    question_type: type,
                    options: hasChoices(type) ? (reuseOptions ? question.options : ['', '', '', '']) : [],
                    correct_option: reuseOptions ? question.correct_option : hasChoices(type) ? 'A' : type === 'TFNG' ? 'TRUE' : '',
                  });
                }}>
                  {Object.entries(questionTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </div>
              <div className="portal-field"><label htmlFor={`${prefix}-section`}>Tên phần (không bắt buộc)</label>
                <input id={`${prefix}-section`} maxLength={500} value={question.section_label ?? ''} onChange={(event) => update({ section_label: event.target.value })} /></div>
              {choiceQuestion && question.options.map((option, choiceIndex) => <div className="portal-field" key={choiceIndex}>
                <label htmlFor={`${prefix}-${choiceIndex}`}>Lựa chọn {optionKey(choiceIndex)}</label>
                <input id={`${prefix}-${choiceIndex}`} required maxLength={2990} value={option} onChange={(event) => update({
                  options: question.options.map((value, indexOption) => indexOption === choiceIndex ? event.target.value : value),
                })} /></div>)}
              {choiceQuestion && <div className="portal-actions portal-field-wide">
                <button type="button" className="portal-btn portal-btn-secondary" disabled={question.options.length >= 8}
                  onClick={() => update({ options: [...question.options, ''] })}>Thêm lựa chọn</button>
                <button type="button" className="portal-btn portal-btn-ghost" disabled={question.options.length <= 2}
                  onClick={() => {
                    const options = question.options.slice(0, -1);
                    update({ options, correct_option: options.some((_, i) => optionKey(i) === question.correct_option) ? question.correct_option : 'A' });
                  }}>Bỏ lựa chọn cuối</button>
              </div>}
              {(choiceQuestion || question.question_type === 'TFNG') && <div className="portal-field">
                <label htmlFor={`${prefix}-answer`}>Đáp án đúng</label><select id={`${prefix}-answer`} value={question.correct_option} onChange={(event) => update({ correct_option: event.target.value })}>
                  {correctOptions.map((label) => <option key={label}>{label}</option>)}
                </select></div>}
              {isBlankQuestion(question.question_type) && <div className="portal-field portal-field-wide">
                <label htmlFor={`${prefix}-accepted`}>Các đáp án được chấp nhận</label>
                <input id={`${prefix}-accepted`} required maxLength={10000} value={question.acceptedAnswers}
                  onChange={(event) => update({ acceptedAnswers: event.target.value })} placeholder="Tách các đáp án bằng dấu phẩy hoặc dấu |" />
              </div>}
              <div className="portal-field"><label htmlFor={`${prefix}-points`}>Điểm</label><input id={`${prefix}-points`} type="number" min={0} max={1000} step="any" required value={question.points || ''} onChange={(event) => update({ points: Number(event.target.value) })} /></div>
              <div className="portal-field portal-field-wide"><label htmlFor={`${prefix}-explanation`}>Giải thích</label><textarea id={`${prefix}-explanation`} rows={2} maxLength={10000} value={question.explanation} onChange={(event) => update({ explanation: event.target.value })} /></div>
            </div>
          </fieldset>;
        })}
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        <div className="portal-form-actions"><button type="button" className="portal-btn portal-btn-ghost" disabled={busy} onClick={() => setEditor(null)}>Hủy</button>
          <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu đề'}</button></div>
      </form>
    </Modal>}
    {scanOpen && <Modal open onOpenChange={(open) => { if (!open && !scanning && !loadingFile) setScanOpen(false); }}
      title="Pro Upload Studio" description="Nhập đề từ JSON theo mẫu V1 hoặc V2 để tạo đề nháp.">
      <div className="practice-studio-tabs" role="group" aria-label="Công cụ nhập đề">
        <button className="practice-button" type="button" aria-pressed={studioTab === 'import'} disabled={scanning || loadingFile}
          onClick={() => setStudioTab('import')}>Nhập đề từ JSON</button>
        <button className="practice-button" type="button" aria-pressed={studioTab === 'prompt'} disabled={scanning || loadingFile}
          onClick={() => setStudioTab('prompt')}>Prompt &amp; API LLM (Tích hợp sau)</button>
      </div>
      {studioTab === 'import' ? <form className="portal-form practice-teacher" onSubmit={scan}>
        <div className="practice-controls">
          <input type="file" ref={fileInput} hidden accept=".json,application/json" onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void loadJsonFile(file);
          }} />
          <button className="practice-button" type="button" disabled={scanning || loadingFile} onClick={() => fileInput.current?.click()}>
            <Upload size={17} aria-hidden="true" /> {loadingFile ? 'Đang đọc tệp…' : 'Tải file JSON'}</button>
          {importSkills.map((skill) => <button key={skill} className="practice-button" type="button" disabled={scanning || loadingFile}
            onClick={() => { setRaw(JSON.stringify(SAMPLE_PRACTICE_IMPORTS[skill], null, 2)); setScanError(''); }}>
            Mẫu {skillLabels[skill].replace('IELTS ', '')}{skill === 'READING' ? ' V2' : ''}</button>)}
        </div>
        <div className="portal-field"><label htmlFor="scan-text">JSON của đề thi</label>
          <textarea id="scan-text" className="practice-input practice-json-input" rows={9} spellCheck={false} value={raw}
            onChange={(event) => { setRaw(event.target.value); setScanError(''); }} disabled={scanning || loadingFile} />
        </div>
        <section className="practice-import-preview" aria-label="Xem trước đề">
          <h3>Xem trước đề</h3>
          {preview ? <>
            <p><strong>{preview.title}</strong> <SkillBadge skill={preview.skill_type} /></p>
            <dl>
              <div><dt>Đoạn văn</dt><dd>{splitReadingParagraphs(preview.sections.map((section) => section.passage_md).filter(Boolean).join('\n\n')).length}</dd></div>
              <div><dt>Câu hỏi</dt><dd>{previewQuestions.length}</dd></div>
              <div><dt>Dẫn chứng</dt><dd>{previewQuestions.filter((question) => question.evidence_quote || question.evidence_paragraph ||
                question.explanation_steps?.steps.some((step) => step.highlight_quote)).length}</dd></div>
              <div><dt>Từ vựng</dt><dd>{preview.vocabulary?.length ?? 0}</dd></div>
            </dl>
          </> : <p>{validation ? 'Sửa lỗi JSON để xem trước đề.' : 'Tải lên hoặc dán JSON để xem trước đề.'}</p>}
        </section>
        {validation && !validation.success && <p className="practice-import-errors" role="status">{validation.errors.join('\n')}</p>}
        {scanError && <p role="alert" className="portal-form-error practice-import-errors">{scanError}</p>}
        <div className="portal-form-actions">
          <button className="practice-button" type="button" disabled={scanning || loadingFile} onClick={() => setScanOpen(false)}>Hủy</button>
          <button className="practice-button practice-primary" type="submit" disabled={scanning || loadingFile || !preview}>
            {scanning ? 'Đang lưu…' : 'Lưu vào kho đề'}</button>
        </div>
      </form> : <div className="portal-form practice-teacher">
        <div className="portal-field"><label htmlFor="studio-prompt">System Prompt V2</label>
          <textarea id="studio-prompt" className="practice-input practice-json-input" rows={10} readOnly value={ZLAB_LLM_SYSTEM_PROMPT_V2} />
        </div>
        <div className="practice-controls">
          <button className="practice-button practice-primary" type="button" onClick={() => void copyPrompt()}>
            <Copy size={16} aria-hidden="true" /> Sao chép System Prompt</button>
          <span role="status">{copyStatus}</span>
        </div>
        <fieldset className="practice-studio-config" disabled>
          <legend>Cấu hình API LLM</legend>
          <label>API endpoint<input type="url" className="practice-input" placeholder="https://…" /></label>
          <label>Model<input className="practice-input" placeholder="Tên model" /></label>
          <label>API key<input type="password" className="practice-input" placeholder="Khóa API" /></label>
        </fieldset>
      </div>}
    </Modal>}
    {feedback && <Modal open onOpenChange={(open) => { if (!open && !feedbackPending) setFeedback(null); }} title="Bài nộp" description={feedback.quiz.title}>
      {!feedback.attempts.length ? <EmptyState title="Chưa có bài nộp" /> : feedback.attempts.map((attempt) => {
        const writing = isWritingAttempt(attempt);
        const rubric = validRubric(rubrics[attempt.id]);
        return <form className="portal-form portal-section practice-teacher" key={attempt.id} onSubmit={(event) => void saveFeedback(event, attempt)}>
        <div><strong>{attempt.student_name}</strong><p className="portal-muted">
          <span className="portal-mark">{attempt.score === null || attempt.max_score === null ? 'Chưa có điểm' : `${attempt.score} / ${attempt.max_score}`}</span>
          {attempt.submitted_at ? ` · Nộp ngày ${localDate(attempt.submitted_at)}` : ' · Chưa nộp'}
        </p></div>
        {writing && <>
          <div><StatusBadge label={attempt.grading_status === 'GRADED' ? 'Đã chấm' : 'Chờ chấm'} tone={attempt.grading_status === 'GRADED' ? 'positive' : 'attention'} />
            <span className="practice-word-count"> {attempt.word_count ?? 0} từ</span></div>
          <div className="practice-essay-preview" role="region" aria-label="Bài viết của học viên" tabIndex={0}>{attempt.writing_text || 'Chưa có nội dung bài viết.'}</div>
          <fieldset className="portal-form-grid practice-grading-fields">
            <legend>Điểm IELTS Writing</legend>
            {writingCriteria.map(([key, label]) => {
              const inputId = `rubric-${attempt.id}-${key}`;
              return <div className="portal-field" key={key}>
                <label htmlFor={inputId} lang="en">{label}</label>
                <input id={inputId} type="number" min={0} max={9} step={0.5} required disabled={Boolean(feedbackPending)}
                  value={rubrics[attempt.id]?.[key] ?? ''} onChange={(event) => {
                    const value = event.target.value;
                    setRubrics((previous) => ({ ...previous, [attempt.id]: { ...previous[attempt.id], [key]: value } }));
                  }} />
              </div>;
            })}
            <output className="practice-word-count portal-field-wide" aria-live="polite">Band tổng {rubric ? computeWritingBand(rubric).toFixed(1) : '—'}</output>
          </fieldset>
        </>}
        <div className="portal-field"><label htmlFor={`feedback-${attempt.id}`}>Nhận xét cho bài làm</label><textarea id={`feedback-${attempt.id}`} rows={2} maxLength={10000}
          disabled={Boolean(feedbackPending)} value={feedbackText[attempt.id] ?? ''} onChange={(event) => setFeedbackText((previous) => ({ ...previous, [attempt.id]: event.target.value }))} /></div>
        <div className="portal-actions"><button type="submit" className="portal-btn portal-btn-primary" disabled={Boolean(feedbackPending)}>{feedbackPending === attempt.id ? 'Đang lưu…' : writing ? 'Lưu điểm và nhận xét' : 'Lưu nhận xét'}</button></div>
      </form>;
      })}
      {error && <p role="alert" className="portal-form-error">{error}</p>}
    </Modal>}
    {deleting && <Modal open onOpenChange={(open) => { if (!open && !busy) setDeleting(null); }} title="Xóa đề" description={deleting.title}>
      <p>Bạn có muốn xóa đề cùng toàn bộ câu hỏi trong đề?</p>
      {error && <p role="alert" className="portal-form-error">{error}</p>}
      <div className="portal-form-actions"><button className="portal-btn portal-btn-ghost" type="button" disabled={busy} onClick={() => setDeleting(null)}>Hủy</button>
        <button className="portal-btn portal-btn-danger" type="button" disabled={busy} onClick={() => void remove()}>{busy ? 'Đang xóa…' : 'Xóa đề'}</button></div>
    </Modal>}
    <Toast message={notice} onDismiss={dismiss} />
  </>;
  return content;
}
