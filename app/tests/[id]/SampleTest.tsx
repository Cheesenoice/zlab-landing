'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock3, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { SampleQuestion, SampleQuiz } from '@/lib/public/data';
import { StatStrip } from '@/components/portal/StatStrip';
import { StatusBadge } from '@/components/portal/StatusBadge';

type ReviewQuestion = SampleQuestion & {
  answer: string | null;
  correct_option: string;
  explanation: string | null;
  is_correct: boolean;
  awarded_points: number;
};
type Result = { score: number; maxScore: number; review: ReviewQuestion[] };

function optionLabel(option: string) {
  return option.replace(/^[A-H][.)]\s+/i, '');
}

function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2, '0')).join(':');
}

export function SampleTest({ quiz, questions }: { quiz: SampleQuiz; questions: SampleQuestion[] }) {
  const [started, setStarted] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(quiz.duration_minutes * 60);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const autoSubmitted = useRef(false);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const answerCount = Object.keys(answers).length;

  const submit = useCallback(async () => {
    if (submitting.current || started === null || result) return;
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      const response = await fetch(`/api/student/quizzes/${encodeURIComponent(quiz.id)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, startedAt: new Date(started).toISOString() }),
      });
      if (!response.ok) throw new Error();
      setResult(await response.json() as Result);
    } catch {
      setError('Chưa thể nộp bài. Các câu trả lời vẫn được giữ trên trang, bạn có thể thử lại.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }, [answers, quiz.id, result, started]);

  useEffect(() => {
    if (started === null || result) return;
    const deadline = started + quiz.duration_minutes * 60_000;
    const update = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [quiz.duration_minutes, result, started]);

  useEffect(() => {
    if (started !== null && seconds === 0 && !autoSubmitted.current && !result && !pending) {
      autoSubmitted.current = true;
      void submit();
    }
  }, [pending, result, seconds, started, submit]);

  useEffect(() => {
    if (started !== null || result) heading.current?.focus();
  }, [index, result, started]);

  function reset() {
    setStarted(null);
    setAnswers({});
    setIndex(0);
    setResult(null);
    setError('');
    setSeconds(quiz.duration_minutes * 60);
    autoSubmitted.current = false;
  }

  if (result) {
    return (
      <section className="portal-result">
        <h2 tabIndex={-1} ref={heading}>Kết quả của bạn</h2>
        <StatStrip stats={[
          { label: 'Điểm', value: `${result.score} / ${result.maxScore}` },
          { label: 'Trả lời đúng', value: `${result.review.filter((question) => question.is_correct).length} / ${result.review.length}` },
        ]} />
        <div className="portal-result-actions">
          <Link className="portal-button portal-button-primary" href="/#lien-he">Đăng ký tư vấn <ArrowUpRight size={17} /></Link>
          <Link className="portal-button portal-button-quiet" href="/login">Đăng nhập</Link>
          <button className="portal-button portal-button-quiet" type="button" onClick={reset}><RotateCcw size={16} /> Làm lại</button>
        </div>
        <h2>Lời giải từng câu</h2>
        <ol className="portal-review-list">
          {result.review.map((question, i) => {
            const correctIndex = question.correct_option.charCodeAt(0) - 65;
            const answerIndex = question.answer ? question.answer.charCodeAt(0) - 65 : -1;
            return <li key={question.id}>
              <div className="portal-review-title"><h3>Câu {i + 1}. {question.question_text}</h3>
                <StatusBadge label={question.is_correct ? 'Đúng' : question.answer ? 'Sai' : 'Bỏ trống'} tone={question.is_correct ? 'positive' : 'attention'} />
              </div>
              <p>Bạn chọn: {question.answer ? question.options[answerIndex] ?? question.answer : 'Chưa trả lời'}</p>
              <p><strong>Đáp án đúng: {question.options[correctIndex] ?? question.correct_option}</strong></p>
              {question.explanation && <p className="portal-muted">{question.explanation}</p>}
            </li>;
          })}
        </ol>
      </section>
    );
  }

  if (started === null) {
    return (
      <section className="portal-test-start">
        <h2 ref={heading} tabIndex={-1}>Trước khi làm bài</h2>
        <p>{questions.length} câu trắc nghiệm · {quiz.duration_minutes} phút. Đồng hồ bắt đầu khi bạn bấm vào nút bên dưới.</p>
        <button className="portal-button portal-button-primary" type="button" onClick={() => setStarted(Date.now())}>Bắt đầu làm bài <ArrowRight size={18} /></button>
      </section>
    );
  }

  const question = questions[index];
  const locked = pending || seconds === 0;
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  return (
    <form className="portal-quiz" onSubmit={onSubmit}>
      <div className="portal-quiz-toolbar">
        <p><span className="portal-mark">{answerCount}/{questions.length}</span> câu đã trả lời</p>
        <span className="portal-timer portal-mark" data-urgent={seconds < 60} aria-label={`Còn ${Math.ceil(seconds / 60)} phút`} role="timer">
          <Clock3 size={18} aria-hidden="true" /> {clock(seconds)}
        </span>
      </div>
      <div className="portal-quiz-grid">
        <section className="portal-quiz-question">
          <h2 ref={heading} tabIndex={-1}>Câu {index + 1}. {question.question_text}</h2>
          <fieldset disabled={locked}>
            <legend className="sr-only">Chọn đáp án cho câu {index + 1}</legend>
            {question.options.map((option, i) => {
              const key = String.fromCharCode(65 + i);
              return <label className="portal-option" key={key}>
                <input type="radio" name={question.id} value={key} checked={answers[question.id] === key}
                  onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: key }))} />
                <span className="portal-mark">{key}</span><span>{optionLabel(option)}</span>
              </label>;
            })}
          </fieldset>
          <div className="portal-quiz-controls">
            <button className="portal-button portal-button-quiet" type="button" disabled={index === 0}
              onClick={() => setIndex(index - 1)}><ArrowLeft size={17} /> Câu trước</button>
            <button className="portal-button portal-button-quiet" type="button" disabled={index === questions.length - 1}
              onClick={() => setIndex(index + 1)}>Câu sau <ArrowRight size={17} /></button>
          </div>
        </section>
        <aside className="portal-quiz-nav">
          <h3>Danh sách câu hỏi</h3>
          <div className="portal-question-buttons">
            {questions.map((item, i) => <button key={item.id} className="portal-mark" type="button"
              aria-label={`Câu ${i + 1}, ${answers[item.id] ? 'đã trả lời' : 'chưa trả lời'}`}
              aria-current={i === index ? 'step' : undefined} data-answered={Boolean(answers[item.id])}
              onClick={() => setIndex(i)}>{i + 1}{answers[item.id] && <Check size={12} aria-hidden="true" />}</button>)}
          </div>
          {seconds === 0 && <p role="status">Đã hết giờ làm bài.</p>}
          {error && <p role="alert" className="portal-form-error">{error}</p>}
          <button className="portal-button portal-button-primary" type="submit" disabled={pending}>
            {pending ? 'Đang nộp bài…' : error ? 'Thử nộp lại' : 'Nộp bài'}
          </button>
        </aside>
      </div>
    </form>
  );
}
