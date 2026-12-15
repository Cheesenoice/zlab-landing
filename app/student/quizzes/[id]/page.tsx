'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Clock3, RotateCcw } from 'lucide-react';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatStrip } from '@/components/portal/StatStrip';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { localDate } from '@/lib/public/shared';
import type { Quiz, QuizAttempt, SessionUser } from '@/lib/types/zlab';

type Question = { id: string; order_index: number; question_text: string; options: string[]; points: number };
type ReviewQuestion = Question & {
  answer: string | null; correct_option: string; explanation: string | null; is_correct: boolean; awarded_points: number;
};
type QuizHeader = Pick<Quiz, 'id' | 'title' | 'description' | 'duration_minutes'>;
type Attempt = Pick<QuizAttempt, 'id' | 'score' | 'max_score' | 'submitted_at' | 'teacher_feedback'>;
type Result = { attemptId: string | null; score: number | null; maxScore: number | null; review: ReviewQuestion[]; submittedAt?: string | null; feedback?: string | null };
type QuizData = { quiz: QuizHeader; questions: Question[]; has_submitted: boolean };
type ReviewData = { quiz: QuizHeader; questions: ReviewQuestion[]; latest_attempt: Attempt };

const library = '/student/quizzes';
function errorFor(status: number) {
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn chưa có quyền mở đề hoặc xem bài nộp này.';
  if (status === 404) return 'Không tìm thấy đề hoặc bài nộp.';
  return 'Chưa thể tải dữ liệu. Vui lòng thử lại.';
}

function optionText(option: string) { return option.replace(/^[A-H][.)]\s+/i, ''); }
function optionLabel(question: Question, key: string | null) {
  if (!key) return 'Chưa trả lời';
  const choice = question.options[key.charCodeAt(0) - 65];
  return choice ? `${key}. ${optionText(choice)}` : key;
}
function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2, '0')).join(':');
}

export default function StudentQuizPage() {
  return <Suspense fallback={<main className="portal-main"><p role="status">Đang tải đề…</p></main>}><QuizRoute /></Suspense>;
}

function QuizRoute() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const reviewing = params.get('review') === '1';
  const attemptId = reviewing ? params.get('attemptId') : null;
  return <QuizWorkspace key={JSON.stringify([id, reviewing, attemptId])} id={id} reviewing={reviewing} attemptId={attemptId} />;
}

