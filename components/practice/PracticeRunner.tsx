'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Check, Clock3, Headphones, PencilLine, RotateCcw, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/portal/Modal';
import { countWords, isBlankQuestion, readWritingRubric, writingCriteria } from '@/lib/practice/grading';
import type { PracticeGradingStatus, Quiz, QuizQuestion } from '@/lib/types/zlab';
import { ReadingPassage } from './ReadingPassage';
import { SkillBadge } from './SkillFilter';

export type PracticeQuiz = Pick<Quiz, 'id' | 'title' | 'description' | 'duration_minutes' | 'skill_type'
  | 'passage_md' | 'audio_url' | 'writing_prompt' | 'writing_min_words' | 'sections_json'>;
export type PracticeQuestion = Pick<QuizQuestion, 'id' | 'order_index' | 'question_text' | 'points' | 'question_type' | 'section_label'>
  & { options: string[] };
export type PracticeReviewQuestion = PracticeQuestion & {
  answer: string | null; correct_option: string; accepted_answers?: string[]; explanation: string | null;
  is_correct: boolean | null; awarded_points: number;
};
export type PracticeResult = {
  attemptId: string | null; score: number | null; maxScore: number | null; review: PracticeReviewQuestion[];
  grading_status: PracticeGradingStatus; audio_script?: string | null; word_count?: number | null;
  rubric_json?: string | null; teacher_feedback?: string | null; writing_text?: string | null;
};
type Section = { label?: string; instructions_md?: string; audio_url?: string | null };
type Props = {
  quiz: PracticeQuiz; questions: PracticeQuestion[]; initialResult?: PracticeResult;
  draftOwner?: string; latestReviewUrl?: string; retryUrl?: string;
};

const truthOptions = ['TRUE', 'FALSE', 'NOT GIVEN'];
const optionKey = (index: number) => String.fromCharCode(65 + index);
const optionText = (option: string) => option.replace(/^[A-H][.)]\s+/i, '');

function answerLabel(question: PracticeQuestion, answer: string | null) {
  if (!answer) return 'Chưa trả lời';
  if ((question.question_type === 'MCQ' || question.question_type === 'MATCHING' || !question.question_type) && /^[A-Z]$/.test(answer)) {
    const option = question.options[answer.charCodeAt(0) - 65];
    if (option) return `${answer}. ${optionText(option)}`;
  }
  return answer;
}

function readSections(value: string | null): Section[] {
  if (!value) return [];
  try {
    const sections: unknown = JSON.parse(value);
    return Array.isArray(sections) ? sections.filter((item): item is Section => Boolean(item) && typeof item === 'object') : [];
  } catch { return []; }
}

function audioSource(value: string | null | undefined) {
  if (typeof value !== 'string') return undefined;
  const url = value.trim();
  return !/[\x00-\x20\\]/.test(url) && (/^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url)) ? url : undefined;
}

function ListeningPlayer({ audioUrl, sections }: { audioUrl: string | null; sections: Section[] }) {
  const primary = audioSource(audioUrl);
  const tracks = sections.length > 1 ? sections.flatMap((section, index) => {
    const source = audioSource(section.audio_url);
    return source ? [{ source, title: section.label || `Phần ${index + 1}` }] : [];
  }) : [];
  if (primary && tracks.length) tracks[0] = { ...tracks[0], source: primary };
  if (primary && !tracks.length) tracks.push({ source: primary, title: 'Bản ghi âm' });
  const [selected, setSelected] = useState(0);
  const [failed, setFailed] = useState(false);
  const track = tracks[selected];
  return <section className="practice-audio" aria-label="Bản ghi âm">
    <h2><Headphones size={19} aria-hidden="true" /> Bản ghi âm</h2>
    {tracks.length > 1 && <select className="practice-input" aria-label="Chọn phần nghe" value={selected}
      onChange={(event) => { setSelected(Number(event.target.value)); setFailed(false); }}>
      {tracks.map((item, index) => <option key={index} value={index}>{item.title}</option>)}
    </select>}
    {track ? <><audio key={selected} controls preload="metadata" src={track.source} aria-label={track.title}
      onError={() => setFailed(true)} /><p role={failed ? 'status' : undefined} hidden={!failed}>Chưa phát được bản ghi âm. Hãy kiểm tra kết nối hoặc chọn phần nghe khác.</p></>
      : <p>Đề này chưa có bản ghi âm. Bạn có thể xem nội dung bài nghe sau khi nộp bài.</p>}
  </section>;
}

