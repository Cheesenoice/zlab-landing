'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ClipboardList, Clock3, Crosshair, Flag, GripHorizontal, Headphones, MoveHorizontal, PanelRight, PencilLine, RotateCcw, Rows2, Search, Send, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Modal } from '@/components/portal/Modal';
import { countWords, isBlankQuestion, readWritingRubric, writingCriteria } from '@/lib/practice/grading';
import type { LinearExplanationData, PracticeGradingStatus, PracticeVocabularyItem, Quiz, QuizQuestion } from '@/lib/types/zlab';
import { fold } from '@/lib/public/editorial';
import { ReadingPassage, type ReadingEvidence, type ReadingHint } from './ReadingPassage';

export type PracticeQuiz = Pick<Quiz, 'id' | 'title' | 'description' | 'duration_minutes' | 'skill_type'
  | 'passage_md' | 'audio_url' | 'writing_prompt' | 'writing_min_words' | 'sections_json' | 'test_code' | 'note_template_md'>;
export type PracticeQuestion = Pick<QuizQuestion, 'id' | 'order_index' | 'question_text' | 'points' | 'question_type' | 'section_label'>
  & { options: string[]; evidence_paragraph?: number | null; evidence_quote?: string | null; hint_text?: string | null };
export type PracticeReviewQuestion = PracticeQuestion & {
  answer: string | null; correct_option: string; accepted_answers?: string[]; explanation: string | null;
  is_correct: boolean | null; awarded_points: number;
  evidence_quote?: string | null; evidence_paragraph?: number | null; explanation_steps?: LinearExplanationData | null;
};
export type PracticeResult = {
  attemptId: string | null; score: number | null; maxScore: number | null; review: PracticeReviewQuestion[];
  band_score?: number | null; vocabulary?: PracticeVocabularyItem[];
  grading_status: PracticeGradingStatus; audio_script?: string | null; word_count?: number | null;
  rubric_json?: string | null; teacher_feedback?: string | null; writing_text?: string | null;
};
type Section = { label?: string; instructions_md?: string; audio_url?: string | null };
type Props = {
  quiz: PracticeQuiz; questions: PracticeQuestion[]; initialResult?: PracticeResult;
  draftOwner?: string; latestReviewUrl?: string; retryUrl?: string;
  backHref?: string; backLabel?: string;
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

function correctAnswer(question: PracticeReviewQuestion) {
  return question.accepted_answers?.length ? question.accepted_answers.join(' / ') : answerLabel(question, question.correct_option);
}

function LinearReview({ explanation, fallback, defaultOpen }: {
  explanation?: LinearExplanationData | null; fallback: string | null; defaultOpen?: boolean;
}) {
  if (!explanation && !fallback) return null;
  return <details className="practice-linear" open={defaultOpen}>
    <summary>{explanation ? 'Giải thích chi tiết theo Linear' : 'Giải thích'}</summary>
    {fallback && <p>{fallback}</p>}
    {explanation && <>
      <ol className="practice-linear-steps">
        {explanation.steps.map((step, index) => <li key={index}>
          <div className="practice-step-head">
            <span className="practice-step-label">Step {String(index + 1).padStart(2, '0')}</span>
            <span className="practice-step-counter">{index + 1}/{explanation.steps.length}</span>
          </div>
          <h4>{step.title.replace(/^Step\s+\d+\s*[:.–-]\s*/i, '')}</h4>
          <p>{step.body}</p>
          {step.highlight_quote && <blockquote>{step.highlight_quote}</blockquote>}
        </li>)}
      </ol>
      {!!explanation.paraphrases?.length && <div className="practice-paraphrases">
        <h4>Đề ⇔ Bài đọc</h4>
        {explanation.paraphrases.map((pair, index) => <div key={index}>
          <span>{pair.question_text}</span><span aria-hidden="true">⇔</span><span>{pair.passage_text}</span>
        </div>)}
      </div>}
      {explanation.distractor_note && <div className="practice-distractors">
        <h4>Những option còn lại</h4><p>{explanation.distractor_note}</p>
      </div>}
    </>}
  </details>;
}

function Vocabulary({ items }: { items: PracticeVocabularyItem[] }) {
  const [search, setSearch] = useState('');
  const visible = items.filter((item) => fold([item.word, item.pos, item.ipa, item.meaning_vi, item.example].join(' '))
    .includes(fold(search.trim())));
  return <div className="practice-vocabulary">
    {items.length > 0 && <p className="practice-vocab-count">Bạn có <strong>{items.length} từ cần học</strong> cho bài đọc này</p>}
    <label className="practice-search"><Search size={18} aria-hidden="true" />
      <input className="practice-input" type="search" aria-label="Tìm từ vựng" placeholder="Tìm từ hoặc nghĩa…" value={search}
        onChange={(event) => setSearch(event.target.value)} />
    </label>
    {visible.map((item, index) => <article className="practice-question" key={index}>
      <header><h3 lang="en">{item.word}</h3>
        {item.pos && <span className="practice-badge">{item.pos}</span>}{item.ipa && <span>{item.ipa}</span>}</header>
      <p>{item.meaning_vi}</p>{item.example && <p className="practice-vocabulary-example" lang="en">{item.example}</p>}
    </article>)}
    {!visible.length && <p role="status">{items.length ? 'Không tìm thấy từ phù hợp.' : 'Đề này chưa có từ vựng.'}</p>}
  </div>;
}

function NoteTemplate({ template, sections, blank }: {
  template: string; sections: Section[]; blank: (number: number, key: number) => ReactNode;
}) {
  let placeholder = 0;
  function inline(line: string) {
    return line.split(/(\{\{\d+\}\})/g).map((part, index) => {
      const match = part.match(/^\{\{(\d+)\}\}$/);
      if (match) return blank(Number(match[1]), placeholder++);
      return <Fragment key={'text-' + index}>{part.split(/(\*\*[^*]+\*\*)/g).map((text, index) =>
        text.startsWith('**') && text.endsWith('**') ? <strong key={index}>{text.slice(2, -2)}</strong> : text)}</Fragment>;
    });
  }

  const lines = template.split(/\r?\n/);
  const bullets = /^\s*(?:[-*+]|\d+[.)])\s+/;
  const blocks: ReactNode[] = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line) continue;
    if (bullets.test(line)) {
      const start = index;
      while (index + 1 < lines.length && bullets.test(lines[index + 1])) index++;
      blocks.push(<ul key={start}>{lines.slice(start, index + 1).map((item, offset) =>
        <li key={offset}>{inline(item.replace(bullets, ''))}</li>)}</ul>);
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.+)/)?.[1];
    const instructions = heading && sections.find(({ label }) => label === heading)?.instructions_md;
    blocks.push(heading
      ? <div key={index}><h3>{inline(heading)}</h3>{instructions && <p>{instructions}</p>}</div>
      : <p key={index}>{inline(line)}</p>);
  }
  return <div className="practice-note-template">{blocks}</div>;
}

