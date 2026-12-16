'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { usePortalUser } from '@/components/portal/PortalUserContext';
import { PracticeRunner, type PracticeQuestion, type PracticeQuiz, type PracticeResult, type PracticeReviewQuestion } from '@/components/practice/PracticeRunner';
import type { QuizAttempt } from '@/lib/types/zlab';

type QuizData = { quiz: PracticeQuiz; questions: PracticeQuestion[]; has_submitted: boolean };
type ReviewData = {
  quiz: PracticeQuiz & { audio_script?: string | null };
  questions: PracticeReviewQuestion[];
  band_score?: PracticeResult['band_score'];
  vocabulary?: PracticeResult['vocabulary'];
  latest_attempt: Omit<QuizAttempt, 'answers_json'>;
};
const library = '/student/quizzes';

function loadErrorMessage(status: number) {
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn chưa có quyền mở đề hoặc xem bài nộp này.';
  if (status === 404) return 'Không tìm thấy đề hoặc bài nộp.';
  return 'Chưa thể tải dữ liệu. Vui lòng thử lại.';
}

export default function StudentQuizPage() {
  return <Suspense fallback={<p role="status">Đang tải đề…</p>}><QuizRoute /></Suspense>;
}

function QuizRoute() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const reviewing = params.get('review') === '1';
  const attemptId = reviewing ? params.get('attemptId') : null;
  return <QuizWorkspace key={JSON.stringify([id, reviewing, attemptId])} id={id} reviewing={reviewing} attemptId={attemptId} />;
}

function QuizWorkspace({ id, reviewing, attemptId }: { id: string; reviewing: boolean; attemptId: string | null }) {
  const user = usePortalUser();
  const [data, setData] = useState<QuizData | ReviewData>();
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const takeUrl = `${library}/${encodeURIComponent(id)}`;

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    if (reviewing) query.set('review', '1');
    if (attemptId !== null) query.set('attemptId', attemptId);
    const api = `/api/student/quizzes/${encodeURIComponent(id)}`;
    void fetch(query.size ? `${api}?${query}` : api, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error(loadErrorMessage(response.status));
        const next = await response.json() as QuizData | ReviewData;
        if (!controller.signal.aborted) setData(next);
      }).catch((reason: unknown) => {
        if (!controller.signal.aborted) setLoadError(reason instanceof Error ? reason.message : loadErrorMessage(500));
      });
    return () => controller.abort();
  }, [id, attemptId, reload, reviewing]);

  let result: PracticeResult | undefined;
  if (data && 'latest_attempt' in data) {
    const attempt = data.latest_attempt;
    result = {
      attemptId: attempt.id, score: attempt.score, maxScore: attempt.max_score, review: data.questions,
      teacher_feedback: attempt.teacher_feedback, grading_status: attempt.grading_status,
      word_count: attempt.word_count, rubric_json: attempt.rubric_json, writing_text: attempt.writing_text,
      audio_script: data.quiz.audio_script, band_score: data.band_score, vocabulary: data.vocabulary,
    };
  }

  return <>
    {(!data || (!data.questions.length && !result)) && <Link className="portal-text-link practice-back" href={library}><ArrowLeft size={16} aria-hidden="true" /> Luyện đề IELTS</Link>}
    {loadError ? <EmptyState title="Chưa tải được đề" description={loadError} action={
      <button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setLoadError(''); setReload((value) => value + 1); }}>Tải lại</button>
    } /> : !data ? <p role="status">Đang tải đề…</p> : !data.questions.length && !result ? <EmptyState title="Đề này chưa có câu hỏi" />
      : <PracticeRunner quiz={data.quiz} questions={data.questions} draftOwner={user.id} initialResult={result}
        backHref={library} backLabel="Luyện đề IELTS" retryUrl={reviewing ? takeUrl : undefined}
        latestReviewUrl={'has_submitted' in data && data.has_submitted ? `${takeUrl}?review=1` : undefined} />}
  </>;
}
