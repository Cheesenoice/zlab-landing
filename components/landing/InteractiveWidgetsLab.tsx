'use client';

import {
  ArrowLeftRight, Calculator, CalendarDays, CheckCircle2, ChevronLeft,
  ChevronRight, Eye, Highlighter, Lightbulb, RotateCcw, Sparkles, Volume2,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useRef, useState, type PointerEvent } from 'react';
import type { CourseCategory } from '@/lib/types/zlab';
import {
  categories, formatTuition, localDate, remainingSeats,
  type PublicClass, type PublicCourse, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher } from './LandingLabShared';
import './widgets-lab.css';

const quizQuestions = [
  {
    q: '1. Despite ____ late, Minh managed to finish the IELTS Reading passage on time.',
    opts: ['arriving', 'arrived', 'to arrive', 'arrive'],
    answer: 0,
    explain: 'Sau giới từ “Despite” dùng danh động từ (V-ing): arriving.',
  },
  {
    q: '2. Chọn từ đồng nghĩa học thuật gần nhất với “important”:',
    opts: ['trivial', 'crucial', 'temporary', 'fragile'],
    answer: 1,
    explain: '“Crucial” (thiết yếu/quan trọng) phù hợp văn phong IELTS Writing & Reading.',
  },
  {
    q: '3. “The school’s new reading lab has significantly boosted students’ focus.” — Mục đích câu này là:',
    opts: ['Chỉ ra lợi ích của phòng đọc mới', 'Phàn nàn về thời lượng học', 'Thông báo lịch nghỉ lễ', 'So sánh học phí các lớp'],
    answer: 0,
    explain: 'Động từ “boosted students’ focus” nhấn mạnh tác động tích cực.',
  },
];

const flashcards = [
  { word: 'mitigate the impact', pos: 'collocation · Band 7.0+', vi: 'giảm thiểu tác động', ex: 'Trees help mitigate the impact of urban heat.' },
  { word: 'foster independent learning', pos: 'collocation · Band 7.0+', vi: 'khuyến khích việc tự học chủ động', ex: 'Small groups foster independent learning habits.' },
  { word: 'allocate sufficient time', pos: 'collocation · Band 6.5+', vi: 'phân bổ đủ thời gian', ex: 'Students should allocate sufficient time to checking answers.' },
  { word: 'tangible progress', pos: 'noun phrase · Band 7.5+', vi: 'tiến bộ rõ rệt, đo đếm được', ex: 'Weekly mock tests show tangible progress.' },
];

const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const sessions = ['Sáng', 'Chiều', 'Tối'];

const miniPassage = [
  { id: 't1', text: 'Two sisters built one of Norway’s largest art collections', hint: false },
  { id: 't2', text: 'after inheriting wealth from their grandfather’s timber and shipping trades.', hint: true },
  { id: 't3', text: 'They recorded detailed impressions of paintings in personal diaries.', hint: false },
];

