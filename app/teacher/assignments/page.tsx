'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { assignmentDate, assignmentJson, assignmentRequest, DueBadge, SubmissionBadge, uploadAssignmentFile } from '@/components/portal/AssignmentDetails';
import { MarkdownView } from '@/components/portal/MarkdownView';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Toast } from '@/components/portal/Toast';
import type { Assignment, AssignmentSubmission, ClassItem } from '@/lib/types/zlab';

const endpoint = '/api/teacher/assignments';
const assignmentLabels = { DRAFT: 'Bản nháp', PUBLISHED: 'Đã giao', CLOSED: 'Đã đóng' };
type ClassOption = Pick<ClassItem, 'id' | 'name'>;
type ListedAssignment = Assignment & {
  class_name: string; submission_count: number; graded_count: number; enrolled_count: number;
};
type RosterEntry = {
  student_id: string; full_name: string; status: AssignmentSubmission['status'] | 'MISSING';
  submission: AssignmentSubmission | null;
};
type Detail = { assignment: Assignment & { class_name: string }; roster: RosterEntry[] };

function AssignmentEditor({ classes, classId, assignment, onClose, onSaved }: {
  classes: ClassOption[];
  classId: string;
  assignment?: Assignment;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attachment, setAttachment] = useState(assignment?.attachment_url ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const dueInput = assignment?.due_at
    ? new Date(Date.parse(assignment.due_at) + 7 * 3_600_000).toISOString().slice(0, 16) : '';

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError('');
    try {
      let attachmentUrl = attachment;
      if (file) {
        attachmentUrl = await uploadAssignmentFile('/api/uploads', file);
        setAttachment(attachmentUrl);
        setFile(null);
        setFileKey((key) => key + 1);
      }
      const dueAt = form.get('due_at');
      const { assignment: saved } = await assignmentRequest<{ assignment: Assignment }>(
        assignment ? `${endpoint}/${encodeURIComponent(assignment.id)}` : endpoint,
        'Không lưu được bài tập. Vui lòng kiểm tra thông tin và điểm tối đa.',
        assignmentJson(assignment ? 'PATCH' : 'POST', {
          class_id: form.get('class_id'),
          title: form.get('title'),
          instructions_md: form.get('instructions_md'),
          attachment_url: attachmentUrl || null,
          due_at: dueAt === dueInput ? assignment?.due_at ?? null : dueAt ? `${dueAt}+07:00` : null,
          max_score: Number(form.get('max_score')),
          status: form.get('status'),
        }),
      );
      onSaved(saved.id);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onOpenChange={(open) => { if (!open && !saving) onClose(); }}
      title={assignment ? 'Chỉnh sửa bài tập' : 'Giao bài mới'}>
      <form className="portal-form" onSubmit={save} aria-busy={saving}>
        <div className="portal-form-grid">
          <label className="portal-field portal-field-wide">Tiêu đề
            <input name="title" defaultValue={assignment?.title} maxLength={200} required />
          </label>
          <label className="portal-field">Lớp
            <select name="class_id" defaultValue={assignment?.class_id ?? (classId || classes[0]?.id)} required>
              {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="portal-field">Trạng thái
            <select name="status" defaultValue={assignment?.status ?? 'PUBLISHED'}>
              {Object.entries(assignmentLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="portal-field">Hạn nộp (giờ Việt Nam)
            <input name="due_at" type="datetime-local" defaultValue={dueInput} />
          </label>
          <label className="portal-field">Điểm tối đa
            <input name="max_score" type="number" min="0.01" step="any" required defaultValue={assignment?.max_score ?? 10} />
          </label>
          <label className="portal-field portal-field-wide">Hướng dẫn (Markdown)
            <textarea name="instructions_md" rows={7} defaultValue={assignment?.instructions_md} maxLength={100_000} required />
          </label>
          <label className="portal-field portal-field-wide">Tệp đính kèm (tối đa 10 MB)
            <input key={fileKey} type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" disabled={saving}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
        </div>
        {attachment && <div className="portal-actions">
          <a className="portal-text-link" href={attachment} target="_blank" rel="noopener noreferrer">Mở tệp đính kèm</a>
          <button type="button" className="portal-btn portal-btn-ghost" disabled={saving} onClick={() => setAttachment('')}>Gỡ tệp</button>
        </div>}
        {error && <p role="alert" className="portal-form-error">{error}</p>}
        <div className="portal-form-actions">
          <button type="button" className="portal-btn portal-btn-secondary" onClick={onClose} disabled={saving}>Hủy</button>
          <button className="portal-btn portal-btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu bài tập'}</button>
        </div>
      </form>
    </Modal>
  );
}

function GradeForm({ assignment, student, onSaved }: {
  assignment: Assignment;
  student: RosterEntry & { submission: AssignmentSubmission };
  onSaved: (submission: AssignmentSubmission) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { submission } = student;

  async function grade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    setError('');
    try {
      const result = await assignmentRequest<{ submission: AssignmentSubmission }>(
        `${endpoint}/${encodeURIComponent(assignment.id)}/submissions/${encodeURIComponent(submission.id)}`,
        'Không lưu được điểm. Vui lòng thử lại.',
        assignmentJson('PATCH', { score: Number(data.get('score')), teacher_feedback: data.get('teacher_feedback') }),
      );
      onSaved(result.submission);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="portal-card portal-section" aria-label={`Bài làm của ${student.full_name}`}>
      <div className="portal-section-header">
        <h2>{student.full_name}</h2>
        <SubmissionBadge status={submission.status} />
      </div>
      <p className="portal-muted">Nộp lúc {assignmentDate(submission.submitted_at)}</p>
      {submission.text_answer && <p className="portal-section whitespace-pre-wrap break-words">{submission.text_answer}</p>}
      <div className="portal-actions">
        {submission.link_url && <a className="portal-text-link" href={submission.link_url} target="_blank" rel="noopener noreferrer">Mở liên kết bài làm</a>}
        {submission.file_url && <a className="portal-text-link" href={submission.file_url}>Tải tệp bài làm</a>}
      </div>
      <form className="portal-form portal-section" onSubmit={grade} aria-busy={saving}>
        <label className="portal-field">Điểm (tối đa {assignment.max_score})
          <input name="score" type="number" min="0" max={assignment.max_score} step="any" defaultValue={submission.score ?? ''} required />
        </label>
        <label className="portal-field">Nhận xét
          <textarea name="teacher_feedback" rows={4} maxLength={20_000} defaultValue={submission.teacher_feedback ?? ''} />
        </label>
        {error && <p role="alert" className="portal-form-error">{error}</p>}
        <button className="portal-btn portal-btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu điểm'}</button>
      </form>
    </section>
  );
}

function GradingPanel({ id, onClose, onEdit, onChanged, onNotice }: {
  id: string; onClose: () => void; onEdit: (assignment: Assignment) => void;
  onChanged: () => void; onNotice: (message: string) => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loadError, setLoadError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [retry, setRetry] = useState(0);
  const [studentId, setStudentId] = useState('');
  const [deleting, setDeleting] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const loaded = detail !== null;

  useEffect(() => {
    if (loaded) panel.current?.focus();
  }, [loaded]);

  useEffect(() => {
    const controller = new AbortController();
    void assignmentRequest<Detail>(`${endpoint}/${encodeURIComponent(id)}`, 'Không tải được danh sách bài nộp.',
      { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setDetail(result);
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setLoadError(error.message);
    });
    return () => controller.abort();
  }, [id, retry]);

  async function deleteAssignment() {
    if (!window.confirm('Xóa bài tập này cùng toàn bộ bài nộp và điểm đã chấm?')) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await assignmentRequest(`${endpoint}/${encodeURIComponent(id)}`, 'Không xóa được bài tập.', { method: 'DELETE' });
      onClose();
      onChanged();
      onNotice('Đã xóa bài tập.');
    } catch (error) {
      setDeleteError((error as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  if (loadError) return <EmptyState title={loadError} action={
    <button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setLoadError(''); setRetry((n) => n + 1); }}>Tải lại</button>
  } />;
  if (!detail) return <p role="status" className="portal-muted">Đang tải danh sách bài nộp…</p>;
  const { assignment, roster } = detail;
  const student = roster.find((entry) => entry.student_id === studentId);

  return (
    <section ref={panel} tabIndex={-1} className="portal-card portal-section" aria-label="Bài nộp và chấm điểm">
      <div className="portal-section-header">
        <h2>{assignment.title}</h2>
        <button type="button" className="portal-btn portal-btn-ghost" onClick={onClose}>Đóng</button>
      </div>
      <div className="portal-actions">
        <StatusBadge label={assignment.class_name} tone="info" />
        <DueBadge dueAt={assignment.due_at} />
        <StatusBadge label={assignmentLabels[assignment.status]} />
      </div>
      <details className="portal-section">
        <summary>Hướng dẫn làm bài</summary>
        <MarkdownView markdown={assignment.instructions_md} />
        {assignment.attachment_url && <a className="portal-text-link" href={assignment.attachment_url}
          target="_blank" rel="noopener noreferrer">Mở tệp đề bài</a>}
      </details>
      <div className="portal-actions">
        <button type="button" className="portal-btn portal-btn-secondary" disabled={deleting} onClick={() => onEdit(assignment)}>Chỉnh sửa</button>
        <button type="button" className="portal-btn portal-btn-danger" disabled={deleting} onClick={deleteAssignment}>{deleting ? 'Đang xóa…' : 'Xóa bài tập'}</button>
      </div>
      {deleteError && <p role="alert" className="portal-form-error">{deleteError}</p>}
      <section className="portal-section">
        <h2>Bài nộp và chấm điểm</h2>
        {!roster.length ? <EmptyState title="Lớp chưa có học viên" /> : (
          <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Danh sách bài nộp">
            <table className="portal-table">
              <thead><tr><th scope="col">Học viên</th><th scope="col">Trạng thái</th><th scope="col">Điểm</th><th scope="col">Bài làm</th></tr></thead>
              <tbody>{roster.map((entry) => <tr key={entry.student_id}>
                <th scope="row">{entry.full_name}</th>
                <td><SubmissionBadge status={entry.status} /></td>
                <td>{entry.submission?.score == null ? '—' : `${entry.submission.score} / ${assignment.max_score}`}</td>
                <td>{entry.submission && <button type="button" className="portal-text-link" aria-pressed={entry.student_id === studentId}
                  aria-label={`Xem bài của ${entry.full_name}`} onClick={() => setStudentId(entry.student_id)}>Xem bài</button>}</td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
        {student?.submission && <GradeForm key={student.submission.id} assignment={assignment}
          student={{ ...student, submission: student.submission }} onSaved={(submission) => {
            setDetail({ assignment, roster: roster.map((entry) => entry.student_id === submission.student_id
              ? { ...entry, status: submission.status, submission } : entry) });
            onChanged();
            onNotice('Đã lưu điểm và nhận xét.');
          }} />}
      </section>
    </section>
  );
}

export default function TeacherAssignments() {
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [assignments, setAssignments] = useState<ListedAssignment[] | null>(null);
  const [classId, setClassId] = useState('');
  const [selected, setSelected] = useState('');
  const [editor, setEditor] = useState<{ assignment?: Assignment } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [panelVersion, setPanelVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    void Promise.all([
      assignmentRequest<{ assignments: ListedAssignment[] }>(endpoint, 'Không tải được danh sách bài tập.', options),
      assignmentRequest<{ classes: ClassOption[] }>('/api/teacher/classes', 'Không tải được danh sách lớp.', options),
    ]).then(([result, teaching]) => {
      if (!controller.signal.aborted) {
        setAssignments(result.assignments);
        setClasses(teaching.classes);
        setError('');
      }
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [refresh]);

  const visible = assignments?.filter((assignment) => !classId || assignment.class_id === classId);

  return <>
    <PageHeader title="Bài tập lớp" action={
      <button type="button" className="portal-btn portal-btn-primary" disabled={!classes.length} onClick={() => setEditor({})}>+ Giao bài mới</button>
    } />
    <div className="portal-filter-row">
      <label className="portal-field">Lọc theo lớp
        <select value={classId} onChange={(event) => { setClassId(event.target.value); setSelected(''); }}>
          <option value="">Tất cả lớp</option>
          {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
    </div>
    {error && <p role="alert" className="portal-form-error">{error} <button type="button" className="portal-text-link"
      onClick={() => { setError(''); setRefresh((n) => n + 1); }}>Tải lại</button></p>}
    {!visible && !error && <p className="portal-muted" role="status">Đang tải bài tập…</p>}
    {visible && !visible.length && <EmptyState title={classes.length ? 'Chưa có bài tập' : 'Chưa có lớp phụ trách'} />}
    {Boolean(visible?.length) && <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Danh sách bài tập">
      <table className="portal-table">
        <thead><tr><th scope="col">Bài tập</th><th scope="col">Lớp</th><th scope="col">Hạn nộp</th>
          <th scope="col">Đã nộp</th><th scope="col">Đã chấm</th><th scope="col">Trạng thái</th></tr></thead>
        <tbody>{visible?.map((item) => <tr key={item.id}>
          <td><button className="portal-text-link" type="button" aria-expanded={selected === item.id}
            onClick={() => setSelected(item.id)}>{item.title}</button></td>
          <td>{item.class_name}</td><td>{item.due_at ? assignmentDate(item.due_at) : 'Không có hạn'}</td>
          <td>{item.submission_count} / {item.enrolled_count}</td><td>{item.graded_count}</td>
          <td><StatusBadge label={assignmentLabels[item.status]} tone={item.status === 'PUBLISHED' ? 'positive' : 'quiet'} /></td>
        </tr>)}</tbody>
      </table>
    </div>}
    {selected && <GradingPanel key={`${selected}:${panelVersion}`} id={selected} onClose={() => setSelected('')}
      onEdit={(assignment) => setEditor({ assignment })} onChanged={() => setRefresh((n) => n + 1)} onNotice={setNotice} />}
    {editor && <AssignmentEditor classes={classes} classId={classId} assignment={editor.assignment}
      onClose={() => setEditor(null)} onSaved={(id) => {
        setEditor(null);
        setSelected(id);
        setPanelVersion((n) => n + 1);
        setRefresh((n) => n + 1);
        setNotice('Đã lưu bài tập.');
      }} />}
    <Toast message={notice} onDismiss={() => setNotice('')} />
  </>;
}
