'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, FileUp } from 'lucide-react';
import { assignmentDate, assignmentJson, assignmentRequest, DueBadge, SubmissionBadge, uploadAssignmentFile } from '@/components/portal/AssignmentDetails';
import { EmptyState } from '@/components/portal/EmptyState';
import { MarkdownView } from '@/components/portal/MarkdownView';
import { PageHeader } from '@/components/portal/PageHeader';
import { Toast } from '@/components/portal/Toast';
import type { Assignment, AssignmentSubmission } from '@/lib/types/zlab';

const endpoint = '/api/student/assignments';
const filters = { todo: 'Cần làm', submitted: 'Đã nộp', graded: 'Đã chấm' } as const;
type Filter = keyof typeof filters;
type AssignmentWithClass = Assignment & { class_name: string };
type StreamItem = AssignmentWithClass & { submission: AssignmentSubmission | null };
type Detail = { assignment: AssignmentWithClass; submission: AssignmentSubmission | null };

function submissionFilter(submission: AssignmentSubmission | null): Filter {
  if (!submission) return 'todo';
  return submission.status === 'GRADED' ? 'graded' : 'submitted';
}

function SubmissionForm({ assignmentId, submission, onSaved }: {
  assignmentId: string;
  submission: AssignmentSubmission | null;
  onSaved: (submission: AssignmentSubmission) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState(submission?.file_url ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const answer = String(form.get('text_answer')).trim();
    const link = String(form.get('link_url')).trim();
    if (!answer && !link && !file && !fileUrl) {
      setError('Hãy nhập câu trả lời, thêm liên kết hoặc chọn tệp bài làm.');
      return;
    }
    if (file && (!file.size || file.size > 15 * 1024 * 1024)) {
      setError('Hãy chọn tệp có nội dung và dung lượng tối đa 15 MB.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      let uploadedUrl = fileUrl;
      if (file) {
        uploadedUrl = await uploadAssignmentFile('/api/student/uploads', file);
        setFileUrl(uploadedUrl);
        setFile(null);
      }
      const result = await assignmentRequest<{ submission: AssignmentSubmission }>(
        `${endpoint}/${encodeURIComponent(assignmentId)}/submit`, 'Không nộp được bài. Vui lòng kiểm tra liên kết và thử lại.',
        assignmentJson('POST', { text_answer: answer, link_url: link, file_url: uploadedUrl || null }),
      );
      onSaved(result.submission);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return <form className="portal-form" onSubmit={submit} aria-busy={saving}>
    <label className="portal-field">Câu trả lời
      <textarea name="text_answer" rows={6} maxLength={100_000} defaultValue={submission?.text_answer ?? ''} disabled={saving} />
    </label>
    <label className="portal-field">Liên kết bài làm
      <input name="link_url" type="url" inputMode="url" placeholder="https://" maxLength={2048}
        defaultValue={submission?.link_url ?? ''} disabled={saving} />
    </label>
    <input ref={fileInput} type="file" hidden accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.mp3,.m4a"
      onChange={(event) => {
        const selected = event.target.files?.[0];
        if (selected) setFile(selected);
        event.target.value = '';
      }} />
    <button type="button" className="portal-btn portal-btn-secondary" disabled={saving} onClick={() => fileInput.current?.click()}>
      <FileUp size={18} aria-hidden="true" /> {file || fileUrl ? 'Chọn tệp khác' : 'Chọn tệp bài làm'}
    </button>
    <p className="portal-muted">PDF, Word, ảnh, MP3 hoặc M4A · Tối đa 15 MB</p>
    {(file || fileUrl) && <div className="portal-actions">
      {file ? <span className="break-all">{file.name}</span>
        : fileUrl === submission?.file_url ? <a className="portal-text-link" href={fileUrl}>Tải tệp đã nộp</a>
          : <span>Tệp đã tải lên</span>}
      <button type="button" className="portal-btn portal-btn-ghost" disabled={saving} onClick={() => {
        setFile(null);
        if (!file) setFileUrl('');
      }}>Gỡ tệp</button>
    </div>}
    {error && <p role="alert" className="portal-form-error">{error}</p>}
    <button className="portal-btn portal-btn-primary" disabled={saving}>
      {saving ? 'Đang nộp bài…' : submission ? 'Cập nhật bài nộp' : 'Nộp bài'}
    </button>
  </form>;
}

function AssignmentDetail({ id, onBack, onSubmitted }: {
  id: string; onBack: () => void; onSubmitted: (submission: AssignmentSubmission) => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void assignmentRequest<Detail>(`${endpoint}/${encodeURIComponent(id)}`, 'Không tải được bài tập.',
      { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setDetail(result);
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [id, retry]);

  return <>
    <button type="button" className="portal-btn portal-btn-ghost" onClick={onBack}>
      <ArrowLeft size={18} aria-hidden="true" /> Về danh sách bài tập
    </button>
    {error && <EmptyState title={error} action={
      <button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setError(''); setRetry((n) => n + 1); }}>Tải lại</button>
    } />}
    {!detail && !error && <p role="status" className="portal-muted">Đang tải nội dung bài tập…</p>}
    {detail && <>
      <PageHeader title={detail.assignment.title} description={detail.assignment.class_name} />
      <section className="portal-card portal-section">
        <div className="portal-section-header">
          <DueBadge dueAt={detail.assignment.due_at} />
          <SubmissionBadge status={detail.submission?.status ?? 'MISSING'} />
        </div>
        <MarkdownView markdown={detail.assignment.instructions_md} />
        {detail.assignment.attachment_url && <a className="portal-btn portal-btn-secondary mt-4"
          href={detail.assignment.attachment_url} target="_blank" rel="noopener noreferrer">Mở tệp đề bài</a>}
      </section>
      <section className="portal-card portal-section">
        <div className="portal-section-header">
          <h2>Bài làm của em</h2>
          {detail.submission && <small className="portal-muted">Nộp lúc {assignmentDate(detail.submission.submitted_at)}</small>}
        </div>
        {detail.submission?.status === 'GRADED' ? (
          <div className="portal-form">
            <p><strong>Điểm {detail.submission.score} / {detail.assignment.max_score}</strong></p>
            {detail.submission.teacher_feedback && <div>
              <h3>Nhận xét của giáo viên</h3>
              <p className="whitespace-pre-wrap break-words">{detail.submission.teacher_feedback}</p>
            </div>}
            {detail.submission.text_answer && <p className="whitespace-pre-wrap break-words">{detail.submission.text_answer}</p>}
            {detail.submission.link_url && <a className="portal-text-link" href={detail.submission.link_url}
              target="_blank" rel="noopener noreferrer">Mở liên kết bài làm</a>}
            {detail.submission.file_url && <a className="portal-text-link" href={detail.submission.file_url}>Tải tệp đã nộp</a>}
          </div>
        ) : <SubmissionForm assignmentId={id} submission={detail.submission} onSaved={(submission) => {
          setDetail({ ...detail, submission });
          onSubmitted(submission);
        }} />}
      </section>
    </>}
  </>;
}

export default function StudentAssignments() {
  const [items, setItems] = useState<StreamItem[] | null>(null);
  const [filter, setFilter] = useState<Filter>('todo');
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void assignmentRequest<{ assignments: StreamItem[] }>(endpoint, 'Không tải được danh sách bài tập.',
      { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setItems(result.assignments);
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [retry]);

  const visible = items?.filter(({ submission }) => submissionFilter(submission) === filter);

  return <>
    {selected ? <AssignmentDetail key={selected} id={selected} onBack={() => setSelected('')} onSubmitted={(submission) => {
      setItems((current) => current?.map((item) => item.id === submission.assignment_id ? { ...item, submission } : item) ?? null);
      setFilter('submitted');
      setNotice(submission.status === 'LATE' ? 'Đã ghi nhận bài nộp trễ.' : 'Đã nộp bài.');
    }} /> : <>
      <PageHeader title="Bài tập lớp" />
      <div className="portal-filter-row">
        <div className="portal-tabs" role="group" aria-label="Lọc bài tập">
          {(Object.keys(filters) as Filter[]).map((key) => <button type="button" key={key}
            aria-pressed={filter === key} onClick={() => setFilter(key)}>{filters[key]}</button>)}
        </div>
      </div>
      {error && <EmptyState title={error} action={
        <button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setError(''); setRetry((n) => n + 1); }}>Tải lại</button>
      } />}
      {!items && !error && <p role="status" className="portal-muted">Đang tải bài tập…</p>}
      {visible?.length === 0 && <EmptyState title={
        filter === 'todo' ? 'Không có bài tập cần làm' : filter === 'submitted' ? 'Chưa có bài đang chờ chấm' : 'Chưa có bài đã chấm'
      } />}
      <div className="portal-form">
        {visible?.map((item) => <article key={item.id} className="portal-card">
          <div className="portal-section-header">
            <span className="portal-muted">{item.class_name}</span>
            <SubmissionBadge status={item.submission?.status ?? 'MISSING'} />
          </div>
          <h2 className="mb-2 text-lg font-bold">{item.title}</h2>
          <DueBadge dueAt={item.due_at} />
          {item.submission?.score != null && <p className="mt-2">Điểm {item.submission.score} / {item.max_score}</p>}
          <button type="button" className="portal-btn portal-btn-secondary mt-3 w-full" aria-label={`Mở bài tập ${item.title}`}
            onClick={() => { setSelected(item.id); window.scrollTo(0, 0); }}>Mở bài tập</button>
        </article>)}
      </div>
    </>}
    <Toast message={notice} onDismiss={() => setNotice('')} />
  </>;
}
