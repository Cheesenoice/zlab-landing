'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, Plus, Printer, Upload } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { MarkdownView } from '@/components/portal/MarkdownView';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Toast } from '@/components/portal/Toast';
import { localDate } from '@/lib/public/shared';
import type { AttendanceRecord, AttendanceSession, ClassItem, Material, ProgressReport, SessionUser } from '@/lib/types/zlab';

type RosterMember = { student_id: string; full_name: string };
type Session = AttendanceSession & { records: AttendanceRecord[] };
type Detail = {
  class: ClassItem & { teacher_name: string; course_title: string; level_label?: string };
  students: RosterMember[];
  attendance_sessions: Session[];
  materials: Material[];
  progress_reports: ProgressReport[];
};
type Notify = (message: string) => void;
const tabs = ['Điểm danh', 'Tài liệu & Bài tập', 'Báo cáo học tập'] as const;

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', ...init });
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra thông tin đã nhập.',
      401: 'Phiên đăng nhập đã hết hạn.',
      403: 'Bạn không có quyền truy cập lớp này.',
      404: 'Không tìm thấy dữ liệu đã chọn.',
      409: 'Dữ liệu trùng hoặc vừa thay đổi. Vui lòng kiểm tra lại.',
    };
    throw new Error(messages[response.status] ?? 'Chưa thể hoàn tất thao tác. Vui lòng thử lại.');
  }
  return response.json() as Promise<T>;
}

function writeJson(method: 'POST' | 'PUT', value: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) };
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Chưa thể hoàn tất thao tác.';
}

export default function ClassWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  return <Workspace key={id} id={id} />;
}

function Workspace({ id }: { id: string }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<Detail | null>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>('Điểm danh');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  const dismiss = useCallback(() => setNotice(''), []);

  useEffect(() => {
    const controller = new AbortController();
    const init = { signal: controller.signal };
    void Promise.all([
      requestJson<{ user: SessionUser }>('/api/auth/me', init),
      requestJson<Detail>(`/api/teacher/classes/${encodeURIComponent(id)}`, init),
    ]).then(([identity, detail]) => { setUser(identity.user); setData(detail); })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(errorText(reason)); });
    return () => controller.abort();
  }, [id, retry]);

  const content = <>
    <div className="no-print">
      <PageHeader context={<Link className="portal-text-link" href="/teacher/classes"><ArrowLeft size={16} /> Lớp phụ trách</Link>}
        title={data?.class.name ?? 'Không gian lớp học'}
        description={data ? `${data.class.code} · ${data.class.course_title} · ${data.class.schedule_text}` : undefined} />
      {data && <div className="portal-filter-row"><div className="portal-tabs" role="group" aria-label="Công việc trong lớp">
        {tabs.map((item) => <button key={item} type="button" aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}
      </div><StatusBadge status={data.class.status} /></div>}
    </div>
    {error ? <EmptyState title="Chưa tải được lớp" description={error}
      action={<button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setError(''); setRetry((value) => value + 1); }}>Tải lại</button>} />
      : !data ? <p className="portal-muted" role="status">Đang tải lớp…</p>
      : <>
        <section hidden={tab !== 'Điểm danh'} className="no-print" aria-label="Điểm danh"><Attendance data={data} notify={setNotice} onSave={(saved) => setData((previous) => previous && ({
          ...previous, attendance_sessions: [...previous.attendance_sessions.filter(({ id: sessionId }) => sessionId !== saved.id), saved].sort((a, b) => a.session_number - b.session_number),
        }))} /></section>
        <section hidden={tab !== 'Tài liệu & Bài tập'} className="no-print" aria-label="Tài liệu và bài tập"><Materials classId={id} materials={data.materials} notify={setNotice}
          onAdd={(material) => setData((previous) => previous && ({ ...previous, materials: [material, ...previous.materials] }))}
          onRemove={(removedId) => setData((previous) => previous && ({ ...previous, materials: previous.materials.filter((material) => material.id !== removedId) }))} /></section>
        <section hidden={tab !== 'Báo cáo học tập'} aria-label="Báo cáo học tập"><Reports data={data} notify={setNotice} onSave={(report) => setData((previous) => previous && ({
          ...previous, progress_reports: [report, ...previous.progress_reports.filter(({ id: reportId }) => reportId !== report.id)],
        }))} /></section>
      </>}
    <Toast message={notice} onDismiss={dismiss} />
  </>;
  return user ? <PortalShell user={user} section="TEACHER">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}

