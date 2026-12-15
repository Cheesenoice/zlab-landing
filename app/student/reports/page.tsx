'use client';

import { Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { localDate } from '@/lib/public/shared';
import type { AttendanceRecord, ProgressReport, SessionUser } from '@/lib/types/zlab';

type Attendance = Pick<AttendanceRecord, 'id' | 'status' | 'note'> & {
  class_id: string; class_name: string; session_date: string; session_number: number; topic: string | null;
};
type Report = ProgressReport & { class_name: string; teacher_name: string };
type Reports = { attendance_records: Attendance[]; progress_reports: Report[] };
const skills = [['listening', 'Nghe'], ['reading', 'Đọc'], ['speaking', 'Nói'], ['writing', 'Viết']] as const;

export default function StudentReports() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<Reports | null>(null);
  const [classId, setClassId] = useState('');
  const [reportId, setReportId] = useState('');
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: 'no-store' } as const;
    void Promise.all([fetch('/api/auth/me', options), fetch('/api/student/reports', options)]).then(async ([auth, response]) => {
      if (!auth.ok || !response.ok) throw new Error();
      const [identity, result] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, Reports];
      if (!controller.signal.aborted) { setUser(identity.user); setData(result); }
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [reload]);

  const classes = new Map([...(data?.attendance_records ?? []), ...(data?.progress_reports ?? [])]
    .map((row) => [row.class_id, row.class_name] as const));
  const attendance = data?.attendance_records.filter((row) => !classId || row.class_id === classId) ?? [];
  const reports = data?.progress_reports.filter((row) => !classId || row.class_id === classId) ?? [];
  const report = reports.find(({ id }) => id === reportId) ?? reports[0];

  const content = <>
    <div className="no-print"><PageHeader title="Điểm danh & báo cáo" description="Xem lịch sử chuyên cần và nhận xét của giáo viên theo từng kỳ." /></div>
    {error ? <EmptyState title="Chưa tải được báo cáo" action={<button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !data ? <p role="status" className="portal-muted">Đang tải báo cáo…</p>
      : <>
        {classes.size > 1 && <div className="portal-filter-row no-print"><div className="portal-field">
          <label htmlFor="report-class-filter">Lọc theo lớp</label><select id="report-class-filter" value={classId}
            onChange={(event) => { setClassId(event.target.value); setReportId(''); }}>
            <option value="">Tất cả lớp</option>{Array.from(classes, ([id, name]) => <option value={id} key={id}>{name}</option>)}
          </select>
        </div></div>}
        <section className="portal-section no-print" aria-labelledby="student-attendance">
          <div className="portal-section-header"><h2 id="student-attendance">Lịch sử điểm danh</h2></div>
          {!attendance.length ? <EmptyState title="Chưa có thông tin điểm danh" />
            : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Lịch sử điểm danh">
              <table className="portal-table"><thead><tr><th scope="col">Ngày học</th><th scope="col">Lớp và buổi</th><th scope="col">Chủ đề</th><th scope="col">Trạng thái</th><th scope="col">Ghi chú</th></tr></thead>
                <tbody>{attendance.map((row) => <tr key={row.id}>
                  <td><time dateTime={row.session_date}>{localDate(row.session_date)}</time></td>
                  <td>{row.class_name}<small>Buổi <span className="portal-mark">{row.session_number}</span></small></td>
                  <td>{row.topic || '—'}</td><td><StatusBadge status={row.status} /></td>
                  <td style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{row.note || '—'}</td>
                </tr>)}</tbody>
              </table>
            </div>}
        </section>
        <section className="portal-section" aria-labelledby="student-progress">
          <div className="no-print">
            <div className="portal-section-header"><h2 id="student-progress">Báo cáo học tập</h2>
              {report && <button type="button" className="portal-btn portal-btn-primary" onClick={() => window.print()}><Printer size={17} /> In / Lưu PDF</button>}
            </div>
            {report ? <div className="portal-field">
              <label htmlFor="student-progress-period">Chọn kỳ báo cáo</label>
              <select id="student-progress-period" value={report.id} onChange={(event) => setReportId(event.target.value)}>
                {reports.map((item) => <option key={item.id} value={item.id}>{item.period_label} · {item.class_name}</option>)}
              </select>
            </div> : <EmptyState title="Chưa có báo cáo học tập" description="Báo cáo sẽ xuất hiện sau khi giáo viên lưu nhận xét." />}
          </div>
          {report && <ProgressSheet report={report} studentName={user?.full_name ?? ''} />}
        </section>
      </>}
  </>;
  return user ? <PortalShell user={user} section="STUDENT">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}

function ProgressSheet({ report, studentName }: { report: Report; studentName: string }) {
  return <article className="progress-report-sheet" aria-label="Phiếu kết quả học tập">
    <header style={{ borderBottom: '2px solid var(--primary)', paddingBottom: 12, marginBottom: 14 }}>
      <p className="portal-brand"><img src="/assets/logo.avif" alt="" /> ZLAB</p>
      <h2 className="portal-mark" style={{ fontSize: '1.45rem', letterSpacing: 0 }}>STUDENT PROGRESS REPORT</h2>
      <p>{report.class_name} · {report.period_label}</p>
    </header>
    <div className="portal-form-grid">
      <div><p><strong>Họ và tên học viên:</strong> {studentName}</p><p><strong>Giáo viên:</strong> {report.teacher_name}</p></div>
      <div><p><strong>Chuyên cần:</strong> Vắng <span className="portal-mark">{report.absent_count}</span> buổi</p>
        <p><strong>Hoàn thành BTVN:</strong> <span className="portal-mark">{report.homework_completion === null ? '—' : `${(report.homework_completion * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`}</span></p></div>
    </div>
    <section className="portal-section" aria-label="Kết quả bốn kỹ năng"><div className="portal-form-grid">
      {skills.map(([key, label]) => {
        const score = report[`${key}_score`];
        const note = report[`${key}_note`];
        return <div key={key} style={{ borderTop: '1px solid var(--border)', paddingTop: 8, breakInside: 'avoid' }}>
          <h3><strong>Nội dung kỹ năng {label.toLowerCase()}</strong></h3>
          <p>Điểm: <span className="portal-mark">{score === null ? '—' : `${score.toLocaleString('vi-VN')} / 10`}</span></p>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{note || '—'}</p>
        </div>;
      })}
    </div></section>
    <section className="portal-section portal-form-grid" aria-label="Nhận xét và đề xuất">
      <div><h3><strong>Nhận xét chung</strong></h3><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{report.general_comment || '—'}</p></div>
      <div><h3><strong>Đề xuất tháng tới</strong></h3><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{report.next_month_plan || '—'}</p></div>
    </section>
    <p className="portal-muted">Cập nhật ngày <time dateTime={report.updated_at}>{localDate(report.updated_at)}</time> · Thang điểm 0–10</p>
  </article>;
}
