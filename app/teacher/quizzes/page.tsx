'use client';

import Link from 'next/link';
import { ArrowDown, ArrowUp, Plus, Search, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Toast } from '@/components/portal/Toast';
import { fold } from '@/lib/public/editorial';
import { localDate } from '@/lib/public/shared';
import type { ClassItem, Quiz, QuizAttempt, QuizQuestion, SessionUser } from '@/lib/types/zlab';

type QuizRow = Omit<Quiz, 'is_published' | 'is_sample'> & {
  is_published: number | boolean; is_sample: number | boolean; question_count: number;
};
type ClassChoice = Pick<ClassItem, 'id' | 'code' | 'name'>;
type Attempt = Omit<QuizAttempt, 'answers_json'> & { student_name: string };
type Question = {
  key: string; id?: string; question_text: string; options: string[]; correct_option: string; explanation: string; points: number;
};
type ScanQuestion = Omit<Question, 'id' | 'key'> & { answer_source: 'marked' | 'guessed' | 'passage' };
type ScanResult = { questions: ScanQuestion[]; warnings: string[] };
type Editor = {
  id?: string; title: string; subject: string; category: string; description: string; scope: string;
  duration: string; published: boolean; questions: Question[]; questionsChanged: boolean;
};
type FeedbackPanel = { quiz: QuizRow; attempts: Attempt[] };

const endpoint = '/api/teacher/quizzes';
const choices = ['A', 'B', 'C', 'D'] as const;
const sampleScope = 'public-sample';
const example = `1. Choose the correct sentence.
A. She go to school every day.
B. She goes to school every day.
C. She going to school every day.
D. She gone to school every day.
Đáp án: B
Giải thích: Hiện tại đơn với chủ ngữ she dùng động từ thêm -s.

2. Complete the sentence: I have lived here ___ 2022.
A. since
B. for
C. from
D. in
Đáp án: A`;