const attendanceChoices = [
  ['PRESENT', 'C', 'Có mặt'], ['ABSENT', 'V', 'Vắng'], ['LATE', 'M', 'Trễ'], ['EXCUSED', 'P', 'Có phép'],
] as const;
type AttendanceDraft = Partial<Record<string, { status?: AttendanceRecord['status']; note: string }>>;

function Attendance({ data, onSave, notify }: { data: Detail; onSave: (session: Session) => void; notify: Notify }) {
  const sessions = data.attendance_sessions;
  const initial = sessions[sessions.length - 1];
  const [id, setId] = useState(initial?.id ?? '');
  const [number, setNumber] = useState(initial?.session_number ?? 1);
  const [date, setDate] = useState(initial?.session_date ?? '');
  const [topic, setTopic] = useState(initial?.topic ?? '');
  const [records, setRecords] = useState<AttendanceDraft>(() => entries(initial));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const counts = new Map<string, { present: number; absent: number }>();
  for (const session of sessions) {
    for (const record of session.records) {
      if (record.status !== 'PRESENT' && record.status !== 'ABSENT') continue;
      const count = counts.get(record.student_id) ?? { present: 0, absent: 0 };
      if (record.status === 'PRESENT') count.present++;
      else count.absent++;
      counts.set(record.student_id, count);
    }
  }

  function entries(session?: Session): AttendanceDraft {
    return Object.fromEntries((session?.records ?? []).map((record) => [record.student_id, { status: record.status, note: record.note ?? '' }] as const));
  }
  function select(session?: Session) {
    setId(session?.id ?? '');
    setNumber(session?.session_number ?? Math.max(0, ...sessions.map((item) => item.session_number)) + 1);
    setDate(session?.session_date ?? '');
    setTopic(session?.topic ?? '');
    setRecords(entries(session)); setError('');
  }
  function update(student: string, value: Partial<NonNullable<AttendanceDraft[string]>>) {
    setRecords((previous) => ({ ...previous, [student]: { note: '', ...previous[student], ...value } }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!id && sessions.some((item) => item.session_number === number)) { setError('Số buổi đã có. Hãy chọn buổi hiện có hoặc nhập số khác.'); return; }
    if (data.students.some(({ student_id }) => records[student_id]?.note.trim() && !records[student_id]?.status)) {
      setError('Hãy chọn trạng thái cho các học viên đã có ghi chú.'); return;
    }
    const payload = data.students.flatMap(({ student_id }) => {
      const value = records[student_id];
      return value?.status ? [{ student_id, status: value.status, note: value.note }] : [];
    });
    setPending(true); setError('');
    try {
      const result = await requestJson<{ session: AttendanceSession; records: AttendanceRecord[] }>('/api/teacher/attendance',
        writeJson('POST', { class_id: data.class.id, ...(id ? { session_id: id } : {}), session_number: number, session_date: date, topic, records: payload }));
      const saved = { ...result.session, records: result.records };
      onSave(saved); select(saved); notify('Đã lưu điểm danh.');
    } catch (reason) { setError(errorText(reason)); }
    finally { setPending(false); }
  }

  return <form className="portal-form" onSubmit={save}>
    <div className="portal-form-grid">
      <div className="portal-field"><label htmlFor="attendance-session">Buổi học</label><select id="attendance-session" disabled={pending} value={id}
        onChange={(event) => select(sessions.find((session) => session.id === event.target.value))}>
        <option value="">Tạo buổi mới</option>{sessions.map((session) => <option value={session.id} key={session.id}>Buổi {session.session_number} · {localDate(session.session_date)}{session.topic ? ` · ${session.topic}` : ''}</option>)}
      </select></div>
      <div className="portal-field"><label htmlFor="attendance-number">Số buổi</label><input id="attendance-number" type="number" min={1} max={10000} step={1} required disabled={pending}
        value={number || ''} onChange={(event) => setNumber(Number(event.target.value))} /></div>
      <div className="portal-field"><label htmlFor="attendance-date">Ngày học</label><input id="attendance-date" type="date" required disabled={pending} value={date} onChange={(event) => setDate(event.target.value)} /></div>
      <div className="portal-field"><label htmlFor="attendance-topic">Chủ đề buổi học</label><input id="attendance-topic" maxLength={500} disabled={pending} value={topic} onChange={(event) => setTopic(event.target.value)} /></div>
    </div>
    <p className="portal-muted">C: Có mặt · V: Vắng · M: Trễ · P: Có phép. Cột tổng kết chỉ tính các buổi đã lưu.</p>
    {data.students.length ? <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Điểm danh học viên">
      <table className="portal-table"><thead><tr><th scope="col">Học viên</th><th scope="col">Điểm danh</th><th scope="col">Ghi chú</th><th scope="col">Có mặt / Vắng</th></tr></thead>
        <tbody>{data.students.map((student) => {
          const record = records[student.student_id];
          const count = counts.get(student.student_id);
          return <tr key={student.student_id}>
            <td>{student.full_name}</td>
            <td><div className="portal-attendance-grid" role="group" aria-label={`Điểm danh ${student.full_name}`} style={{ gridTemplateColumns: 'repeat(4, minmax(44px, 1fr))' }}>
              {attendanceChoices.map(([status, short, label]) => <button className={`portal-btn ${record?.status === status ? 'portal-btn-primary' : 'portal-button-quiet'}`} key={status}
                type="button" aria-pressed={record?.status === status} aria-label={label} title={label} disabled={pending} onClick={() => update(student.student_id, { status })}>{short}</button>)}
            </div></td>
            <td><div className="portal-field"><input value={record?.note ?? ''} maxLength={2000} disabled={pending}
              aria-label={`Ghi chú cho ${student.full_name}`} onChange={(event) => update(student.student_id, { note: event.target.value })} /></div></td>
            <td className="portal-mark">{count?.present ?? 0} / {count?.absent ?? 0}</td>
          </tr>;
        })}</tbody>
      </table>
    </div> : <EmptyState title="Lớp chưa có học viên để điểm danh" />}
    {error && <p className="portal-form-error" role="alert">{error}</p>}
    <div className="portal-form-actions"><button type="submit" className="portal-btn portal-btn-primary" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu điểm danh'}</button></div>
  </form>;
}

const materialLabels: Record<Material['type'], string> = { LESSON: 'Bài học', THEORY: 'Lý thuyết', HOMEWORK: 'Bài tập', FILE: 'Tệp đính kèm' };
const materialFileTypes = '.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp';

function safeMaterialUrl(value: string | null) {
  if (!value) return null;
  if (/^\/uploads\/[a-z0-9][a-z0-9_.-]*$/i.test(value)) return value;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function Materials({ classId, materials, notify, onAdd, onRemove }: {
  classId: string; materials: Material[]; notify: Notify; onAdd: (material: Material) => void; onRemove: (id: string) => void;
}) {
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState<Material | null>(null);
  const [error, setError] = useState('');

  async function upload(file: File | undefined) {
    if (!file || uploading || pending) return;
    if (!/\.(pdf|docx?|png|jpe?g|webp)$/i.test(file.name) || file.size > 10 * 1024 * 1024 || file.size === 0) {
      setError('Chọn tệp PDF, Word hoặc ảnh, dung lượng tối đa 10 MB.'); return;
    }
    setUploading(true); setError('');
    try {
      const body = new FormData(); body.set('file', file);
      const result = await requestJson<{ url: string }>('/api/uploads', { method: 'POST', body });
      setFileUrl(result.url); setFileName(file.name);
    } catch (reason) { setError(errorText(reason)); }
    finally { setUploading(false); }
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || uploading) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const content = String(values.get('content_md') ?? '').trim();
    if ((!content && !fileUrl) || (values.get('type') === 'FILE' && !fileUrl)) {
      setError('Hãy nhập nội dung hoặc tải tệp. Loại Tệp đính kèm cần có tệp.'); return;
    }
    setPending(true); setError('');
    try {
      const result = await requestJson<{ material: Material }>('/api/teacher/materials', writeJson('POST', {
        class_id: classId, title: values.get('title'), type: values.get('type'), due_date: values.get('due_date') || null,
        content_md: content || null, file_url: fileUrl || null,
      }));
      onAdd(result.material); form.reset(); setFileUrl(''); setFileName(''); notify('Đã đăng tài liệu.');
    } catch (reason) { setError(errorText(reason)); }
    finally { setPending(false); }
  }

  async function remove() {
    if (!deleting || pending) return;
    setPending(true); setError('');
    try {
      await requestJson(`/api/teacher/materials/${encodeURIComponent(deleting.id)}`, { method: 'DELETE' });
      onRemove(deleting.id); setDeleting(null); notify('Đã xóa tài liệu.');
    } catch (reason) { setError(errorText(reason)); }
    finally { setPending(false); }
  }

  return <>
    <form className="portal-form portal-card" onSubmit={add}>
      <h2 style={{ fontSize: '1.15rem', letterSpacing: 0 }}>Đăng tài liệu hoặc bài tập</h2>
      <div className="portal-form-grid">
        <div className="portal-field"><label htmlFor="material-title">Tiêu đề</label><input id="material-title" name="title" required maxLength={500} /></div>
        <div className="portal-field"><label htmlFor="material-type">Loại</label><select id="material-type" name="type">
          {Object.entries(materialLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></div>
        <div className="portal-field"><label htmlFor="material-due">Hạn nộp</label><input id="material-due" name="due_date" type="date" /></div>
        <div className="portal-field"><label htmlFor="material-file"><Upload size={15} aria-hidden="true" /> Tải tệp từ máy</label><input id="material-file" type="file" accept={materialFileTypes}
          disabled={uploading || pending} onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void upload(file); }} />
          {uploading ? <small role="status">Đang tải tệp…</small> : fileName && <div className="portal-actions">
            <small>{fileName}</small><button type="button" className="portal-btn portal-btn-ghost" disabled={pending} onClick={() => { setFileUrl(''); setFileName(''); }}>Bỏ tệp</button></div>}
        </div>
        <div className="portal-field portal-field-wide"><label htmlFor="material-content">Nội dung Markdown</label><textarea id="material-content" name="content_md" rows={4} maxLength={100000} /></div>
      </div>
      {!deleting && error && <p className="portal-form-error" role="alert">{error}</p>}
      <div className="portal-form-actions"><button className="portal-btn portal-btn-primary" type="submit" disabled={pending || uploading}><Plus size={16} /> {pending ? 'Đang lưu…' : 'Đăng tài liệu'}</button></div>
    </form>
    <section className="portal-section" aria-labelledby="class-materials">
      <div className="portal-section-header"><h2 id="class-materials">Tài liệu của lớp</h2></div>
      {!materials.length ? <EmptyState title="Chưa có tài liệu" /> : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Tài liệu của lớp">
        <table className="portal-table"><thead><tr><th scope="col">Tài liệu</th><th scope="col">Loại</th><th scope="col">Hạn nộp</th><th scope="col">Thao tác</th></tr></thead>
          <tbody>{materials.map((material) => {
            const url = safeMaterialUrl(material.file_url);
            return <tr key={material.id}>
              <td><strong>{material.title}</strong>{material.content_md && <details><summary>Xem nội dung</summary><MarkdownView markdown={material.content_md} /></details>}</td>
              <td><StatusBadge label={materialLabels[material.type]} tone="info" /></td>
              <td>{material.due_date ? localDate(material.due_date) : '—'}</td>
              <td><div className="portal-actions">
                {url && <a className="portal-text-link" href={url} download={url.startsWith('/uploads/') || undefined} target="_blank" rel="noreferrer"><Download size={16} /> Tải tệp</a>}
                <button className="portal-btn portal-btn-danger" type="button" onClick={() => { setError(''); setDeleting(material); }}>Xóa</button>
              </div></td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </section>
    {deleting && <Modal open onOpenChange={(open) => { if (!open && !pending) setDeleting(null); }} title="Xóa tài liệu" description={deleting.title}>
      <p>Tài liệu sẽ biến mất khỏi danh sách lớp.</p>
      {error && <p role="alert" className="portal-form-error">{error}</p>}
      <div className="portal-form-actions"><button type="button" className="portal-btn portal-btn-ghost" disabled={pending} onClick={() => setDeleting(null)}>Hủy</button>
        <button type="button" className="portal-btn portal-btn-danger" disabled={pending} onClick={() => void remove()}>{pending ? 'Đang xóa…' : 'Xóa tài liệu'}</button></div>
    </Modal>}
  </>;
}

const skills = [['listening', 'Nghe'], ['reading', 'Đọc'], ['speaking', 'Nói'], ['writing', 'Viết']] as const;
const periods = ['Tháng 1', 'Giữa kỳ', 'Cuối kỳ'] as const;
type Skill = (typeof skills)[number][0];
type ReportDraft = {
  absent: string; homework: string; general: string; next: string;
  skills: Record<Skill, { score: string; note: string }>;
};

function Reports({ data, notify, onSave }: { data: Detail; notify: Notify; onSave: (report: ProgressReport) => void }) {
  const [studentId, setStudentId] = useState(data.students[0]?.student_id ?? '');
  const [period, setPeriod] = useState<string>(periods[0]);
  const student = data.students.find(({ student_id }) => student_id === studentId);
  const existing = data.progress_reports.find((report) => report.student_id === studentId && report.period_label === period);
  const periodOptions = [...new Set<string>([...periods, ...data.progress_reports.filter((report) => report.student_id === studentId).map(({ period_label }) => period_label)])];
  if (!data.students.length) return <EmptyState title="Lớp chưa có học viên để lập báo cáo" />;

  return <>
    <div className="portal-form portal-form-grid no-print">
      <div className="portal-field"><label htmlFor="report-student">Học viên</label><select id="report-student" value={studentId} onChange={(event) => { setStudentId(event.target.value); setPeriod(periods[0]); }}>
        {data.students.map((member) => <option value={member.student_id} key={member.student_id}>{member.full_name}</option>)}</select></div>
      <div className="portal-field"><label htmlFor="report-period">Kỳ báo cáo</label><select id="report-period" value={period} onChange={(event) => setPeriod(event.target.value)}>
        {periodOptions.map((label) => <option key={label}>{label}</option>)}</select></div>
    </div>
    {student && <ReportEditor key={`${studentId}/${period}`} item={data.class} student={student} period={period} existing={existing}
      trackedAbsences={data.attendance_sessions.filter((session) => session.records.some((record) => record.student_id === studentId && record.status === 'ABSENT')).length}
      notify={notify} onSave={onSave} />}
  </>;
}

function ReportEditor({ item, student, period, existing, trackedAbsences, notify, onSave }: {
  item: Detail['class']; student: RosterMember; period: string; existing?: ProgressReport; trackedAbsences: number;
  notify: Notify; onSave: (report: ProgressReport) => void;
}) {
  const [draft, setDraft] = useState<ReportDraft>(() => {
    function skill(key: Skill) {
      return { score: String(existing?.[`${key}_score`] ?? ''), note: existing?.[`${key}_note`] ?? '' };
    }
    return {
      absent: String(existing?.absent_count ?? trackedAbsences),
      homework: existing?.homework_completion == null ? '' : String(Math.round(existing.homework_completion * 10000) / 100),
      general: existing?.general_comment ?? '', next: existing?.next_month_plan ?? '',
      skills: { listening: skill('listening'), reading: skill('reading'), speaking: skill('speaking'), writing: skill('writing') },
    };
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  function changeSkill(key: Skill, field: 'score' | 'note', value: string) {
    setDraft((previous) => ({ ...previous, skills: { ...previous.skills, [key]: { ...previous.skills[key], [field]: value } } }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true); setError('');
    const fields: Record<string, unknown> = {
      class_id: item.id, student_id: student.student_id, period_label: period, absent_count: Number(draft.absent),
      homework_completion: draft.homework === '' ? null : Number(draft.homework) / 100,
      general_comment: draft.general, next_month_plan: draft.next,
    };
    for (const [key] of skills) {
      fields[`${key}_score`] = draft.skills[key].score === '' ? null : Number(draft.skills[key].score);
      fields[`${key}_note`] = draft.skills[key].note;
    }
    try {
      const result = await requestJson<{ progress_report: ProgressReport }>('/api/teacher/reports', writeJson('PUT', fields));
      onSave(result.progress_report); notify('Đã lưu báo cáo học tập.');
    } catch (reason) { setError(errorText(reason)); }
    finally { setPending(false); }
  }

  return <>
    <form className="portal-form portal-section no-print" onSubmit={save}>
      <div className="portal-form-grid">
        <div className="portal-field"><label htmlFor="report-absent">Số buổi vắng</label><input id="report-absent" type="number" min={0} max={10000} step={1} required value={draft.absent} onChange={(event) => setDraft({ ...draft, absent: event.target.value })} /></div>
        <div className="portal-field"><label htmlFor="report-homework">Hoàn thành BTVN (%)</label><input id="report-homework" type="number" min={0} max={100} step="any" value={draft.homework} onChange={(event) => setDraft({ ...draft, homework: event.target.value })} /></div>
        {skills.map(([key, name]) => <fieldset className="portal-field" key={key}>
          <legend><strong>{name}</strong></legend>
          <label htmlFor={`report-${key}-score`}>Điểm {name.toLowerCase()} (0–10)</label><input id={`report-${key}-score`} type="number" min={0} max={10} step="any" value={draft.skills[key].score} onChange={(event) => changeSkill(key, 'score', event.target.value)} />
          <label htmlFor={`report-${key}-note`}>Nhận xét {name.toLowerCase()}</label><textarea id={`report-${key}-note`} rows={3} maxLength={10000} value={draft.skills[key].note} onChange={(event) => changeSkill(key, 'note', event.target.value)} />
        </fieldset>)}
        <div className="portal-field"><label htmlFor="report-general">Đánh giá chung</label><textarea id="report-general" rows={3} maxLength={10000} value={draft.general} onChange={(event) => setDraft({ ...draft, general: event.target.value })} /></div>
        <div className="portal-field"><label htmlFor="report-plan">Đề xuất tháng tới</label><textarea id="report-plan" rows={3} maxLength={10000} value={draft.next} onChange={(event) => setDraft({ ...draft, next: event.target.value })} /></div>
      </div>
      {error && <p role="alert" className="portal-form-error">{error}</p>}
      <div className="portal-form-actions">
        <button type="button" className="portal-btn portal-btn-ghost" onClick={(event) => { if (event.currentTarget.form?.reportValidity()) window.print(); }}>
          <Printer size={17} /> In / Xuất PDF Phiếu kết quả
        </button>
        <button type="submit" className="portal-btn portal-btn-primary" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu báo cáo'}</button>
      </div>
    </form>
    <article className="progress-report-sheet" aria-label="Phiếu kết quả học tập">
      <header style={{ borderBottom: '2px solid var(--primary)', paddingBottom: '12px', marginBottom: '14px' }}>
        <p className="portal-brand"><img src="/assets/logo.avif" alt="" /> ZLAB</p>
        <h2 className="portal-mark" style={{ fontSize: '1.45rem', letterSpacing: 0 }}>STUDENT PROGRESS REPORT</h2>
        <p>{item.course_title} · <span className="portal-mark">{item.code}</span> · {period}</p>
      </header>
      <div className="portal-form-grid">
        <div><p><strong>Họ và tên học viên:</strong> {student.full_name}</p><p><strong>Giáo viên:</strong> {item.teacher_name}</p></div>
        <div><p><strong>Chuyên cần:</strong> Vắng {draft.absent || '0'} buổi</p><p><strong>Hoàn thành BTVN:</strong> {draft.homework === '' ? '—' : `${draft.homework}%`}</p></div>
      </div>
      <section className="portal-section" aria-label="Kết quả bốn kỹ năng"><div className="portal-form-grid">
        {skills.map(([key, name]) => <div key={key} style={{ borderTop: '1px solid var(--border)', paddingTop: '8px', breakInside: 'avoid' }}>
          <h3><strong>Nội dung kỹ năng {name.toLowerCase()}</strong></h3>
          <p>Kỹ năng làm bài: <span className="portal-mark">{draft.skills[key].score === '' ? '—' : `${draft.skills[key].score}/10`}</span></p>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{draft.skills[key].note || '—'}</p>
        </div>)}
      </div></section>
      <section className="portal-section portal-form-grid" aria-label="Đánh giá và đề xuất">
        <div><h3><strong>Đánh giá chung</strong></h3><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{draft.general || '—'}</p></div>
        <div><h3><strong>Đề xuất tháng tới</strong></h3><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{draft.next || '—'}</p></div>
      </section>
      <p className="portal-muted">Thang điểm đánh giá: 0–10 cho mỗi kỹ năng.</p>
    </article>
  </>;
}
