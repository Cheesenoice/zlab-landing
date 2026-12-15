'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatStrip } from '@/components/portal/StatStrip';
import { localDate } from '@/lib/public/shared';
import type { ClassItem, SessionUser } from '@/lib/types/zlab';

type Overview = {
  active_students: number;
  teachers: number;
  open_seats: number;
  published_posts: number;
  recent_quiz_attempts_count: number;
  recent_quiz_attempts: {
    id: string; student_name: string; quiz_title: string;
    score: number | null; max_score: number | null; submitted_at: string;
  }[];
};

const links = [
  ['/admin/users', 'Quản lý tài khoản'],
  ['/admin/classes', 'Quản lý khóa & lớp học'],
  ['/admin/posts', 'Quản lý bài viết'],
  ['/admin/cms', 'Cài đặt trang chủ'],
] as const;

export default function AdminPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<Overview | null>(null);
  const [openClasses, setOpenClasses] = useState(0);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const read = async <T,>(url: string): Promise<T> => {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error();
      return response.json() as Promise<T>;
    };
    void read<{ user: SessionUser }>('/api/auth/me').then((value) => setUser(value.user)).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    void Promise.all([
      read<Overview>('/api/admin/overview'),
      read<{ classes: Pick<ClassItem, 'status'>[] }>('/api/admin/classes'),
    ]).then(([overview, { classes }]) => {
      setData(overview);
      setOpenClasses(classes.filter(({ status }) => status === 'OPEN' || status === 'ONGOING').length);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [reload]);

  const content = <>
    <PageHeader title="Tổng quan" description="Theo dõi tình hình lớp học, nội dung đã đăng và lượt làm đề tại ZLAB." />
    {error ? <EmptyState title="Chưa tải được dữ liệu" description="Kiểm tra phiên đăng nhập hoặc thử tải lại."
      action={<button className="portal-btn portal-btn-secondary" type="button" onClick={() => { setError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !data ? <p role="status" className="portal-muted">Đang tải tổng quan…</p> : <>
        <StatStrip stats={[
          { label: 'Học viên hoạt động', value: data.active_students },
          { label: 'Giáo viên', value: data.teachers, detail: 'Đang hoạt động' },
          { label: 'Lớp đang mở/học', value: openClasses },
          { label: 'Chỗ còn trống', value: data.open_seats, detail: 'Trong các lớp đang tuyển sinh' },
          { label: 'Bài viết đã đăng', value: data.published_posts },
          { label: 'Lượt làm đề', value: data.recent_quiz_attempts_count, detail: '7 ngày qua' },
        ]} />
        <section className="portal-section" aria-labelledby="quick-actions">
          <div className="portal-section-header"><h2 id="quick-actions">Thao tác nhanh</h2></div>
          <div className="portal-actions">{links.map(([href, label]) => <Link key={href} href={href} className="portal-button portal-button-quiet">{label}<ArrowUpRight size={16} /></Link>)}</div>
        </section>
        <section className="portal-section" aria-labelledby="recent-attempts">
          <div className="portal-section-header"><h2 id="recent-attempts">Lượt làm đề gần đây</h2></div>
          {data.recent_quiz_attempts.length ? <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Lượt làm đề gần đây">
            <table className="portal-table"><thead><tr><th scope="col">Học viên</th><th scope="col">Đề</th><th scope="col">Điểm</th><th scope="col">Ngày nộp</th></tr></thead>
              <tbody>{data.recent_quiz_attempts.map((attempt) => <tr key={attempt.id}>
                <td>{attempt.student_name}</td><td>{attempt.quiz_title}</td>
                <td className="portal-mark">{attempt.score === null || attempt.max_score === null ? '—' : `${attempt.score} / ${attempt.max_score}`}</td>
                <td><time dateTime={attempt.submitted_at}>{localDate(attempt.submitted_at)}</time></td>
              </tr>)}</tbody>
            </table>
          </div> : <EmptyState title="Chưa có lượt nộp bài trong 7 ngày qua" />}
        </section>
      </>}
  </>;
  return user ? <PortalShell user={user} section="ADMIN">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