function QuestionInput({ question, number, value, onChange }: {
  question: PracticeQuestion; number: number; value: string; onChange: (value: string) => void;
}) {
  const label = `Đáp án câu ${number}`;
  if (isBlankQuestion(question.question_type)) return <input className="practice-input" aria-label={label}
    value={value} onChange={(event) => onChange(event.target.value)} autoComplete="off" maxLength={20000} placeholder="Nhập đáp án..." />;
  if (question.question_type === 'ESSAY') return <textarea className="practice-input" aria-label={label} rows={5}
    maxLength={20000} value={value} onChange={(event) => onChange(event.target.value)} placeholder="Nhập câu trả lời..." />;
  if (question.question_type === 'MATCHING') return <select className="practice-input" aria-label={label}
    value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">Chọn đáp án</option>
    {question.options.map((option, index) => <option key={index} value={optionKey(index)}>{optionKey(index)}. {optionText(option)}</option>)}
  </select>;
  const isTruth = question.question_type === 'TFNG';
  return <div className={isTruth ? 'practice-truth-options' : 'practice-choice-options'} role="radiogroup" aria-label={label}>
    {(isTruth ? truthOptions : question.options).map((option, index) => {
      const key = isTruth ? option : optionKey(index);
      return <label className="practice-choice" key={key} data-selected={value === key}>
        <input type="radio" name={question.id} value={key} checked={value === key} onChange={() => onChange(key)} />
        <span className="practice-choice-key">{key}</span>{!isTruth && <span>{optionText(option)}</span>}
      </label>;
    })}
  </div>;
}

function questionStatus(review: PracticeReviewQuestion | undefined, value: string | undefined) {
  if (!review) return value?.trim() ? ['answered', 'Đã trả lời'] : ['unanswered', 'Chưa trả lời'];
  if (review.is_correct === null) return ['pending', 'Chờ chấm'];
  if (review.is_correct) return ['correct', 'Đúng'];
  return ['wrong', review.answer?.trim() ? 'Sai' : 'Bỏ trống'];
}

function ResultSummary({ result, writing }: { result: PracticeResult; writing: boolean }) {
  const rubric = readWritingRubric(result.rubric_json);
  return <section className="practice-result" aria-labelledby="practice-result-title">
    <div className="practice-result-header">
      <div><h2 id="practice-result-title" tabIndex={-1}>Kết quả bài làm</h2>
        {writing && (result.grading_status === 'GRADED'
          ? <span className="practice-badge" data-state="correct">Đã chấm</span>
          : <span className="practice-badge" data-state="pending">{result.attemptId ? 'Chờ giáo viên chấm' : 'Đã hoàn thành bài mẫu'}</span>)}
        {!writing && <p>{result.review.filter((question) => question.is_correct).length}/{result.review.length} câu đúng</p>}
      </div>
      {result.score !== null && <div className="practice-score"><span>{writing ? 'Band tổng' : 'Điểm'}</span>
        <strong>{writing ? result.score.toFixed(1) : `${result.score} / ${result.maxScore}`}</strong></div>}
    </div>
    {writing && !result.attemptId && <p><Link className="portal-text-link" href="/login">Đăng nhập</Link> để nộp bài viết cho giáo viên.</p>}
    {writing && rubric && <dl className="practice-rubric">{writingCriteria.map(([key, label]) =>
      <div key={key}><dt lang="en">{label}</dt><dd>{rubric[key].toFixed(1)}</dd></div>)}</dl>}
    {result.teacher_feedback && <div className="practice-feedback"><h3>Nhận xét của giáo viên</h3><p>{result.teacher_feedback}</p></div>}
  </section>;
}