export default function InteractiveWidgetsLab({
  courses,
  classes,
  tests,
}: {
  courses: PublicCourse[];
  classes: PublicClass[];
  tests: PublicSampleTest[];
}) {
  // #01 Band Pace Ring
  const [currentBand, setCurrentBand] = useState(5.0);
  const [targetBand, setTargetBand] = useState(6.5);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);

  const pace = useMemo(() => {
    const gap = Math.max(0.5, targetBand - currentBand);
    const totalHours = Math.round(gap * 110);
    const weeks = Math.max(4, Math.ceil(totalHours / hoursPerWeek));
    const recommended = courses.find((c) => c.category === 'IELTS') ?? courses[0];
    const pct = Math.min(100, Math.round((hoursPerWeek / 20) * 100));
    return { gap, totalHours, weeks, recommended, pct };
  }, [currentBand, targetBand, hoursPerWeek, courses]);

  // #02 Interactive Class Seat Progress
  const [seatCat, setSeatCat] = useState<'ALL' | CourseCategory>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [activeClassId, setActiveClassId] = useState<string | null>(classes[0]?.id ?? null);

  const filteredClasses = useMemo(() => {
    return classes.filter((item) => {
      if (seatCat !== 'ALL' && item.category !== seatCat) return false;
      if (onlyAvailable && remainingSeats(item) <= 0) return false;
      return true;
    });
  }, [classes, seatCat, onlyAvailable]);

  // #03 30s Mini Quiz
  const [quizIndex, setQuizIndex] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  function chooseOption(optIdx: number) {
    if (pickedOpt !== null) return;
    setPickedOpt(optIdx);
    if (optIdx === quizQuestions[quizIndex].answer) {
      setQuizScore((s) => s + 1);
    }
  }

  function nextQuestion() {
    if (quizIndex + 1 >= quizQuestions.length) {
      setQuizDone(true);
    } else {
      setQuizIndex((i) => i + 1);
      setPickedOpt(null);
    }
  }

  function resetQuiz() {
    setQuizIndex(0);
    setPickedOpt(null);
    setQuizScore(0);
    setQuizDone(false);
  }

  // #04 Draggable Before/After Split
  const [splitPct, setSplitPct] = useState(52);
  const dragBoxRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  function updateSplitFromClientX(clientX: number) {
    if (!dragBoxRef.current) return;
    const rect = dragBoxRef.current.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(10, Math.min(90, Math.round(next))));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateSplitFromClientX(event.clientX);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    updateSplitFromClientX(event.clientX);
  }

  function onPointerUp() {
    draggingRef.current = false;
  }

  // #05 3D Flip Flashcard
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<number[]>([]);
  const activeCard = flashcards[cardIdx] ?? flashcards[0];

  // #06 Weekly Free-Time Matcher
  const [pickedSlots, setPickedSlots] = useState<string[]>(['T7-Sáng', 'T3-Tối']);
  function toggleSlot(slotKey: string) {
    setPickedSlots((prev) =>
      prev.includes(slotKey) ? prev.filter((s) => s !== slotKey) : [...prev, slotKey]
    );
  }
  const matchedClasses = useMemo(() => {
    if (!pickedSlots.length) return classes.slice(0, 2);
    const hasWeekend = pickedSlots.some((s) => s.startsWith('T7') || s.startsWith('CN'));
    const hasEvening = pickedSlots.some((s) => s.endsWith('Tối'));
    return classes.filter((item) => {
      const text = item.schedule_text.toLowerCase();
      if (hasWeekend && (text.includes('thứ 7') || text.includes('chủ nhật'))) return true;
      if (hasEvening && (text.includes('17:') || text.includes('18:') || text.includes('19:'))) return true;
      return false;
    });
  }, [classes, pickedSlots]);

  // #07 Reading Highlight & Hint Mini-Toy
  const [penColor, setPenColor] = useState<'yellow' | 'green'>('yellow');
  const [highlights, setHighlights] = useState<Record<string, 'yellow' | 'green'>>({ t1: 'yellow' });
  const [showHint, setShowHint] = useState(false);
  const [hideUserHighlights, setHideUserHighlights] = useState(false);

  function toggleHighlight(id: string) {
    setHighlights((prev) => {
      if (prev[id] === penColor) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: penColor };
    });
  }

  // #08 Smart Tuition Calculator
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id ?? '');
  const [earlyBird, setEarlyBird] = useState(true);
  const [pairBonus, setPairBonus] = useState(false);
  const [comboBonus, setComboBonus] = useState(false);

  const feeCalc = useMemo(() => {
    const course = courses.find((c) => c.id === selectedCourseId) ?? courses[0];
    const base = course?.tuition_fee ?? 0;
    const discountPct = (earlyBird ? 5 : 0) + (pairBonus ? 8 : 0) + (comboBonus ? 10 : 0);
    const saved = Math.round((base * discountPct) / 100);
    return { course, base, discountPct, saved, finalFee: Math.max(0, base - saved) };
  }, [courses, selectedCourseId, earlyBird, pairBonus, comboBonus]);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (pace.pct / 100) * circumference;

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/widgets" className="ll-brand" aria-label="ZLAB Widgets">
            <img src="/assets/logo-zlab.png" alt="ZLAB" />
            <span>Widgets</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng">
            <Link href="/landing-lab/zim">Xem Mẫu ZIM</Link>
            <Link href="/landing-lab">So sánh 8 mẫu</Link>
            <Link href="/tests">Kho đề ({tests.length})</Link>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/landing-lab/zim" className="ll-btn ll-btn-primary">Quay lại ZIM</Link>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main className="ll-wrap ll-section" style={{ paddingTop: 26 }}>
        <section className="wl-hero">
          <span className="ll-pill ll-pill-yellow"><Sparkles size={14} aria-hidden="true" /> Phòng thử nghiệm 8 Widget Tương tác (Mobile &amp; PC)</span>
          <h1>Chạm, kéo, lật và thử từng tính năng để chọn đưa vào trang chính</h1>
          <p className="ll-muted" style={{ margin: 0, maxWidth: 780, lineHeight: 1.65 }}>
            Mỗi khối được đánh số <strong>#01 – #08</strong>. Bạn có thể trải nghiệm trực tiếp trên điện thoại hoặc máy tính rồi chọn các widget ưng ý nhất để ghép vào trang ZIM.
          </p>
        </section>

        <div className="wl-grid">
          {/* #01 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#01 · PACE RING</span>
                <h2>Ước tính lộ trình &amp; Vòng tốc độ học</h2>
              </div>
              <Calculator size={20} style={{ color: 'var(--ll-blue)' }} aria-hidden="true" />
            </div>

            <div className="ll-preset-row">
              {[
                { label: '4.5 → 6.0', from: 4.5, to: 6.0, hrs: 8 },
                { label: '5.0 → 6.5', from: 5.0, to: 6.5, hrs: 10 },
                { label: '5.5 → 7.5', from: 5.5, to: 7.5, hrs: 14 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="ll-preset-btn"
                  aria-pressed={currentBand === p.from && targetBand === p.to}
                  onClick={() => { setCurrentBand(p.from); setTargetBand(p.to); setHoursPerWeek(p.hrs); }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="ll-calc-grid">
              <label className="ll-field">
                <span>Band hiện tại</span>
                <select value={currentBand} onChange={(e) => {
                  const v = Number(e.target.value);
                  setCurrentBand(v);
                  if (targetBand <= v) setTargetBand(Math.min(8.5, v + 1));
                }}>
                  {[4.0, 4.5, 5.0, 5.5, 6.0, 6.5].map((b) => <option key={b} value={b}>IELTS {b.toFixed(1)}</option>)}
                </select>
              </label>
              <label className="ll-field">
                <span>Band mục tiêu</span>
                <select value={targetBand} onChange={(e) => setTargetBand(Number(e.target.value))}>
                  {[5.5, 6.0, 6.5, 7.0, 7.5, 8.0].map((b) => <option key={b} value={b} disabled={b <= currentBand}>IELTS {b.toFixed(1)}</option>)}
                </select>
              </label>
            </div>

            <label className="ll-field">
              <span>Quỹ thời gian: {hoursPerWeek} giờ/tuần</span>
              <input type="range" min={4} max={20} step={2} value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} />
            </label>

            <div className="wl-ring-row">
              <svg className="wl-ring-svg" viewBox="0 0 82 82" aria-hidden="true">
                <circle cx="41" cy="41" r={radius} fill="none" stroke="#dce2eb" strokeWidth="8" />
                <circle
                  cx="41"
                  cy="41"
                  r={radius}
                  fill="none"
                  stroke="#2449e8"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <div style={{ display: 'grid', gap: 4 }}>
                <strong>~{pace.weeks} tuần (+{pace.gap.toFixed(1)} Band)</strong>
                <span className="ll-muted" style={{ fontSize: '.86rem' }}>Tổng ~{pace.totalHours} giờ · Gợi ý: {pace.recommended?.title ?? 'IELTS'}</span>
              </div>
            </div>
          </article>

          {/* #02 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#02 · LIVE SEATS</span>
                <h2>Thanh tiến độ sĩ số &amp; Lọc lớp trực tiếp</h2>
              </div>
              <CalendarDays size={20} style={{ color: 'var(--ll-blue)' }} aria-hidden="true" />
            </div>

            <div className="ll-preset-row">
              <button type="button" className="ll-preset-btn" aria-pressed={seatCat === 'ALL'} onClick={() => setSeatCat('ALL')}>
                Tất cả
              </button>
              {(Object.keys(categories) as CourseCategory[]).map((key) => (
                <button key={key} type="button" className="ll-preset-btn" aria-pressed={seatCat === key} onClick={() => setSeatCat(key)}>
                  {categories[key]}
                </button>
              ))}
              <button type="button" className="ll-preset-btn" aria-pressed={onlyAvailable} onClick={() => setOnlyAvailable((v) => !v)}>
                Chỉ còn chỗ
              </button>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              {filteredClasses.slice(0, 3).map((item) => {
                const seats = remainingSeats(item);
                const open = activeClassId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveClassId(open ? null : item.id)}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 14,
                      border: `1px solid ${open ? 'var(--ll-blue)' : 'var(--ll-line)'}`,
                      background: open ? '#f5f7ff' : 'var(--ll-surface)',
                      cursor: 'pointer',
                      font: 'inherit',
                      display: 'grid',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong>{item.name}</strong>
                      <span className="ll-seat-pill" data-full={!seats}>{seats ? `Còn ${seats} chỗ` : 'Đã đủ chỗ'}</span>
                    </div>
                    <progress className="ll-seat-progress" style={{ width: '100%' }} value={seats} max={item.max_students} />
                    {open && (
                      <span className="ll-muted" style={{ fontSize: '.84rem' }}>
                        {formatTuition(item.tuition_fee)} · {localDate(item.start_date)} · GV {item.teacher_name} · {item.campus}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </article>

          {/* #03 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#03 · 30S MINI QUIZ</span>
                <h2>Test nhanh 3 câu đoán trình độ</h2>
              </div>
              <button type="button" className="ll-preset-btn" onClick={resetQuiz} aria-label="Làm lại quiz">
                <RotateCcw size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Làm lại
              </button>
            </div>

            {!quizDone ? (
              <>
                <strong style={{ fontSize: '.98rem', lineHeight: 1.5 }}>{quizQuestions[quizIndex].q}</strong>
                <div className="wl-quiz-opts">
                  {quizQuestions[quizIndex].opts.map((opt, idx) => {
                    const state =
                      pickedOpt === null
                        ? undefined
                        : idx === quizQuestions[quizIndex].answer
                          ? 'correct'
                          : idx === pickedOpt
                            ? 'wrong'
                            : undefined;
                    return (
                      <button key={opt} type="button" className="wl-quiz-opt" data-state={state} onClick={() => chooseOption(idx)}>
                        <span>{opt}</span>
                        {state === 'correct' && <CheckCircle2 size={16} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                {pickedOpt !== null && (
                  <div className="ll-detail-block" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span>{quizQuestions[quizIndex].explain}</span>
                    <button type="button" className="ll-btn ll-btn-primary" style={{ flexShrink: 0 }} onClick={nextQuestion}>
                      {quizIndex + 1 >= quizQuestions.length ? 'Xem kết quả' : 'Câu tiếp'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="ll-calc-result">
                <strong>Kết quả: {quizScore}/{quizQuestions.length} câu đúng</strong>
                <span className="ll-muted" style={{ fontSize: '.9rem' }}>
                  {quizScore === 3 ? 'Nền tảng tốt! Phù hợp lớp IELTS 5.5–6.5+.' : 'Nên kiểm tra đầu vào 1:1 để củng cố phần từ vựng & ngữ pháp.'}
                </span>
                <Link href="/tests" className="ll-btn ll-btn-primary" style={{ width: 'fit-content' }}>Làm đề đầy đủ</Link>
              </div>
            )}
          </article>

          {/* #04 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#04 · DRAG COMPARE</span>
                <h2>Kéo thanh trượt: Band 5.0 vs Band 7.5</h2>
              </div>
              <ArrowLeftRight size={20} style={{ color: 'var(--ll-blue)' }} aria-hidden="true" />
            </div>

            <div
              ref={dragBoxRef}
              className="wl-ba-box"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <div className="wl-ba-layer">
                <span className="ll-pill">Viết thô · ~Band 5.0</span>
                <p style={{ margin: 0, fontSize: '.92rem', lineHeight: 1.6 }}>
                  “Many students think English is very hard because they do not have much time to study every day and they forget new words quickly.”
                </p>
              </div>

              <div
                className="wl-ba-layer wl-ba-after"
                style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
              >
                <span className="ll-pill ll-pill-yellow">Nâng cấp ZLAB · ~Band 7.5</span>
                <p style={{ margin: 0, fontSize: '.92rem', lineHeight: 1.6, fontWeight: 600 }}>
                  “Countless learners struggle to retain academic vocabulary due to fragmented schedules; however, structured spaced repetition fosters tangible progress.”
                </p>
              </div>

              <div className="wl-ba-divider" style={{ left: `${splitPct}%` }}>
                <span className="wl-ba-knob"><ArrowLeftRight size={15} aria-hidden="true" /></span>
              </div>
            </div>

            <label className="ll-field">
              <span>Vị trí thanh so sánh ({splitPct}%)</span>
              <input type="range" min={10} max={90} value={splitPct} onChange={(e) => setSplitPct(Number(e.target.value))} />
            </label>
          </article>

          {/* #05 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#05 · 3D FLASHCARD</span>
                <h2>Lật thẻ từ vựng IELTS trọng tâm</h2>
              </div>
              <span className="ll-pill">{knownIds.length}/{flashcards.length} đã thuộc</span>
            </div>

            <div className="wl-flash-wrap">
              <button
                type="button"
                className="wl-flash-card"
                data-flipped={flipped}
                onClick={() => setFlipped((f) => !f)}
              >
                {!flipped ? (
                  <>
                    <span className="ll-pill">{activeCard.pos}</span>
                    <strong style={{ fontSize: '1.35rem' }}>{activeCard.word}</strong>
                    <span className="ll-muted" style={{ fontSize: '.84rem' }}>Chạm để lật xem nghĩa &amp; ví dụ</span>
                  </>
                ) : (
                  <>
                    <span className="ll-pill ll-pill-yellow">Nghĩa tiếng Việt</span>
                    <strong style={{ fontSize: '1.25rem' }}>{activeCard.vi}</strong>
                    <span style={{ fontSize: '.88rem', opacity: 0.9 }}>{activeCard.ex}</span>
                  </>
                )}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="ll-btn" aria-label="Thẻ trước" onClick={() => { setCardIdx((i) => (i - 1 + flashcards.length) % flashcards.length); setFlipped(false); }}>
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <button type="button" className="ll-btn" aria-label="Thẻ sau" onClick={() => { setCardIdx((i) => (i + 1) % flashcards.length); setFlipped(false); }}>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                className="ll-btn ll-btn-primary"
                onClick={() => setKnownIds((prev) => prev.includes(cardIdx) ? prev : [...prev, cardIdx])}
              >
                <Volume2 size={15} aria-hidden="true" />
                <span>{knownIds.includes(cardIdx) ? 'Đã đánh dấu thuộc' : 'Đánh dấu đã thuộc'}</span>
              </button>
            </div>
          </article>

          {/* #06 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#06 · FREE TIME MATCHER</span>
                <h2>Chạm chọn buổi rảnh để lọc lớp hợp lịch</h2>
              </div>
              <span className="ll-pill ll-pill-green">{matchedClasses.length} lớp khớp</span>
            </div>

            <div className="wl-week-grid">
              <div />
              {days.map((d) => <div key={d} className="wl-week-head">{d}</div>)}
              {sessions.map((ses) => (
                <div key={ses} style={{ display: 'contents' }}>
                  <div className="wl-week-head" style={{ textAlign: 'left' }}>{ses}</div>
                  {days.map((d) => {
                    const key = `${d}-${ses}`;
                    const active = pickedSlots.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        className="wl-week-slot"
                        aria-pressed={active}
                        onClick={() => toggleSlot(key)}
                      >
                        {active ? '✓' : '·'}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="ll-detail-block">
              <strong>Lớp phù hợp:</strong>{' '}
              {matchedClasses.length > 0
                ? matchedClasses.map((c) => `${c.name} (${c.schedule_text})`).join(' · ')
                : 'Chưa có lớp khớp buổi đã chọn — hãy chạm thêm buổi khác.'}
            </div>
          </article>

          {/* #07 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#07 · READING TOY</span>
                <h2>Thử Highlight &amp; Bật gợi ý dẫn chứng</h2>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="ll-preset-btn" aria-pressed={penColor === 'yellow'} onClick={() => setPenColor('yellow')}>
                  <Highlighter size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Vàng
                </button>
                <button type="button" className="ll-preset-btn" aria-pressed={penColor === 'green'} onClick={() => setPenColor('green')}>
                  Xanh lá
                </button>
                <button type="button" className="ll-preset-btn" aria-pressed={showHint} onClick={() => setShowHint((v) => !v)}>
                  <Lightbulb size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Hint
                </button>
                <button type="button" className="ll-preset-btn" aria-pressed={hideUserHighlights} onClick={() => setHideUserHighlights((v) => !v)} aria-label="Ẩn hoặc hiện highlight">
                  <Eye size={13} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="wl-passage-box">
              {miniPassage.map((tok) => (
                <span
                  key={tok.id}
                  role="button"
                  tabIndex={0}
                  className="wl-tok"
                  data-hl={!hideUserHighlights ? highlights[tok.id] : undefined}
                  data-hint={showHint && tok.hint ? 'true' : undefined}
                  onClick={() => toggleHighlight(tok.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleHighlight(tok.id); } }}
                >
                  {tok.text}{' '}
                </span>
              ))}
            </div>
            <span className="ll-muted" style={{ fontSize: '.85rem' }}>
              Chạm vào câu để tô/xóa màu, hoặc bấm nút bóng đèn <strong>Hint</strong> để định vị dẫn chứng ngay.
            </span>
          </article>

          {/* #08 */}
          <article className="wl-widget">
            <div className="wl-widget-head">
              <div>
                <span className="wl-num">#08 · FEE SIMULATOR</span>
                <h2>Ước tính học phí &amp; Ưu đãi theo khóa</h2>
              </div>
              <span className="ll-pill ll-pill-yellow">-{feeCalc.discountPct}%</span>
            </div>

            <label className="ll-field">
              <span>Chọn khóa học từ hệ thống</span>
              <select value={feeCalc.course?.id ?? ''} onChange={(e) => setSelectedCourseId(e.target.value)}>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title} ({formatTuition(c.tuition_fee)})</option>
                ))}
              </select>
            </label>

            <div className="wl-chip-grid">
              <button type="button" className="ll-preset-btn" aria-pressed={earlyBird} onClick={() => setEarlyBird((v) => !v)}>
                Đăng ký sớm (-5%)
              </button>
              <button type="button" className="ll-preset-btn" aria-pressed={pairBonus} onClick={() => setPairBonus((v) => !v)}>
                Nhóm 2 bạn (-8%)
              </button>
              <button type="button" className="ll-preset-btn" aria-pressed={comboBonus} onClick={() => setComboBonus((v) => !v)}>
                Combo 2 khóa (-10%)
              </button>
            </div>

            <div className="ll-calc-result">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span>Học phí gốc</span>
                <strong>{formatTuition(feeCalc.base)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span>Mức tiết kiệm ({feeCalc.discountPct}%)</span>
                <strong style={{ color: 'var(--ll-green-ink)' }}>-{formatTuition(feeCalc.saved)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: '1.08rem', borderTop: '1px solid #c8d5ff', paddingTop: 8 }}>
                <strong>Dự kiến sau ưu đãi</strong>
                <strong style={{ color: 'var(--ll-blue)' }}>{formatTuition(feeCalc.finalFee)}</strong>
              </div>
            </div>
          </article>
        </div>
      </main>

      <ConceptSwitcher current="widgets" />
    </>
  );
}
