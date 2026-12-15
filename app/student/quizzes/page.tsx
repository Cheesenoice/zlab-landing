'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, ClipboardList, Clock3 } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { localDate } from '@/lib/public/shared';
import type { Quiz, QuizAttempt, SessionUser } from '@/lib/types/zlab';

type QuizRow = Omit<Quiz, 'is_sample'> & { is_sample: number | boolean; question_count: number };
type Attempt = Pick<QuizAttempt, 'id' | 'quiz_id' | 'score' | 'max_score' | 'submitted_at' | 'teacher_feedback'> & { quiz_title: string };
const tabs = [['class', 'Đề của lớp'], ['sample', 'Đề mẫu luyện tập'], ['history', 'Lịch sử làm bài']] as const;

export default function StudentQuizzesPage() {
  return <Suspense fallback={<main className="portal-main"><p role="status">Đang tải kho đề…</p></main>}><StudentQuizzes /></Suspense>;
}

function StudentQuizzes() {
  const search = useSearchParams();
  const tab = tabs.find(([key]) => key === search.get('tab'))?.[0] ?? 'class';
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<{ quizzes: QuizRow[]; attempts: Attempt[] } | null>(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: 'no-store' } as const;
    void Promise.all([fetch('/api/auth/me', options), fetch('/api/student/quizzes', options)]).then(async ([auth, response]) => {
      if (!auth.ok || !response.ok) throw new Error();
      const [identity, result] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, { quizzes: QuizRow[]; attempts: Attempt[] }];
      if (!controller.signal.aborted) { setUser(identity.user); setData(result); }
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [reload]);

  const rows = data?.quizzes.filter((quiz) => Boolean(quiz.is_sample) === (tab === 'sample')) ?? [];
  const completed = new Map<string, Attempt>();
  for (const attempt of data?.attempts ?? []) {
    if (attempt.submitted_at && !completed.has(attempt.quiz_id)) completed.set(attempt.quiz_id, attempt);
  }

  const content = <>
    <PageHeader title="Làm bài & kho đề" description="Làm đề giáo viên giao, luyện với đề mẫu và xem lại kết quả đã nộp." />
    <nav className="portal-tabs portal-filter-row" aria-label="Mục kho đề">
      {tabs.map(([key, label]) => <Link key={key} href={key === 'class' ? '/student/quizzes' : `/student/quizzes?tab=${key}`}
        aria-current={tab === key ? 'page' : undefined} scroll={false}>{label}</Link>)}
    </nav>
    {error ? <EmptyState title="Chưa tải được kho đề" action={<button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !data ? <p role="status" className="portal-muted">Đang tải kho đề…</p>
      : tab === 'history' ? data.attempts.length ? <div className="portal-table-wrap" role="region" tabIndex={0} aria-label="Lịch sử làm bài">
        <table className="portal-table"><thead><tr><th scope="col">Đề</th><th scope="col">Điểm</th><th scope="col">Ngày nộp</th><th scope="col">Nhận xét giáo viên</th><th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.attempts.map((attempt) => <tr key={attempt.id}>
            <td><strong>{attempt.quiz_title}</strong></td>
            <td className="portal-mark">{attempt.score !== null && attempt.max_score !== null ? `${attempt.score} / ${attempt.max_score}` : '—'}</td>
            <td>{attempt.submitted_at ? <time dateTime={attempt.submitted_at}>{localDate(attempt.submitted_at)}</time> : 'Chưa nộp'}</td>
            <td style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{attempt.teacher_feedback || '—'}</td>
            <td>{attempt.submitted_at ? <Link className="portal-text-link" href={`/student/quizzes/${encodeURIComponent(attempt.quiz_id)}?review=1&attemptId=${encodeURIComponent(attempt.id)}`}>Xem kết quả <ArrowUpRight size={15} /></Link>
              : data.quizzes.some(({ id }) => id === attempt.quiz_id) ? <Link className="portal-text-link" href={`/student/quizzes/${encodeURIComponent(attempt.quiz_id)}`}>Mở đề <ArrowUpRight size={15} /></Link> : '—'}</td>
          </tr>)}</tbody>
        </table>
      </div> : <EmptyState title="Chưa có lịch sử làm bài" description="Các bài bạn nộp sẽ xuất hiện ở đây." />
      : !rows.length ? <EmptyState title={tab === 'sample' ? 'Chưa có đề mẫu' : 'Chưa có đề của lớp'} />
      : <div className="portal-test-grid">{rows.map((quiz) => {
        const attempt = completed.get(quiz.id);
        return <article className="portal-card portal-test-card" key={quiz.id}>
          <ClipboardList size={23} className="portal-test-icon" aria-hidden="true" />
          <p className="portal-article-category">{quiz.subject} · {quiz.category}</p>
          <h2>{quiz.title}</h2>
          {quiz.description && <p className="portal-muted">{quiz.description}</p>}
          <p className="portal-test-facts"><span className="portal-mark">{quiz.question_count} câu</span><span><Clock3 size={16} /> <span className="portal-mark">{quiz.duration_minutes}</span> phút</span></p>
          {attempt && <StatusBadge label="Đã nộp bài" tone="positive" />}
          <div className="portal-actions">
            <Link className="portal-btn portal-btn-primary" href={`/student/quizzes/${encodeURIComponent(quiz.id)}`}>{attempt ? 'Làm lại' : 'Mở đề'} <ArrowUpRight size={16} /></Link>
            {attempt && <Link className="portal-btn portal-btn-ghost" href={`/student/quizzes/${encodeURIComponent(quiz.id)}?review=1&attemptId=${encodeURIComponent(attempt.id)}`}>Xem kết quả</Link>}
          </div>
        </article>;
      })}</div>}
  </>;
  return user ? <PortalShell user={user} section="STUDENT">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