export function PracticeRunner({ quiz, questions, initialResult, draftOwner, latestReviewUrl, retryUrl }: Props) {
  const reading = quiz.skill_type === 'READING';
  const listening = quiz.skill_type === 'LISTENING';
  const writing = quiz.skill_type === 'WRITING';
  const duration = quiz.duration_minutes * 60;
  const draftKey = `zlab:writing:${draftOwner ?? 'public'}:${quiz.id}`;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(duration);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [essay, setEssay] = useState(initialResult?.writing_text ?? '');
  const [result, setResult] = useState(initialResult);
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [readingTab, setReadingTab] = useState<'passage' | 'questions'>('passage');
  const [activeQuestion, setActiveQuestion] = useState<string>();
  const questionNodes = useRef(new Map<string, HTMLElement>());
  const submitting = useRef(false);
  const autoSubmitted = useRef(false);
  const sections = readSections(quiz.sections_json);
  const wordCount = result?.word_count ?? countWords(essay);
  const targetWords = quiz.writing_min_words ?? 250;
  const currentQuestions = result?.review ?? questions;
  const reviews = new Map(result?.review.map((question) => [question.id, question]));
  const answered = questions.filter((question) => answers[question.id]?.trim()).length;
  const locked = pending || seconds === 0;

  const submit = useCallback(async () => {
    if (submitting.current || startedAt === null || result) return;
    setConfirm(false);
    if (writing && !essay.trim()) { setError('Hãy nhập bài viết trước khi nộp.'); return; }
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      const response = await fetch(`/api/student/quizzes/${encodeURIComponent(quiz.id)}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startedAt: new Date(startedAt).toISOString(), ...(writing ? { writing_text: essay } : { answers }) }),
      });
      if (!response.ok) throw new Error(response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
        : response.status === 403 ? 'Bạn chưa có quyền nộp đề này.' : 'Chưa nộp được bài. Vui lòng thử lại.');
      const data = await response.json() as PracticeResult;
      setResult(data);
      setReadingTab('questions');
      if (writing) {
        try { localStorage.removeItem(draftKey); } catch { /* Storage can be disabled in the browser. */ }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa nộp được bài. Vui lòng thử lại.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }, [answers, draftKey, essay, quiz.id, result, startedAt, writing]);

  useEffect(() => {
    if (startedAt === null || result) return;
    const deadline = startedAt + duration * 1000;
    const interval = window.setInterval(() => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 250);
    return () => window.clearInterval(interval);
  }, [duration, result, startedAt]);

  useEffect(() => {
    if (startedAt !== null && seconds === 0 && !pending && !result && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void submit();
    }
  }, [pending, result, seconds, startedAt, submit]);

  useEffect(() => {
    if (result) document.getElementById('practice-result-title')?.focus();
  }, [result]);

  function start() {
    if (writing) {
      try { setEssay(localStorage.getItem(draftKey) ?? ''); } catch { /* Continue with the in-memory draft. */ }
    }
    setStartedAt(Date.now());
  }

  function updateEssay(value: string) {
    setEssay(value);
    try { localStorage.setItem(draftKey, value); } catch { /* Continue with the in-memory draft. */ }
  }

  function reset() {
    setStartedAt(null);
    setSeconds(duration);
    setAnswers({});
    setEssay('');
    setResult(undefined);
    setError('');
    setReadingTab('passage');
    setActiveQuestion(undefined);
    autoSubmitted.current = false;
  }

  function goToQuestion(id: string) {
    setReadingTab('questions');
    setActiveQuestion(id);
    requestAnimationFrame(() => {
      const target = questionNodes.current.get(id);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start', inline: 'nearest' });
    });
  }

  const active = startedAt !== null || Boolean(result);
  const time = [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
  return <section className="practice-runner" data-active={active} data-listening={listening && active} aria-label="Làm bài">
    <header className="practice-header">
      <div className="practice-heading"><SkillBadge skill={quiz.skill_type} /><h1 title={quiz.title}>{quiz.title}</h1></div>
      <div className="practice-header-actions">
        {!result && <span className="practice-clock" role="timer" data-urgent={active && seconds < 60}
          aria-label={`Còn ${Math.floor(seconds / 60)} phút ${seconds % 60} giây`}><Clock3 size={18} aria-hidden="true" />{time}</span>}
        {active && !result && <button type="button" className="practice-button practice-primary" disabled={pending}
          onClick={() => error || seconds === 0 ? void submit() : setConfirm(true)}><Send size={15} aria-hidden="true" />
          {pending ? 'Đang nộp…' : 'Nộp bài'}</button>}
        {result && (retryUrl ? <Link href={retryUrl} className="practice-button"><RotateCcw size={16} aria-hidden="true" /> Làm lại</Link>
          : <button type="button" className="practice-button" onClick={reset}><RotateCcw size={16} aria-hidden="true" /> Làm lại</button>)}
      </div>
    </header>
    {!active ? <section className="practice-intro">
      {writing ? <PencilLine size={30} aria-hidden="true" /> : listening ? <Headphones size={30} aria-hidden="true" /> : <BookOpen size={30} aria-hidden="true" />}
      <h2>Trước khi làm bài</h2>
      {quiz.description && <p>{quiz.description}</p>}
      <p>{writing ? `Tối thiểu ${targetWords} từ` : `${questions.length} câu hỏi`} · {quiz.duration_minutes} phút. Đồng hồ bắt đầu khi bạn bấm làm bài.</p>
      <div className="practice-controls">
        <button className="practice-button practice-primary" type="button" onClick={start}>Bắt đầu làm bài <ArrowRight size={17} aria-hidden="true" /></button>
        {latestReviewUrl && <Link className="practice-button" href={latestReviewUrl}>Xem bài đã nộp</Link>}
      </div>
    </section> : <>
      {listening && <ListeningPlayer audioUrl={quiz.audio_url} sections={sections} />}
      {seconds === 0 && !result && <p className="practice-notice" role="status">Đã hết giờ làm bài.</p>}
      {error && <div className="practice-notice" role="alert">{error}
        {seconds === 0 && writing && !essay.trim() && <button type="button" className="practice-button" onClick={reset}>Làm lại</button>}
      </div>}
      {result && <ResultSummary result={result} writing={writing} />}
      {listening && result && <section className="practice-transcript"><h2>Audioscript</h2>
        <p>{result.audio_script || 'Đề này chưa có nội dung bài nghe.'}</p></section>}
      {writing ? <div className="practice-workspace practice-writing-grid">
        <section className="practice-pane practice-writing-prompt">
          <h2>Đề bài viết</h2><span className="practice-badge">Tối thiểu {targetWords} từ</span>
          <p>{quiz.writing_prompt || questions[0]?.question_text || result?.review[0]?.question_text || 'Đề này chưa có yêu cầu bài viết.'}</p>
          <h3>Checklist IELTS Task 2</h3>
          <ul>
            <li><label><input type="checkbox" defaultChecked={false} disabled={Boolean(result)} /> Trả lời đủ các yêu cầu của đề.</label></li>
            <li><label><input type="checkbox" defaultChecked={false} disabled={Boolean(result)} /> Nêu rõ lập trường và triển khai từng luận điểm.</label></li>
            <li><label><input type="checkbox" defaultChecked={false} disabled={Boolean(result)} /> Rà soát từ vựng, ngữ pháp và số từ.</label></li>
          </ul>
        </section>
        <section className="practice-pane practice-editor">
          <div className="practice-pane-bar"><h2><label htmlFor="practice-essay">Bài viết của bạn</label></h2>
            <output className="practice-word-count" htmlFor="practice-essay" aria-live="off" data-met={wordCount >= targetWords}>{wordCount} / {targetWords} từ</output></div>
          <textarea id="practice-essay" className="practice-input" spellCheck={false} maxLength={100000}
            placeholder="Viết bài của bạn tại đây..." value={essay} readOnly={Boolean(result) || locked} onChange={(event) => updateEssay(event.target.value)} />
        </section>
      </div> : <>
        {reading && <nav className="practice-reading-tabs" aria-label="Nội dung đề đọc">
          <button type="button" className="practice-button" aria-controls="practice-reading" aria-pressed={readingTab === 'passage'} onClick={() => setReadingTab('passage')}>Bài đọc</button>
          <button type="button" className="practice-button" aria-controls="practice-questions" aria-pressed={readingTab === 'questions'} onClick={() => setReadingTab('questions')}>Câu hỏi</button>
        </nav>}
        <div className={reading ? 'practice-workspace practice-reading-grid' : 'practice-workspace'} data-tab={readingTab}>
          {reading && <ReadingPassage passage={quiz.passage_md} />}
          <section id="practice-questions" className="practice-pane practice-questions" aria-label={result ? 'Lời giải từng câu' : 'Câu hỏi'} tabIndex={0}>
            <div className="practice-pane-bar"><h2>{result ? 'Lời giải từng câu' : 'Câu hỏi'}</h2>
              {!result && <span className="practice-word-count">{answered}/{questions.length} câu đã trả lời</span>}</div>
            <div className="practice-question-list">
              {!currentQuestions.length && <p>Đề này chưa có câu hỏi.</p>}
              {currentQuestions.map((question, index) => {
                const review = reviews.get(question.id);
                const [status, statusLabel] = questionStatus(review, answers[question.id]);
                const beginsSection = question.section_label && question.section_label !== currentQuestions[index - 1]?.section_label;
                const instructions = beginsSection && sections.find((section) => section.label === question.section_label)?.instructions_md;
                return <div key={question.id}>
                  {beginsSection && <div className="practice-section-label"><h3>{question.section_label}</h3>{instructions && <p>{instructions}</p>}</div>}
                  <article tabIndex={-1} ref={(element) => {
                    if (element) questionNodes.current.set(question.id, element);
                    else questionNodes.current.delete(question.id);
                  }} className="practice-question">
                    <div className="practice-question-title"><span className="practice-question-number">{index + 1}</span>
                      <h3>{question.question_text}</h3>{review && <span className="practice-badge" data-state={status}>{statusLabel}</span>}</div>
                    {review ? <div className="practice-question-review">
                      <p><strong>Câu trả lời của bạn</strong> {answerLabel(question, review.answer)}</p>
                      {review.is_correct !== null && <p><strong>Đáp án đúng</strong> {review.accepted_answers?.length
                        ? review.accepted_answers.join(' / ') : answerLabel(question, review.correct_option)}</p>}
                      {review.explanation && <p><strong>Giải thích</strong> {review.explanation}</p>}
                    </div> : <fieldset disabled={locked} aria-label={`Câu ${index + 1}`}>
                      <QuestionInput question={question} number={index + 1} value={answers[question.id] ?? ''}
                        onChange={(value) => setAnswers((previous) => ({ ...previous, [question.id]: value }))} />
                    </fieldset>}
                  </article>
                </div>;
              })}
            </div>
          </section>
        </div>
        {currentQuestions.length > 0 && <nav className="practice-palette" aria-label="Chuyển đến câu hỏi">
          <div className="practice-palette-inner"><strong>Câu hỏi</strong><div className="practice-palette-buttons">
            {currentQuestions.map((question, index) => {
              const [status, label] = questionStatus(reviews.get(question.id), answers[question.id]);
              return <button type="button" className="practice-button" key={question.id} data-state={status}
                aria-label={`Câu ${index + 1}, ${label.toLowerCase()}`} aria-current={activeQuestion === question.id ? 'step' : undefined}
                onClick={() => goToQuestion(question.id)}>{index + 1}{status === 'correct' && <Check size={12} aria-hidden="true" />}</button>;
            })}
          </div></div>
        </nav>}
      </>}
    </>}
    {confirm && <Modal open onOpenChange={setConfirm} title="Nộp bài làm?"
      description={writing ? `Bài viết hiện có ${wordCount} từ.` : `Bạn đã trả lời ${answered} trên ${questions.length} câu.`}>
      <div className="practice-controls">
        <button type="button" className="practice-button" onClick={() => setConfirm(false)}>Tiếp tục làm bài</button>
        <button type="button" className="practice-button practice-primary" onClick={() => void submit()}>Nộp bài</button>
      </div>
    </Modal>}
  </section>;
}
