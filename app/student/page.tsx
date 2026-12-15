'use client';

import Link from 'next/link';
import { ArrowUpRight, BookOpen, ClipboardList, GraduationCap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatStrip } from '@/components/portal/StatStrip';
import { localDate } from '@/lib/public/shared';
import type { ClassItem, Material, QuizAttempt, SessionUser } from '@/lib/types/zlab';

type RecentMaterial = Pick<Material, 'id' | 'title' | 'type' | 'due_date'> & { class_name: string };
type Attempt = Pick<QuizAttempt, 'id' | 'quiz_id' | 'score' | 'max_score' | 'submitted_at'> & { quiz_title: string };
type Dashboard = {
  classes: Pick<ClassItem, 'id' | 'name' | 'status' | 'schedule_text'>[];
  attendance_summary: { present: number; late: number; absent: number; excused: number };
  recent_materials: RecentMaterial[];
  recent_homework: RecentMaterial[];
  recent_quiz_attempts: Attempt[];
  pending_quizzes: { id: string; title: string; duration_minutes: number }[];
};

export default function StudentDashboard() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: 'no-store' } as const;
    void Promise.all([fetch('/api/auth/me', options), fetch('/api/student/dashboard', options)]).then(async ([auth, response]) => {
      if (!auth.ok || !response.ok) throw new Error();
      const [identity, data] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, Dashboard];
      if (!controller.signal.aborted) { setUser(identity.user); setDashboard(data); }
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [reload]);

  const attendance = dashboard?.attendance_summary;
  const counted = attendance ? attendance.present + attendance.late + attendance.absent : 0;
  const rate = attendance && counted ? Math.round(100 * (attendance.present + attendance.late) / counted) : null;
  const scores = dashboard?.recent_quiz_attempts.flatMap(({ score, max_score, submitted_at }) =>
    submitted_at && score !== null && max_score !== null && max_score > 0 ? [score / max_score] : [],
  ) ?? [];
  const average = scores.length ? (10 * scores.reduce((total, score) => total + score, 0) / scores.length).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) : null;
  const recentMaterials = dashboard ? [...dashboard.recent_homework,
    ...dashboard.recent_materials.filter((material) => !dashboard.recent_homework.some(({ id }) => id === material.id))].slice(0, 5) : [];

  const content = <>
    <PageHeader title="Góc học viên" description={user ? `Chào ${user.full_name}. Xem lớp học, bài tập và kết quả gần đây của bạn.` : 'Xem lớp học, bài tập và kết quả gần đây.'}
      action={<Link href="/student/reports" className="portal-btn portal-btn-ghost">Báo cáo học tập <ArrowUpRight size={17} /></Link>} />
    {error ? <EmptyState title="Chưa tải được góc học viên" action={<button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !dashboard ? <p className="portal-muted" role="status">Đang tải dữ liệu học tập…</p>
      : <>
        <StatStrip stats={[
          { label: 'Lớp đang học', value: dashboard.classes.filter(({ status }) => status === 'ONGOING').length },
          { label: 'Tỉ lệ chuyên cần', value: rate === null ? '—' : `${rate}%`, detail: 'Tính cả đi muộn, không tính vắng có phép' },
          { label: 'Điểm trung bình', value: average === null ? '—' : `${average} / 10`, detail: 'Theo các bài đã chấm gần đây' },
          { label: 'Bài tập & đề mới', value: dashboard.recent_homework.length + dashboard.pending_quizzes.length, detail: 'Bài tập gần đây và đề lớp chưa nộp' },
        ]} />
        <div className="portal-test-grid">
          <section className="portal-card portal-test-card">
            <BookOpen size={23} className="portal-test-icon" aria-hidden="true" />
            <h2>Tài liệu & bài tập gần đây</h2>
            {recentMaterials.length ? <ul className="portal-detail-list">{recentMaterials.map((item) => <li key={item.id}><div>
              <Link className="portal-text-link" href={`/student/classes#tai-lieu-${encodeURIComponent(item.id)}`}>{item.title}</Link>
              <p className="portal-muted">{item.class_name}{item.due_date ? ` · Hạn ${localDate(item.due_date)}` : ''}</p>
            </div></li>)}</ul> : <p className="portal-muted">Chưa có tài liệu hoặc bài tập mới.</p>}
            <Link href="/student/classes" className="portal-text-link">Xem lớp & tài liệu <ArrowUpRight size={15} /></Link>
          </section>
          <section className="portal-card portal-test-card">
            <ClipboardList size={23} className="portal-test-icon" aria-hidden="true" />
            <h2>Đề đang chờ bạn</h2>
            {dashboard.pending_quizzes.length ? <ul className="portal-detail-list">{dashboard.pending_quizzes.slice(0, 5).map((quiz) => <li key={quiz.id}><div>
              <Link className="portal-text-link" href={`/student/quizzes/${encodeURIComponent(quiz.id)}`}>{quiz.title}</Link>
              <p className="portal-muted"><span className="portal-mark">{quiz.duration_minutes}</span> phút</p>
            </div></li>)}</ul> : <p className="portal-muted">Chưa có đề lớp cần làm.</p>}
            <Link href="/student/quizzes" className="portal-text-link">Mở kho đề <ArrowUpRight size={15} /></Link>
          </section>
          <section className="portal-card portal-test-card">
            <GraduationCap size={23} className="portal-test-icon" aria-hidden="true" />
            <h2>Kết quả làm bài gần đây</h2>
            {dashboard.recent_quiz_attempts.length ? <ul className="portal-detail-list">{dashboard.recent_quiz_attempts.slice(0, 5).map((attempt) => <li key={attempt.id}><div>
              <Link className="portal-text-link" href={`/student/quizzes/${encodeURIComponent(attempt.quiz_id)}${attempt.submitted_at ? `?review=1&attemptId=${encodeURIComponent(attempt.id)}` : ''}`}>{attempt.quiz_title}</Link>
              <p className="portal-muted"><span className="portal-mark">{attempt.score !== null && attempt.max_score !== null ? `${attempt.score} / ${attempt.max_score}` : 'Chưa có điểm'}</span>{attempt.submitted_at ? ` · ${localDate(attempt.submitted_at)}` : ''}</p>
            </div></li>)}</ul> : <p className="portal-muted">Kết quả sẽ xuất hiện sau khi bạn nộp bài.</p>}
            <Link href="/student/quizzes?tab=history" className="portal-text-link">Xem lịch sử làm bài <ArrowUpRight size={15} /></Link>
          </section>
        </div>
      </>}
  </>;
  return user ? <PortalShell user={user} section="STUDENT">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