function QuizWorkspace({ id, reviewing, attemptId }: { id: string; reviewing: boolean; attemptId: string | null }) {
  const api = `/api/student/quizzes/${encodeURIComponent(id)}`;
  const takeUrl = `${library}/${encodeURIComponent(id)}`;
  const [user, setUser] = useState<SessionUser | null>(null);
  const [quiz, setQuiz] = useState<QuizHeader | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const autoSubmitted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: 'no-store' } as const;
    const query = new URLSearchParams();
    if (reviewing) query.set('review', '1');
    if (attemptId !== null) query.set('attemptId', attemptId);
    void Promise.all([fetch('/api/auth/me', options), fetch(query.size ? `${api}?${query}` : api, options)]).then(async ([auth, response]) => {
      if (!auth.ok) throw new Error(errorFor(auth.status));
      const identity = await auth.json() as { user: SessionUser };
      if (controller.signal.aborted) return;
      setUser(identity.user);
      if (!response.ok) throw new Error(errorFor(response.status));
      if (reviewing) {
        const data = await response.json() as ReviewData;
        if (controller.signal.aborted) return;
        setQuiz(data.quiz);
        setResult({
          attemptId: data.latest_attempt.id, score: data.latest_attempt.score, maxScore: data.latest_attempt.max_score,
          review: data.questions, submittedAt: data.latest_attempt.submitted_at, feedback: data.latest_attempt.teacher_feedback,
        });
      } else {
        const data = await response.json() as QuizData;
        if (controller.signal.aborted) return;
        setQuiz(data.quiz); setQuestions(data.questions); setHasSubmitted(data.has_submitted);
        setSeconds(data.quiz.duration_minutes * 60);
      }
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setLoadError(reason instanceof Error ? reason.message : errorFor(500));
    });
    return () => controller.abort();
  }, [api, attemptId, reload, reviewing]);

  const submit = useCallback(async () => {
    if (submitting.current || startedAt === null || result) return;
    submitting.current = true;
    setPending(true); setConfirm(false); setError('');
    try {
      const response = await fetch(`${api}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, startedAt: new Date(startedAt).toISOString() }),
      });
      if (!response.ok) {
        throw new Error(response.status === 400 || response.status === 409
          ? 'Chưa nộp được bài. Đề hoặc thông tin buổi làm bài có thể đã thay đổi.' : errorFor(response.status));
      }
      setResult(await response.json() as Result);
      setHasSubmitted(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa nộp được bài. Vui lòng thử lại.'); }
    finally { submitting.current = false; setPending(false); }
  }, [answers, api, result, startedAt]);

  useEffect(() => {
    if (startedAt === null || !quiz || result) return;
    const deadline = startedAt + quiz.duration_minutes * 60000;
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tick();
    const interval = window.setInterval(tick, 250);
    function onUnload(event: BeforeUnloadEvent) { event.preventDefault(); }
    window.addEventListener('beforeunload', onUnload);
    return () => { window.clearInterval(interval); window.removeEventListener('beforeunload', onUnload); };
  }, [quiz, result, startedAt]);

  useEffect(() => {
    if (startedAt !== null && seconds === 0 && !result && !pending && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void submit();
    }
  }, [pending, result, seconds, startedAt, submit]);

  useEffect(() => {
    if (startedAt !== null || result) heading.current?.focus();
  }, [index, result, startedAt]);

  function reset() {
    if (!quiz) return;
    setResult(null); setStartedAt(null); setAnswers({}); setIndex(0); setError('');
    setSeconds(quiz.duration_minutes * 60); autoSubmitted.current = false;
  }

  const back = <Link href={library} className="portal-text-link"><ArrowLeft size={16} /> Kho đề</Link>;
  const question = questions[index];
  const answered = Object.keys(answers).length;
  const taking = quiz && question && startedAt !== null && !result;

  if (taking && quiz && question) {
    return <main className="portal-public portal-width portal-public-main">
      <PageHeader title={quiz.title} />
      <div className="portal-quiz">
        <div className="portal-quiz-toolbar">
          <p><span className="portal-mark">{answered}/{questions.length}</span> câu đã trả lời</p>
          <span className="portal-timer portal-mark" role="timer" data-urgent={seconds < 60} aria-label={`Thời gian còn lại ${clock(seconds)}`}><Clock3 size={17} aria-hidden="true" /> {clock(seconds)}</span>
        </div>
        <div className="portal-quiz-grid portal-quiz-grid-student">
          <section className="portal-quiz-question">
            <h2 tabIndex={-1} ref={heading}>Câu {index + 1}. {question.question_text}</h2>
            <fieldset disabled={pending || seconds === 0}>
              <legend className="sr-only">Chọn một đáp án cho câu {index + 1}</legend>
              {question.options.map((option, i) => {
                const key = String.fromCharCode(65 + i);
                return <label className="portal-option" key={key}>
                  <input type="radio" name={question.id} value={key} checked={answers[question.id] === key}
                    onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: key }))} />
                  <span className="portal-mark">{key}</span><span>{optionText(option)}</span>
                </label>;
              })}
            </fieldset>
            <div className="portal-quiz-controls">
              <button type="button" className="portal-btn portal-button-quiet" disabled={index === 0} onClick={() => setIndex((n) => n - 1)}><ArrowLeft size={16} /> Câu trước</button>
              <button type="button" className="portal-btn portal-button-quiet" disabled={index === questions.length - 1} onClick={() => setIndex((n) => n + 1)}>Câu sau <ArrowRight size={16} /></button>
            </div>
          </section>
          <aside className="portal-quiz-nav">
            <h3>Danh sách câu hỏi</h3>
            <div className="portal-question-buttons" style={{ gridTemplateColumns: `repeat(${Math.min(6, questions.length)}, minmax(0, 1fr))` }}>{questions.map((item, i) => <button type="button" key={item.id}
              data-answered={Boolean(answers[item.id])} aria-current={i === index ? 'step' : undefined} className="portal-mark"
              aria-label={`Câu ${i + 1}, ${answers[item.id] ? 'đã trả lời' : 'chưa trả lời'}`} onClick={() => setIndex(i)}>
              {i + 1}{answers[item.id] && <Check size={12} aria-hidden="true" />}
            </button>)}</div>
            {seconds === 0 && <p role="status">Đã hết giờ làm bài.</p>}
            {error && <p className="portal-form-error" role="alert">{error}</p>}
            <button type="button" className="portal-btn portal-btn-primary" disabled={pending} onClick={() => seconds === 0 ? void submit() : setConfirm(true)}>
              {pending ? 'Đang nộp…' : seconds === 0 && error ? 'Thử nộp lại' : 'Nộp bài'}
            </button>
          </aside>
        </div>
      </div>
      {confirm && <Modal open onOpenChange={setConfirm} title="Xác nhận nộp bài"
        description={answered === questions.length ? 'Bạn đã trả lời tất cả câu hỏi.' : `Bạn còn ${questions.length - answered} câu chưa trả lời. Các câu bỏ trống không được tính điểm.`}>
        <div className="portal-form-actions">
          <button type="button" className="portal-btn portal-btn-ghost" onClick={() => setConfirm(false)}>Tiếp tục làm</button>
          <button type="button" className="portal-btn portal-btn-primary" disabled={pending} onClick={() => void submit()}>Xác nhận nộp bài</button>
        </div>
      </Modal>}
    </main>;
  }

  const content = <>
    <PageHeader title={quiz?.title ?? 'Làm bài trắc nghiệm'} description={quiz?.description ?? undefined} context={back} />
    {loadError ? <EmptyState title="Chưa mở được bài" description={loadError}
      action={<button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setLoadError(''); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !quiz ? <p className="portal-muted" role="status">Đang tải đề…</p>
      : result ? <section className="portal-result" aria-label="Kết quả">
        <h2 ref={heading} tabIndex={-1}>Kết quả của bạn</h2>
        {result.submittedAt && <p className="portal-muted">Nộp ngày <time dateTime={result.submittedAt}>{localDate(result.submittedAt)}</time></p>}
        <StatStrip stats={[
          { label: 'Điểm', value: result.score === null || result.maxScore === null ? '—' : `${result.score} / ${result.maxScore}` },
          { label: 'Số câu đúng trong lời giải', value: result.review.length ? `${result.review.filter(({ is_correct }) => is_correct).length} / ${result.review.length}` : '—' },
        ]} />
        {result.feedback && <section className="portal-section">
          <div className="portal-section-header"><h2>Nhận xét của giáo viên</h2></div>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{result.feedback}</p>
        </section>}
        <div className="portal-result-actions">
          <Link className="portal-btn portal-btn-primary" href={`${library}?tab=history`}>Lịch sử làm bài</Link>
          {reviewing ? <Link className="portal-btn portal-btn-ghost" href={takeUrl}><RotateCcw size={16} /> Mở đề để làm lại</Link>
            : <button type="button" className="portal-btn portal-btn-ghost" onClick={reset}><RotateCcw size={16} /> Làm lại</button>}
        </div>
        <h2>Lời giải từng câu</h2>
        {!result.review.length ? <p className="portal-muted">Lần nộp này không có lời giải từng câu được lưu.</p>
          : <ol className="portal-review-list">{result.review.map((item) => <li key={item.id}>
            <div className="portal-review-title"><h3>Câu {item.order_index}. {item.question_text}</h3>
              <StatusBadge label={item.is_correct ? 'Đúng' : item.answer ? 'Sai' : 'Bỏ trống'} tone={item.is_correct ? 'positive' : 'attention'} />
            </div>
            <p>Bạn chọn: {optionLabel(item, item.answer)}</p>
            <p><strong>Đáp án đúng: {optionLabel(item, item.correct_option)}</strong></p>
            <p className="portal-muted">Điểm: <span className="portal-mark">{item.awarded_points} / {item.points}</span></p>
            {item.explanation && <p>{item.explanation}</p>}
          </li>)}</ol>}
      </section> : !questions.length ? <EmptyState title="Đề chưa có câu hỏi" />
      : <section className="portal-test-start">
        <h2>Trước khi làm bài</h2>
        <p><span className="portal-mark">{questions.length}</span> câu · <span className="portal-mark">{quiz.duration_minutes}</span> phút. Đồng hồ bắt đầu khi bạn bấm làm bài. Hệ thống sẽ tự nộp khi hết giờ.</p>
        <div className="portal-actions">
          <button type="button" className="portal-btn portal-btn-primary" onClick={() => setStartedAt(Date.now())}>Bắt đầu làm bài <ArrowRight size={17} /></button>
          {hasSubmitted && <Link href={`${takeUrl}?review=1`} className="portal-btn portal-btn-ghost">Xem lần nộp gần nhất</Link>}
        </div>
      </section>}
  </>;
  return user ? <PortalShell user={user} section="STUDENT">{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