type DockEdge = 'right' | 'left' | 'bottom' | 'top';
const DOCK_STORAGE_KEY = 'zlab_mobile_dock_v1';

function nearestDockEdge(cx: number, cy: number): DockEdge {
  const topSafe = 58;
  const distances: [DockEdge, number][] = [
    ['right', window.innerWidth - cx],
    ['left', cx],
    ['bottom', window.innerHeight - cy],
    ['top', Math.max(0, cy - topSafe)],
  ];
  distances.sort((a, b) => a[1] - b[1]);
  return distances[0][0];
}

function clampDockOffset(edge: DockEdge, cx: number, cy: number) {
  if (edge === 'left' || edge === 'right') return Math.round(Math.min(82, Math.max(20, (cy / window.innerHeight) * 100)));
  return Math.round(Math.min(82, Math.max(18, (cx / window.innerWidth) * 100)));
}
export function PracticeRunner({ quiz, questions, initialResult, draftOwner, latestReviewUrl, retryUrl, backHref, backLabel }: Props) {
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSwipeX, setDrawerSwipeX] = useState(0);
  const [isSwipingDrawer, setIsSwipingDrawer] = useState(false);
  const [dock, setDock] = useState<DockEdge>('right');
  const [dockOffset, setDockOffset] = useState(50);
  const [mobileSplit, setMobileSplit] = useState(48);
  const [dragPos, setDragPos] = useState<{ x: number; y: number; previewDock: DockEdge } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [reviewTab, setReviewTab] = useState<'explanation' | 'vocabulary'>('explanation');
  const [activeEvidence, setActiveEvidence] = useState<ReadingEvidence | null>(null);
  const [hintMode, setHintMode] = useState(false);
  const [fontSize, setFontSize] = useState(17);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [split, setSplit] = useState(52);
  const edgeHandle = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const sheetButton = useRef<HTMLButtonElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const dockDrag = useRef<{ pointer: number; startX: number; startY: number; dragging: boolean } | null>(null);
  const drawerGesture = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    vx: number;
    mode: 'pending' | 'horizontal' | 'vertical';
    width: number;
  } | null>(null);
  const suppressDockClick = useRef(false);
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
  const correctCount = result?.review.filter((question) => question.is_correct).length ?? 0;
  const activeIndex = Math.max(0, currentQuestions.findIndex((question) => question.id === activeQuestion));
  const noteNumbers = Array.from(quiz.note_template_md?.matchAll(/\{\{(\d+)\}\}/g) ?? [], (match) => Number(match[1]));

  function bindQuestion(id: string, element: HTMLElement | null) {
    if (element) questionNodes.current.set(id, element);
    else questionNodes.current.delete(id);
  }

  function updateAnswer(id: string, value: string) {
    setAnswers((previous) => ({ ...previous, [id]: value }));
  }

  function toggleFlag(id: string) {
    setFlagged((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  }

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
      setReviewTab('explanation');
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

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DOCK_STORAGE_KEY) ?? 'null') as { dock?: DockEdge; offset?: number } | null;
      if (saved?.dock && ['right', 'left', 'bottom', 'top'].includes(saved.dock)) setDock(saved.dock);
      if (typeof saved?.offset === 'number' && Number.isFinite(saved.offset)) setDockOffset(Math.min(82, Math.max(18, saved.offset)));
      const savedSize = Number(localStorage.getItem('zlab_font_size_v1'));
      if (Number.isInteger(savedSize) && savedSize >= 8 && savedSize <= 22) setFontSize(savedSize);
    } catch { /* Storage unavailable. */ }
  }, []);

  function updateFontSize(nextSize: number) {
    const clamped = Math.min(22, Math.max(8, nextSize));
    setFontSize(clamped);
    try { localStorage.setItem('zlab_font_size_v1', String(clamped)); } catch { /* Storage unavailable. */ }
  }

  useEffect(() => {
    if (!drawerOpen || !reading || typeof window === 'undefined' || !window.matchMedia('(max-width: 900px)').matches) return;
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevBodyOverflow; };
  }, [drawerOpen, reading]);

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
    setDrawerOpen(false);
    setActiveEvidence(null);
    setHintMode(false);
    setReviewTab('explanation');
    setActiveQuestion(undefined);
    autoSubmitted.current = false;
  }

  function openDrawer() {
    setDrawerOpen(true);
  }

  function closeDrawer(restoreFocus = false) {
    setDrawerOpen(false);
    setDrawerSwipeX(0);
    setIsSwipingDrawer(false);
    drawerGesture.current = null;
    if (restoreFocus) requestAnimationFrame(() => edgeHandle.current?.focus({ preventScroll: true }));
  }

  function beginDrawerSwipe(event: PointerEvent<HTMLElement>) {
    if (!reading || !drawerOpen || isVerticalSplit || !event.isPrimary) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, button, a, label')) return;
    const width = drawerRef.current?.getBoundingClientRect().width || 340;
    drawerGesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: performance.now(),
      vx: 0,
      mode: 'pending',
      width,
    };
  }

  function moveDrawerSwipe(event: PointerEvent<HTMLElement>) {
    const g = drawerGesture.current;
    if (!g || g.pointerId !== event.pointerId || g.mode === 'vertical') return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (g.mode === 'pending') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        g.mode = 'vertical';
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        g.mode = 'horizontal';
        setIsSwipingDrawer(true);
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Ignore capture error. */ }
      } else {
        return;
      }
    }
    const nowTime = performance.now();
    const dt = Math.max(1, nowTime - g.lastTime);
    g.vx = (event.clientX - g.lastX) / dt;
    g.lastX = event.clientX;
    g.lastTime = nowTime;

    const isClosingDir = dock === 'right' ? dx > 0 : dx < 0;
    const offset = isClosingDir ? dx : Math.max(-28, Math.min(28, dx * 0.16));
    setDrawerSwipeX(offset);
  }

  function endDrawerSwipe(event: PointerEvent<HTMLElement>) {
    const g = drawerGesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    drawerGesture.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch { /* Ignore release error. */ }

    if (g.mode === 'horizontal') {
      const dx = event.clientX - g.startX;
      const isClosingDir = dock === 'right' ? dx > 0 : dx < 0;
      const dist = Math.abs(dx);
      const velocityClosing = dock === 'right' ? g.vx > 0.45 : g.vx < -0.45;
      if (isClosingDir && (dist > g.width * 0.32 || (velocityClosing && dist > 36))) {
        closeDrawer();
        return;
      }
    }
    setDrawerSwipeX(0);
    setIsSwipingDrawer(false);
  }

  function beginDockDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    dockDrag.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, dragging: false };
  }

  function moveDockDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = dockDrag.current;
    if (!current || current.pointer !== event.pointerId) return;
    if (!current.dragging) {
      if (Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < 8) return;
      current.dragging = true;
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Ignore capture error. */ }
    }
    event.preventDefault();
    const x = Math.min(window.innerWidth - 64, Math.max(64, event.clientX));
    const y = Math.min(window.innerHeight - 28, Math.max(82, event.clientY));
    setDragPos({ x, y, previewDock: nearestDockEdge(event.clientX, event.clientY) });
  }

  function endDockDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = dockDrag.current;
    if (!current || current.pointer !== event.pointerId) return;
    dockDrag.current = null;
    if (!current.dragging) return;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch { /* Ignore release error. */ }
    const nextDock = nearestDockEdge(event.clientX, event.clientY);
    const nextOffset = clampDockOffset(nextDock, event.clientX, event.clientY);
    setDock(nextDock);
    setDockOffset(nextOffset);
    setDragPos(null);
    suppressDockClick.current = true;
    window.setTimeout(() => { suppressDockClick.current = false; }, 120);
    try { localStorage.setItem(DOCK_STORAGE_KEY, JSON.stringify({ dock: nextDock, offset: nextOffset })); } catch { /* Ignore storage error. */ }
  }

  function switchMobileDock(nextDock: DockEdge) {
    setDock(nextDock);
    setDockOffset(50);
    try { localStorage.setItem(DOCK_STORAGE_KEY, JSON.stringify({ dock: nextDock, offset: 50 })); } catch { /* Ignore storage error. */ }
  }

  function resizeAt(x: number) {
    const bounds = workspace.current?.getBoundingClientRect();
    if (bounds?.width) setSplit(Math.min(65, Math.max(35, (x - bounds.left) / bounds.width * 100)));
  }

  function resizeMobileAt(y: number) {
    const bounds = workspace.current?.getBoundingClientRect();
    if (bounds?.height) setMobileSplit(Math.min(72, Math.max(28, (y - bounds.top) / bounds.height * 100)));
  }

  function goToQuestion(id: string) {
    setSheetOpen(false);
    setReviewTab('explanation');
    setActiveQuestion(id);
    if (reading && window.matchMedia('(max-width: 900px)').matches) setDrawerOpen(true);
    requestAnimationFrame(() => {
      const target = questionNodes.current.get(id);
      const choice = document.querySelector<HTMLButtonElement>('.practice-palette [aria-current="step"]');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start', inline: 'nearest' });
      choice?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  function locateAnswer(question: PracticeReviewQuestion, number: number) {
    setActiveQuestion(question.id);
    if (dock === 'left' || dock === 'right') closeDrawer(false);
    setActiveEvidence({
      questionOrder: number,
      quote: question.evidence_quote || question.explanation_steps?.steps.find((step) => step.highlight_quote)?.highlight_quote,
      paragraph: question.evidence_paragraph,
    });
    if (window.matchMedia('(max-width: 900px)').matches && (dock === 'left' || dock === 'right')) {
      requestAnimationFrame(() => document.getElementById('practice-reading')?.focus({ preventScroll: true }));
    }
  }
  const readingHints: ReadingHint[] = reading
    ? currentQuestions.flatMap((question) => {
      const review = reviews.get(question.id);
      const quote = review?.evidence_quote ?? question.evidence_quote ?? null;
      const paragraph = review?.evidence_paragraph ?? question.evidence_paragraph ?? null;
      if (!quote && !paragraph) return [];
      return [{
        questionId: question.id,
        questionOrder: question.order_index,
        quote,
        paragraph,
        hintText: question.hint_text ?? null,
        explanation: review?.explanation ?? null,
      }];
    })
    : [];
  const isVerticalSplit = dock === 'top' || dock === 'bottom';
  const effectiveDock = dragPos?.previewDock ?? dock;
  const dockStyle: CSSProperties = dragPos
    ? { left: dragPos.x + 'px', top: dragPos.y + 'px' }
    : effectiveDock === 'right'
      ? { top: dockOffset + 'svh', right: 0 }
      : effectiveDock === 'left'
        ? { top: dockOffset + 'svh', left: 0 }
        : effectiveDock === 'bottom'
          ? { left: dockOffset + '%', bottom: 0 }
          : { left: dockOffset + '%', top: 'calc(var(--practice-header-height, 56px) + env(safe-area-inset-top, 0px))' };
  const active = startedAt !== null || Boolean(result);
  const time = [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
  return <section className="practice-runner" data-active={active} data-reading={reading} data-listening={listening && active} aria-label="Làm bài">
    <header className="practice-header">
      <div className="practice-heading">
        {backHref && <Link className="practice-exam-back" href={backHref} title={backLabel ?? 'Quay lại'}>
          <ArrowLeft size={16} aria-hidden="true" /><span>{backLabel ?? 'Quay lại'}</span>
        </Link>}
        <h1 title={quiz.title}>{quiz.test_code ? quiz.test_code + ' · ' : ''}{quiz.title}</h1>
      </div>
      <div className="practice-header-actions">
        {!result && <span className="practice-clock" role="timer" data-urgent={active && seconds < 60}
          aria-label={`Còn ${Math.floor(seconds / 60)} phút ${seconds % 60} giây`}><Clock3 size={18} aria-hidden="true" />{time}</span>}
        {result?.band_score != null && <span className="practice-band">Band {result.band_score.toFixed(1)} · {correctCount}/{result.review.length}</span>}
        {active && <button type="button" className="practice-button practice-sheet-button" ref={sheetButton}
          aria-label="Xem Answer Sheet" title="Xem Answer Sheet" onClick={() => setSheetOpen(true)}>
          <ClipboardList size={17} aria-hidden="true" /><span>Xem Answer Sheet</span>
        </button>}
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
      {result && !reading && <ResultSummary result={result} writing={writing} />}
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
        <div ref={workspace} className={reading ? 'practice-workspace practice-reading-grid' : 'practice-workspace'}
          data-dock={reading ? dock : undefined}
          data-mobile-open={reading ? (drawerOpen ? 'true' : 'false') : undefined}
          style={reading ? {
            '--practice-split': split + '%',
            '--mobile-split': mobileSplit + '%',
            '--mobile-split-ratio': String(mobileSplit / 100),
            '--practice-reading-size': fontSize + 'px',
            '--practice-question-size': Math.max(8, fontSize - 1) + 'px',
          } as CSSProperties : undefined}>
          {reading && <>
            <ReadingPassage key={quiz.id} quizId={quiz.id} passage={quiz.passage_md} activeEvidence={activeEvidence}
              onClearEvidence={() => setActiveEvidence(null)} hints={readingHints} hintMode={hintMode}
              onToggleHintMode={() => setHintMode((value) => !value)} reviewMode={Boolean(result)}
              fontSize={fontSize} onFontSizeChange={updateFontSize} />
            <div className="practice-resizer" role="separator" aria-label="Đổi chiều rộng bài đọc" aria-orientation="vertical"
              aria-controls="practice-reading" aria-valuemin={35} aria-valuemax={65} aria-valuenow={Math.round(split)} tabIndex={0}
              onPointerDown={(event) => { if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId); }}
              onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) resizeAt(event.clientX); }}
              onKeyDown={(event) => {
                const values: Record<string, number> = { ArrowLeft: split - 2, ArrowRight: split + 2, Home: 35, End: 65 };
                if (!Object.hasOwn(values, event.key)) return;
                event.preventDefault();
                setSplit(Math.min(65, Math.max(35, values[event.key])));
              }}><MoveHorizontal size={16} aria-hidden="true" /></div>
            {isVerticalSplit && drawerOpen && (
              <div className="practice-mobile-splitter" role="separator" aria-label="Kéo đổi chiều cao bài đọc và câu hỏi"
                aria-orientation="horizontal" aria-valuemin={28} aria-valuemax={72} aria-valuenow={Math.round(mobileSplit)} tabIndex={0}
                onPointerDown={(event) => { if (event.button === 0) event.currentTarget.setPointerCapture(event.pointerId); }}
                onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) resizeMobileAt(event.clientY); }}>
                <GripHorizontal size={18} aria-hidden="true" />
              </div>
            )}
            <button type="button" className="practice-dock-button" ref={edgeHandle} aria-controls="practice-questions"
              aria-expanded={drawerOpen} aria-hidden={drawerOpen && !dragPos}
              data-dock={effectiveDock} data-dragging={dragPos ? 'true' : undefined}
              data-hidden={drawerOpen && !dragPos ? 'true' : undefined}
              style={dockStyle}
              tabIndex={drawerOpen ? -1 : 0}
              onPointerDown={beginDockDrag}
              onPointerMove={moveDockDrag}
              onPointerUp={endDockDrag}
              onPointerCancel={endDockDrag}
              onContextMenu={(event) => event.preventDefault()}
              onClick={() => { if (!suppressDockClick.current) openDrawer(); }}>
              {effectiveDock === 'right' && <ChevronLeft size={17} aria-hidden="true" />}
              {effectiveDock === 'bottom' && <ChevronUp size={17} aria-hidden="true" />}
              {effectiveDock === 'top' && <ChevronDown size={17} aria-hidden="true" />}
              <span>{result ? 'Giải thích' : 'Câu hỏi'}</span>
              {!result && <strong>{answered}/{questions.length}</strong>}
              {effectiveDock === 'left' && <ChevronRight size={17} aria-hidden="true" />}
            </button>
            {drawerOpen && !isVerticalSplit && (
              <div
                className="practice-drawer-backdrop"
                style={isSwipingDrawer
                  ? { opacity: Math.max(0.1, 1 - Math.min(1, Math.abs(drawerSwipeX) / 280)) }
                  : undefined}
                onClick={() => closeDrawer()}
              />
            )}
          </>}
          <section id="practice-questions" ref={drawerRef} className={'practice-pane practice-questions' + (reading ? ' practice-side-window' : '')}
            data-open={drawerOpen} data-dock={reading ? dock : undefined}
            data-swiping={isSwipingDrawer ? 'true' : undefined}
            style={reading && drawerOpen && !isVerticalSplit && (isSwipingDrawer || drawerSwipeX !== 0)
              ? { transform: `translate3d(${drawerSwipeX}px, 0, 0)` }
              : undefined}
            aria-label={result ? 'Lời giải từng câu' : 'Câu hỏi'} tabIndex={0}
            onPointerDown={beginDrawerSwipe}
            onPointerMove={moveDrawerSwipe}
            onPointerUp={endDrawerSwipe}
            onPointerCancel={endDrawerSwipe}
            onKeyDown={(event) => {
              if (drawerOpen && event.key === 'Escape') { event.stopPropagation(); closeDrawer(); }
            }}>
            <div className="practice-pane-bar" data-review={result ? 'true' : undefined}><h2>{result ? 'Xem lại bài' : 'Câu hỏi'}</h2>
              {!result && <span className="practice-word-count">{answered}/{questions.length} đã trả lời</span>}
              {reading && <button type="button" className="practice-button practice-layout-switch"
                aria-label={isVerticalSplit ? 'Chuyển sang cửa sổ kéo bên cạnh' : 'Chuyển sang chia trên dưới'}
                title={isVerticalSplit ? 'Cửa sổ bên cạnh' : 'Chia trên dưới (YouPass)'}
                onClick={() => switchMobileDock(isVerticalSplit ? 'right' : 'bottom')}>
                {isVerticalSplit ? <PanelRight size={16} aria-hidden="true" /> : <Rows2 size={16} aria-hidden="true" />}
              </button>}
              {reading && <button type="button" ref={drawerClose} className="practice-button practice-drawer-close"
                aria-label="Đóng cửa sổ câu hỏi" onClick={() => closeDrawer()}><X size={18} aria-hidden="true" /></button>}
              {reading && result && <div className="practice-review-tabs" role="group" aria-label="Nội dung xem lại">
                <button type="button" className="practice-button" aria-pressed={reviewTab === 'explanation'}
                  onClick={() => setReviewTab('explanation')}>Giải thích</button>
                <button type="button" className="practice-button" aria-pressed={reviewTab === 'vocabulary'}
                  onClick={() => setReviewTab('vocabulary')}>Từ vựng</button>
              </div>}
            </div>
            {reading && result && reviewTab === 'vocabulary' ? <Vocabulary items={result.vocabulary ?? []} /> : <div className="practice-question-list">
              {!currentQuestions.length && <p>Đề này chưa có câu hỏi.</p>}
              {!result && quiz.note_template_md && <NoteTemplate template={quiz.note_template_md} sections={sections} blank={(number, key) => {
                const question = currentQuestions.find((item) => item.order_index === number && item.question_type === 'NOTE_COMPLETION');
                if (!question) return <span key={key}>[{number}]</span>;
                const first = noteNumbers.indexOf(number) === key;
                return <label key={key} className="practice-note-blank">
                  <span aria-hidden="true">[{number}]</span>
                  <input className="practice-input" aria-label={'Đáp án câu ' + number} ref={first ? (element) => bindQuestion(question.id, element) : undefined}
                    value={answers[question.id] ?? ''} disabled={locked} autoComplete="off" maxLength={20000}
                    onChange={(event) => updateAnswer(question.id, event.target.value)} />
                </label>;
              }} />}
              {currentQuestions.map((question, index) => {
                const review = reviews.get(question.id);
                if (!result && question.question_type === 'NOTE_COMPLETION' && noteNumbers.includes(question.order_index)) return null;
                const number = question.order_index;
                const [status, statusLabel] = questionStatus(review, answers[question.id]);
                const beginsSection = question.section_label && question.section_label !== currentQuestions[index - 1]?.section_label;
                const instructions = beginsSection && sections.find((section) => section.label === question.section_label)?.instructions_md;
                const hasEvidence = review && (review.evidence_quote || review.evidence_paragraph ||
                  review.explanation_steps?.steps.some((step) => step.highlight_quote));
                return <div key={question.id}>
                  {beginsSection && <div className="practice-section-label"><h3>{question.section_label}</h3>{instructions && <p>{instructions}</p>}</div>}
                  <article tabIndex={-1} ref={(element) => bindQuestion(question.id, element)} className="practice-question">
                    <div className="practice-question-title"><span className="practice-question-number">{number}</span>
                      <h3>{question.question_text}</h3>
                      {!review && <button type="button" className="practice-button practice-flag-button" aria-pressed={flagged.includes(question.id)}
                        aria-label={'Đánh dấu xem lại câu ' + number} title="Đánh dấu xem lại" onClick={() => toggleFlag(question.id)}>
                        <Flag size={14} aria-hidden="true" />
                      </button>}
                      {review && <span className="practice-badge" data-state={status}>{statusLabel}</span>}</div>
                    {review ? <div className="practice-question-review">
                      <div className="practice-answer-comparison">
                        <p><strong>Câu trả lời của bạn</strong> {answerLabel(question, review.answer)}</p>
                        {review.is_correct !== null && <p><strong>Đáp án đúng</strong> {correctAnswer(review)}</p>}
                      </div>
                      {reading && hasEvidence && <button className="practice-button practice-primary practice-locate" type="button"
                        onClick={() => locateAnswer(review, number)}><Crosshair size={17} aria-hidden="true" /> Định vị đáp án</button>}
                      <LinearReview explanation={review.explanation_steps} fallback={review.explanation}
                        defaultOpen={activeQuestion === question.id || index === 0} />
                    </div> : <fieldset disabled={locked} aria-label={'Câu ' + number}>
                      <QuestionInput question={question} number={number} value={answers[question.id] ?? ''}
                        onChange={(value) => updateAnswer(question.id, value)} />
                    </fieldset>}
                  </article>
                </div>;
              })}
            </div>}
          </section>
        </div>
      </>}
      {!writing && currentQuestions.length > 0 && <nav className="practice-palette" aria-label="Chuyển đến câu hỏi">
        <div className="practice-palette-inner">
          <button type="button" className="practice-button" aria-label="Câu trước" disabled={activeIndex === 0}
            onClick={() => goToQuestion(currentQuestions[activeIndex - 1].id)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <div className="practice-palette-buttons">
            {currentQuestions.map((question, index) => {
              const [status, label] = questionStatus(reviews.get(question.id), answers[question.id]);
              return <button type="button" className="practice-button" key={question.id} data-state={status}
                data-flagged={!result && flagged.includes(question.id) ? 'true' : undefined}
                aria-label={'Câu ' + question.order_index + ', ' + label.toLowerCase()} aria-current={activeIndex === index ? 'step' : undefined}
                onClick={() => goToQuestion(question.id)}>{question.order_index}</button>;
            })}
          </div>
          <button type="button" className="practice-button" aria-label="Câu sau" disabled={activeIndex >= currentQuestions.length - 1}
            onClick={() => goToQuestion(currentQuestions[activeIndex + 1].id)}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </nav>}

    </>}
    {sheetOpen && <Modal open onOpenChange={(open) => {
      setSheetOpen(open);
      if (!open) requestAnimationFrame(() => sheetButton.current?.focus());
    }} title="Answer Sheet">
      <div className="practice-sheet-summary">
        <div><span>Tổng số câu</span><strong>{currentQuestions.length}</strong></div>
        <div><span>{result ? 'Số câu đúng' : 'Đã trả lời'}</span><strong>{result ? `${correctCount}/${result.review.length}` : `${answered}/${questions.length}`}</strong></div>
        {result?.band_score != null && <div><span>Band quy đổi</span><strong>{result.band_score.toFixed(1)}</strong></div>}
      </div>
      <table className="practice-answer-sheet">
        <thead><tr><th scope="col">Câu</th><th scope="col">Câu trả lời của bạn</th>
          {result && <th scope="col">Đáp án đúng</th>}<th scope="col">Trạng thái</th></tr></thead>
        <tbody>{currentQuestions.map((question) => {
          const review = reviews.get(question.id);
          const value = writing ? essay : answers[question.id];
          const [status, label] = questionStatus(review, value);
          return <tr key={question.id}><th scope="row"><button className="practice-button" type="button"
            aria-label={'Đến câu ' + question.order_index} onClick={() => {
              if (!writing) { goToQuestion(question.id); return; }
              setSheetOpen(false);
              requestAnimationFrame(() => document.getElementById('practice-essay')?.focus());
            }}>{question.order_index}</button></th>
            <td>{writing ? (value.trim() ? wordCount + ' từ' : '—') : answerLabel(question, review ? review.answer : value?.trim() || null)}</td>
            {result && <td>{review && review.is_correct !== null ? correctAnswer(review) : '—'}</td>}
            <td><span className="practice-badge" data-state={status}>{label}</span></td>
          </tr>;
        })}</tbody>
      </table>
    </Modal>}
    {confirm && <Modal open onOpenChange={setConfirm} title="Nộp bài làm?"
      description={writing ? `Bài viết hiện có ${wordCount} từ.` : `Bạn đã trả lời ${answered} trên ${questions.length} câu.`}>
      <div className="practice-controls">
        <button type="button" className="practice-button" onClick={() => setConfirm(false)}>Tiếp tục làm bài</button>
        <button type="button" className="practice-button practice-primary" onClick={() => void submit()}>Nộp bài</button>
      </div>
    </Modal>}
  </section>;
}
