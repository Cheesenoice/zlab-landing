'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatStrip } from '@/components/portal/StatStrip';
import { StatusBadge } from '@/components/portal/StatusBadge';
import type { ClassItem, SessionUser } from '@/lib/types/zlab';

type TeachingClass = Pick<ClassItem, 'id' | 'code' | 'name' | 'schedule_text' | 'status'> & { enrolled_count: number };
type Detail = { students: { student_id: string }[]; attendance_sessions: { records: unknown[] }[]; materials: { type: string }[] };

export default function TeacherDashboard() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<{ classes: TeachingClass[]; students: number; sessions: number; assessments: number } | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function read<T>(url: string): Promise<T> {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error();
      return response.json() as Promise<T>;
    }
    void (async () => {
      try {
        const [identity, { classes }, { quizzes }] = await Promise.all([
          read<{ user: SessionUser }>('/api/auth/me'),
          read<{ classes: TeachingClass[] }>('/api/teacher/classes'),
          read<{ quizzes: unknown[] }>('/api/teacher/quizzes'),
        ]);
        setUser(identity.user);
        const details = await Promise.all(classes.map(({ id }) => read<Detail>(`/api/teacher/classes/${encodeURIComponent(id)}`)));
        setData({
          classes,
          students: new Set(details.flatMap((item) => item.students.map(({ student_id }) => student_id))).size,
          sessions: details.reduce((total, item) => total + item.attendance_sessions.filter(({ records }) => records.length > 0).length, 0),
          assessments: quizzes.length + details.reduce((total, item) => total + item.materials.filter(({ type }) => type === 'HOMEWORK').length, 0),
        });
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    })();
    return () => controller.abort();
  }, [retry]);

  const content = <>
    <PageHeader title="Tổng quan giảng dạy" description="Theo dõi các lớp, điểm danh và bài tập của bạn."
      action={<Link className="portal-btn portal-btn-primary" href="/teacher/quizzes">Kho đề & bài tập <ArrowUpRight size={17} /></Link>} />
    {error ? <EmptyState title="Chưa tải được tổng quan" action={<button className="portal-btn portal-btn-secondary" type="button" onClick={() => { setError(false); setRetry((n) => n + 1); }}>Tải lại</button>} />
      : !data ? <p className="portal-muted" role="status">Đang tải tổng quan…</p>
      : <>
        <StatStrip stats={[
          { label: 'Lớp phụ trách', value: data.classes.length },
          { label: 'Tổng học viên', value: data.students, detail: 'Mỗi học viên tính một lần' },
          { label: 'Buổi đã điểm danh', value: data.sessions },
          { label: 'Đề thi & bài tập', value: data.assessments },
        ]} />
        <section className="portal-section" aria-labelledby="teacher-assigned">
          <div className="portal-section-header"><h2 id="teacher-assigned">Lớp phụ trách</h2><Link className="portal-text-link" href="/teacher/classes">Xem tất cả lớp <ArrowUpRight size={16} /></Link></div>
          {data.classes.length ? <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Lớp phụ trách">
            <table className="portal-table"><thead><tr><th scope="col">Lớp</th><th scope="col">Lịch học</th><th scope="col">Sĩ số</th><th scope="col">Trạng thái</th></tr></thead>
              <tbody>{data.classes.slice(0, 8).map((item) => <tr key={item.id}>
                <td><Link className="portal-text-link" href={`/teacher/classes/${encodeURIComponent(item.id)}`}>{item.name}<ArrowUpRight size={15} /></Link><small className="portal-mark">{item.code}</small></td>
                <td>{item.schedule_text}</td><td className="portal-mark">{item.enrolled_count}</td><td><StatusBadge status={item.status} /></td>
              </tr>)}</tbody>
            </table>
          </div> : <EmptyState title="Chưa có lớp phụ trách" description="Các lớp được phân công sẽ xuất hiện ở đây." />}
        </section>
      </>}
  </>;
  return user ? <PortalShell user={user} section="TEACHER">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
