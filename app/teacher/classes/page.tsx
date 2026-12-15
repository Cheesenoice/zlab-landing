'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import type { ClassItem, SessionUser } from '@/lib/types/zlab';

type TeachingClass = ClassItem & { course_title: string; enrolled_count: number };

export default function TeacherClasses() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [classes, setClasses] = useState<TeachingClass[] | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: 'no-store' } as const;
    void Promise.all([fetch('/api/auth/me', options), fetch('/api/teacher/classes', options)]).then(async ([auth, response]) => {
      if (!auth.ok || !response.ok) throw new Error();
      const [identity, data] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, { classes: TeachingClass[] }];
      setUser(identity.user); setClasses(data.classes);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [retry]);

  const content = <>
    <PageHeader title="Lớp phụ trách" description="Mở từng lớp để điểm danh, gửi tài liệu và lập báo cáo học tập." />
    {error ? <EmptyState title="Chưa tải được danh sách lớp" action={<button className="portal-btn portal-btn-secondary" type="button" onClick={() => { setError(false); setRetry((n) => n + 1); }}>Tải lại</button>} />
      : !classes ? <p className="portal-muted" role="status">Đang tải lớp học…</p>
      : !classes.length ? <EmptyState title="Chưa có lớp phụ trách" />
      : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Danh sách lớp phụ trách">
        <table className="portal-table">
          <thead><tr><th scope="col">Lớp</th><th scope="col">Khóa học</th><th scope="col">Lịch học & cơ sở</th><th scope="col">Sĩ số</th><th scope="col">Trạng thái</th><th scope="col">Không gian lớp</th></tr></thead>
          <tbody>{classes.map((item) => <tr key={item.id}>
            <td><strong>{item.name}</strong><small className="portal-mark">{item.code}</small></td><td>{item.course_title}</td>
            <td>{item.schedule_text}<small>{item.campus}</small></td><td className="portal-mark">{item.enrolled_count} / {item.max_students}</td>
            <td><StatusBadge status={item.status} /></td>
            <td><Link className="portal-text-link" href={`/teacher/classes/${encodeURIComponent(item.id)}`} aria-label={`Mở lớp ${item.name}`}>Mở lớp <ArrowUpRight size={16} /></Link></td>
          </tr>)}</tbody>
        </table>
      </div>}
  </>;
  return user ? <PortalShell user={user} section="TEACHER">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