async function read<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', ...init });
  if (!response.ok) {
    const result = await response.json().catch(() => null) as { error?: string } | null;
    const reason = result?.error ?? '';
    if (response.status === 409 && reason.includes('move')) throw new Error('Đề đã có bài nộp nên không thể chuyển sang lớp khác.');
    if (response.status === 409 && reason.includes('referenced')) throw new Error('Đề đã có bài nộp. Bạn có thể chuyển đề về bản nháp để giữ lại lịch sử.');
    if (response.status === 400 && reason.includes('drafted')) throw new Error('Chưa tạo được câu hỏi. Hãy thử văn bản mẫu hoặc kiểm tra định dạng.');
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

function toFour(options: string[], correct: string) {
  const answerIndex = correct.toUpperCase().charCodeAt(0) - 65;
  const first = options.slice(0, 4).map(optionText);
  while (first.length < 4) first.push('');
  if (answerIndex >= 4 && answerIndex < options.length) first[3] = optionText(options[answerIndex]);
  return { options: first, correct_option: answerIndex >= 4 && answerIndex < options.length ? 'D' : choices[answerIndex] ?? 'A' };
}

function fromStored(question: QuizQuestion): Question {
  let options: string[] = [];
  try {
    const value: unknown = JSON.parse(question.options_json);
    if (Array.isArray(value)) options = value.map((entry) => typeof entry === 'string' ? entry : '');
  } catch { /* Keep the question editable if its old choices cannot be read. */ }
  return { key: question.id, id: question.id, question_text: question.question_text,
    ...toFour(options, question.correct_option), explanation: question.explanation ?? '', points: question.points };
}

function initialEditor(quiz?: QuizRow, questions: QuizQuestion[] = []): Editor {
  return {
    id: quiz?.id, title: quiz?.title ?? '', subject: quiz?.subject ?? '', category: quiz?.category ?? '', description: quiz?.description ?? '',
    scope: quiz?.class_id ?? sampleScope, duration: String(quiz?.duration_minutes ?? 15), published: Boolean(quiz?.is_published),
    questions: questions.map(fromStored), questionsChanged: false,
  };
}

export default function TeacherQuizzes() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [items, setItems] = useState<{ managed: QuizRow[]; publicSamples: QuizRow[]; classes: ClassChoice[] } | null>(null);
  const [scope, setScope] = useState('');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [feedback, setFeedback] = useState<FeedbackPanel | null>(null);
  const [feedbackText, setFeedbackText] = useState<Record<string, string>>({});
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
  const [scanned, setScanned] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const keys = useRef(0);
  const dismiss = useCallback(() => setNotice(''), []);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    void Promise.all([
      read<{ user: SessionUser }>('/api/auth/me', options),
      read<{ quizzes: QuizRow[] }>(endpoint, options),
      read<{ classes: ClassChoice[] }>('/api/teacher/classes', options),
      read<{ quizzes: QuizRow[] }>('/api/public/landing', options).catch(() => ({ quizzes: [] })),
    ]).then(([identity, managed, classes, publicData]) => {
      if (controller.signal.aborted) return;
      setUser(identity.user);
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
    const question: Question = { key: `draft-${++keys.current}`, question_text: '', options: ['', '', '', ''], correct_option: 'A', explanation: '', points: 1 };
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
      const invalid = editor.questions.findIndex((q) => !q.question_text.trim() || q.options.some((option) => !option.trim())
        || !Number.isInteger(q.points) || q.points < 1 || q.points > 1000);
      if (invalid >= 0) { setError(`Câu ${invalid + 1} cần có nội dung, bốn lựa chọn và số điểm hợp lệ.`); return; }
    }
    const original = items?.managed.find(({ id }) => id === editor.id);
    const changedScope = !original || (original.class_id ?? sampleScope) !== editor.scope;
    const meta = {
      title: editor.title, subject: editor.subject, category: editor.category, description: editor.description,
      ...(changedScope ? { class_id: editor.scope === sampleScope ? null : editor.scope, is_sample: editor.scope === sampleScope } : {}),
      duration_minutes: Number(editor.duration), is_published: editor.published,
    };
    const outgoing = !editor.id || editor.questionsChanged ? {
      ...meta,
      questions: editor.questions.map(({ key, ...question }, index) => ({ ...question, order_index: index + 1 })),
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

  async function saveFeedback(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (!feedback || feedbackPending) return;
    setFeedbackPending(id); setError('');
    try {
      const { attempt } = await read<{ attempt: Pick<Attempt, 'id' | 'teacher_feedback'> }>(
        `${quizPath(feedback.quiz.id)}/attempts/${encodeURIComponent(id)}`, payload('PATCH', { teacher_feedback: feedbackText[id] ?? '' }),
      );
      setFeedback((previous) => previous && { ...previous, attempts: previous.attempts.map((row) => row.id === id ? { ...row, teacher_feedback: attempt.teacher_feedback } : row) });
      setFeedbackText((previous) => ({ ...previous, [id]: attempt.teacher_feedback ?? '' }));
      setNotice('Đã lưu nhận xét.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa thể lưu nhận xét.'); }
    finally { setFeedbackPending(null); }
  }

  function openScanner() {
    setRaw(''); setScanned(null); setScanError(''); setScanOpen(true);
  }

  async function scan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!raw.trim() || scanning) return;
    setScanError(''); setScanned(null); setScanning(true);
    try { setScanned(await read<ScanResult>(`${endpoint}/ai-parse`, payload('POST', { rawText: raw }))); }
    catch (reason) { setScanError(reason instanceof Error ? reason.message : 'Chưa thể quét đề.'); }
    finally { setScanning(false); }
  }

  function importQuestions() {
    if (!editor || !scanned || !scanned.questions.length) return;
    if (editor.questions.length + scanned.questions.length > 200) { setScanError('Mỗi đề chỉ có thể có tối đa 200 câu.'); return; }
    const incoming = scanned.questions.map(({ answer_source, options, correct_option, ...question }) => ({
      ...question, ...toFour(options, correct_option), key: `draft-${++keys.current}`,
    }));
    changeQuestions((list) => [...list, ...incoming]);
    setScanOpen(false); setNotice(`Đã thêm ${incoming.length} câu nháp. Hãy kiểm tra đáp án và bổ sung lựa chọn còn thiếu.`);
  }

  const content = <>
    <PageHeader title="Kho đề & bài tập" description="Soạn câu hỏi trắc nghiệm, đăng đề cho lớp và phản hồi bài nộp."
      action={<button className="portal-btn portal-btn-primary" type="button" disabled={!items || Boolean(reading)}
        onClick={() => { setError(''); setEditor(initialEditor()); }}><Plus size={17} /> Tạo đề</button>} />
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
          <td><strong>{item.title}</strong><small>{item.subject} · {item.category}</small></td>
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
      <form className="portal-form" onSubmit={save}>
        <div className="portal-form-grid">
          <div className="portal-field portal-field-wide"><label htmlFor="quiz-title">Tiêu đề</label><input id="quiz-title" required maxLength={500} value={editor.title} onChange={(event) => change('title', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="quiz-subject">Môn học</label><input id="quiz-subject" required maxLength={500} value={editor.subject} onChange={(event) => change('subject', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="quiz-category">Chủ đề</label><input id="quiz-category" required maxLength={500} value={editor.category} onChange={(event) => change('category', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="quiz-scope">Phạm vi</label><select id="quiz-scope" value={editor.scope} onChange={(event) => change('scope', event.target.value)}>
            <option value={sampleScope}>Đề mẫu công khai</option>{items?.classes.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.code}</option>)}
          </select></div>
          <div className="portal-field"><label htmlFor="quiz-duration">Thời lượng (phút)</label><input id="quiz-duration" type="number" step={1} min={1} max={1440} required value={editor.duration} onChange={(event) => change('duration', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="quiz-description">Mô tả</label><textarea id="quiz-description" rows={2} maxLength={10000} value={editor.description} onChange={(event) => change('description', event.target.value)} /></div>
          <label className="portal-check"><input type="checkbox" checked={editor.published} onChange={(event) => change('published', event.target.checked)} /> Đăng đề</label>
        </div>
        <div className="portal-section-header"><h2>Câu hỏi ({editor.questions.length})</h2><div className="portal-actions">
          <button type="button" className="portal-btn portal-btn-ghost" disabled={busy || editor.questions.length >= 200} onClick={openScanner}><Sparkles size={17} /> AI Quét đề từ văn bản</button>
          <button type="button" className="portal-btn portal-btn-secondary" disabled={busy || editor.questions.length >= 200} onClick={addQuestion}><Plus size={17} /> Thêm câu</button>
        </div></div>
        {editor.questions.map((question, index) => {
          const update = (fields: Partial<Question>) => changeQuestions((list) => list.map((item) => item.key === question.key ? { ...item, ...fields } : item));
          const prefix = `quiz-question-${question.key}`;
          return <fieldset className="portal-card portal-form" key={question.key}>
            <legend><strong>Câu {index + 1}</strong></legend>
            <div className="portal-actions">
              <button className="portal-icon-button" type="button" disabled={busy || index === 0} aria-label={`Đưa câu ${index + 1} lên`} onClick={() => move(index, -1)}><ArrowUp size={17} /></button>
              <button className="portal-icon-button" type="button" disabled={busy || index === editor.questions.length - 1} aria-label={`Đưa câu ${index + 1} xuống`} onClick={() => move(index, 1)}><ArrowDown size={17} /></button>
              <button className="portal-btn portal-btn-danger" type="button" disabled={busy} onClick={() => changeQuestions((list) => list.filter(({ key }) => key !== question.key))}>Xóa câu</button>
            </div>
            <div className="portal-field"><label htmlFor={`${prefix}-text`}>Nội dung câu hỏi</label><textarea id={`${prefix}-text`} rows={2} required maxLength={10000} value={question.question_text} onChange={(event) => update({ question_text: event.target.value })} /></div>
            <div className="portal-form-grid">
              {choices.map((label, choiceIndex) => <div className="portal-field" key={label}><label htmlFor={`${prefix}-${label}`}>Lựa chọn {label}</label>
                <input id={`${prefix}-${label}`} required maxLength={2990} value={question.options[choiceIndex] ?? ''} onChange={(event) => update({
                  options: question.options.map((value, indexOption) => indexOption === choiceIndex ? event.target.value : value),
                })} /></div>)}
              <div className="portal-field"><label htmlFor={`${prefix}-answer`}>Đáp án đúng</label><select id={`${prefix}-answer`} value={question.correct_option} onChange={(event) => update({ correct_option: event.target.value })}>
                {choices.map((label) => <option key={label}>{label}</option>)}</select></div>
              <div className="portal-field"><label htmlFor={`${prefix}-points`}>Điểm</label><input id={`${prefix}-points`} type="number" min={1} max={1000} step={1} required value={question.points || ''} onChange={(event) => update({ points: Number(event.target.value) })} /></div>
              <div className="portal-field portal-field-wide"><label htmlFor={`${prefix}-explanation`}>Giải thích</label><textarea id={`${prefix}-explanation`} rows={2} maxLength={10000} value={question.explanation} onChange={(event) => update({ explanation: event.target.value })} /></div>
            </div>
          </fieldset>;
        })}
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        <div className="portal-form-actions"><button type="button" className="portal-btn portal-btn-ghost" disabled={busy} onClick={() => setEditor(null)}>Hủy</button>
          <button type="submit" className="portal-btn portal-btn-primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu đề'}</button></div>
      </form>
    </Modal>}
    {scanOpen && <Modal open onOpenChange={(open) => { if (!open && !scanning) setScanOpen(false); }} title="AI Quét đề từ văn bản"
      description="Công cụ mô phỏng tạo bản nháp. Hãy kiểm tra nội dung và các đáp án chưa được đánh dấu trước khi đăng.">
      <form className="portal-form" onSubmit={scan}>
        <div className="portal-field"><label htmlFor="scan-text">Văn bản đề thi</label><textarea id="scan-text" rows={7} required maxLength={50000} value={raw}
          onChange={(event) => { setRaw(event.target.value); setScanned(null); }} disabled={scanning} /></div>
        <div className="portal-actions">
          <button className="portal-btn portal-btn-ghost" type="button" disabled={scanning} onClick={() => { setRaw(example); setScanned(null); setScanError(''); }}>Dùng văn bản mẫu</button>
          <button className="portal-btn portal-btn-primary" type="submit" disabled={scanning || !raw.trim()}><Sparkles size={17} /> {scanning ? 'Đang quét…' : 'Quét & tạo câu hỏi nháp (AI mô phỏng)'}</button>
        </div>
      </form>
      {scanError && <p role="alert" className="portal-form-error">{scanError}</p>}
      {scanned && <section className="portal-section">
        <div className="portal-section-header"><h2>{scanned.questions.length} câu hỏi nháp</h2></div>
        {scanned.warnings.length > 0 && <p className="portal-muted">Kiểm tra các đoạn không nhận diện được và các đáp án đánh dấu là phỏng đoán.</p>}
        {scanned.questions.some(({ options }) => options.length !== 4) && <p className="portal-muted">Trình soạn dùng bốn lựa chọn. Câu thiếu lựa chọn cần được bổ sung. Với câu có hơn bốn lựa chọn, bản nháp giữ đáp án đúng.</p>}
        {scanned.questions.map((question, index) => <article className="portal-card portal-section" key={index}>
          <h3><strong>Câu {index + 1}. {question.question_text}</strong></h3>
          <ul>{question.options.map((answer, option) => <li key={option}>{choices[option] ?? String.fromCharCode(65 + option)}. {optionText(answer)}</li>)}</ul>
          <p><strong>Đáp án: {question.correct_option}</strong> {question.answer_source === 'guessed' && <StatusBadge label="Phỏng đoán" tone="attention" />}</p>
          {question.explanation && <p>{question.explanation}</p>}
        </article>)}
      </section>}
      <div className="portal-form-actions">
        <button className="portal-btn portal-btn-ghost" type="button" disabled={scanning} onClick={() => setScanOpen(false)}>Hủy</button>
        {scanned && <button className="portal-btn portal-btn-primary" type="button" onClick={importQuestions}><Plus size={17} /> Thêm vào đề thi</button>}
      </div>
    </Modal>}
    {feedback && <Modal open onOpenChange={(open) => { if (!open && !feedbackPending) setFeedback(null); }} title="Bài nộp" description={feedback.quiz.title}>
      {!feedback.attempts.length ? <EmptyState title="Chưa có bài nộp" /> : feedback.attempts.map((attempt) => <form className="portal-form portal-section" key={attempt.id} onSubmit={(event) => void saveFeedback(event, attempt.id)}>
        <div><strong>{attempt.student_name}</strong><p className="portal-muted">
          <span className="portal-mark">{attempt.score === null || attempt.max_score === null ? 'Chưa có điểm' : `${attempt.score} / ${attempt.max_score}`}</span>
          {attempt.submitted_at ? ` · Nộp ngày ${localDate(attempt.submitted_at)}` : ' · Chưa nộp'}
        </p></div>
        <div className="portal-field"><label htmlFor={`feedback-${attempt.id}`}>Nhận xét cho bài làm</label><textarea id={`feedback-${attempt.id}`} rows={2} maxLength={10000}
          disabled={Boolean(feedbackPending)} value={feedbackText[attempt.id] ?? ''} onChange={(event) => setFeedbackText((previous) => ({ ...previous, [attempt.id]: event.target.value }))} /></div>
        <div className="portal-actions"><button type="submit" className="portal-btn portal-btn-primary" disabled={Boolean(feedbackPending)}>{feedbackPending === attempt.id ? 'Đang lưu…' : 'Lưu nhận xét'}</button></div>
      </form>)}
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
  return user ? <PortalShell section="TEACHER" user={user}>{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
