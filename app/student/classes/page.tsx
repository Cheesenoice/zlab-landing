'use client';

import { CalendarDays, Clock3, Download, MapPin, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { MarkdownView } from '@/components/portal/MarkdownView';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { localDate } from '@/lib/public/shared';
import type { ClassItem, Material, SessionUser } from '@/lib/types/zlab';

type EnrolledClass = ClassItem & { course_title: string; teacher_name: string; materials: Material[] };
const labels: Record<Material['type'], string> = { LESSON: 'Bài học', THEORY: 'Lý thuyết', HOMEWORK: 'Bài tập', FILE: 'Tệp đính kèm' };

function safeFileUrl(value: string | null) {
  if (!value) return null;
  if (/^\/uploads\/[a-z0-9][a-z0-9_.-]*$/i.test(value)) return value;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : null;
  } catch { return null; }
}

export default function StudentClasses() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [classes, setClasses] = useState<EnrolledClass[] | null>(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: 'no-store' } as const;
    void Promise.all([fetch('/api/auth/me', options), fetch('/api/student/classes', options)]).then(async ([auth, response]) => {
      if (!auth.ok || !response.ok) throw new Error();
      const [identity, result] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, { classes: EnrolledClass[] }];
      if (!controller.signal.aborted) { setUser(identity.user); setClasses(result.classes); }
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (!classes) return;
    function focusMaterial() {
      const hash = window.location.hash.slice(1);
      if (!hash.startsWith('tai-lieu-')) return;
      let id: string;
      try { id = decodeURIComponent(hash); } catch { return; }
      const target = document.getElementById(id);
      if (!target) return;
      const details = target.closest('details');
      if (details) details.open = true;
      target.scrollIntoView({ block: 'start' });
      target.focus({ preventScroll: true });
    }
    focusMaterial();
    window.addEventListener('hashchange', focusMaterial);
    return () => window.removeEventListener('hashchange', focusMaterial);
  }, [classes]);

  const content = <>
    <PageHeader title="Lớp & tài liệu" description="Xem lịch học, thông tin lớp và tài liệu giáo viên đã gửi." />
    {error ? <EmptyState title="Chưa tải được lớp học" action={<button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !classes ? <p className="portal-muted" role="status">Đang tải lớp học…</p>
      : !classes.length ? <EmptyState title="Bạn chưa có lớp học" description="Lớp sẽ xuất hiện sau khi ZLAB ghi danh cho bạn." />
      : <div className="portal-section">{classes.map((item) => <article className="portal-card portal-section" key={item.id}>
        <div className="portal-section-header"><div>
          <p className="portal-mark">{item.code}</p><h2>{item.name}</h2><p className="portal-muted">{item.course_title}</p>
        </div><StatusBadge status={item.status} /></div>
        <ul className="portal-detail-list">
          <li><UserRound size={17} aria-hidden="true" /> {item.teacher_name}</li>
          <li><Clock3 size={17} aria-hidden="true" /> {item.schedule_text}</li>
          <li><CalendarDays size={17} aria-hidden="true" /> <time dateTime={item.start_date}>Khai giảng {localDate(item.start_date)}</time></li>
          <li><MapPin size={17} aria-hidden="true" /> {item.campus}</li>
        </ul>
        <details className="portal-section"><summary><strong>Tài liệu & bài tập ({item.materials.length})</strong></summary>
          {!item.materials.length ? <p className="portal-muted">Giáo viên chưa đăng tài liệu cho lớp.</p>
            : <ul className="portal-review-list">{item.materials.map((material) => {
              const link = safeFileUrl(material.file_url);
              return <li key={material.id} id={`tai-lieu-${material.id}`} tabIndex={-1}>
                <div className="portal-review-title"><h3>{material.title}</h3><StatusBadge label={labels[material.type]} tone={material.type === 'HOMEWORK' ? 'attention' : 'info'} /></div>
                {material.due_date && <p className="portal-muted">Hạn nộp <time dateTime={material.due_date}>{localDate(material.due_date)}</time></p>}
                {material.content_md && <MarkdownView markdown={material.content_md} />}
                {link && <a href={link} className="portal-text-link" download={link.startsWith('/uploads/') || undefined} target="_blank" rel="noreferrer"><Download size={16} /> Tải tệp</a>}
              </li>;
            })}</ul>}
        </details>
      </article>)}</div>}
  </>;
  return user ? <PortalShell user={user} section="STUDENT">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
