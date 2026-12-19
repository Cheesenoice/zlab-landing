'use client';

import { ArrowRight, CalendarDays, Clock3, MapPin, RefreshCw, Sparkles, Users } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';
import { ZLAB_BOOK_SERIES } from './zlab-books';
import './aeon-landing.css';

type DayPairKey = 'ALL' | 'T2-T4' | 'T3-T5' | 'T4-T6' | 'T7-CN';

const DAY_PAIRS: { key: DayPairKey; label: string; sub: string }[] = [
  { key: 'ALL', label: 'Tất cả lịch', sub: 'Mọi suất' },
  { key: 'T2-T4', label: 'T2 – T4', sub: 'Đầu tuần' },
  { key: 'T3-T5', label: 'T3 – T5', sub: 'Giữa tuần' },
  { key: 'T4-T6', label: 'T4 – T6', sub: 'Tăng tốc' },
  { key: 'T7-CN', label: 'T7 – CN', sub: 'Cuối tuần' },
];

const ROW_COLORS = ['#cefa69', '#73e5ea', '#707efa', '#e476fa', '#fadc65'];

function detectDayPair(scheduleText: string): Exclude<DayPairKey, 'ALL'> {
  const s = scheduleText.toLowerCase();
  if (s.includes('thứ 7') || s.includes('chủ nhật') || s.includes('t7') || s.includes('cn')) return 'T7-CN';
  if (s.includes('thứ 3') || s.includes('thứ 5') || s.includes('t3') || s.includes('t5')) return 'T3-T5';
  if (s.includes('thứ 6') || s.includes('t6')) return 'T4-T6';
  return 'T2-T4';
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface SeatCell {
  code: string;
  rowIdx: number;
  colDistFromAisle: number;
  color: string;
}

interface ClassroomLayout {
  rows: { letter: string; color: string; left: SeatCell[]; right: SeatCell[] }[];
  allSeats: SeatCell[];
}

function buildClassroomSeats(maxStudents: number): ClassroomLayout {
  const total = Math.max(6, Math.min(24, maxStudents || 12));
  const perSide = total <= 12 ? 2 : total <= 20 ? 3 : 4;
  const seatsPerRow = perSide * 2;
  const rowCount = Math.ceil(total / seatsPerRow);

  const rows: ClassroomLayout['rows'] = [];
  const allSeats: SeatCell[] = [];
  let remaining = total;

  for (let r = 0; r < rowCount; r += 1) {
    const letter = String.fromCharCode(65 + r);
    const color = ROW_COLORS[r % ROW_COLORS.length];
    const rowCapacity = Math.min(seatsPerRow, remaining);
    const leftCount = Math.ceil(rowCapacity / 2);
    const rightCount = rowCapacity - leftCount;

    const left: SeatCell[] = [];
    for (let i = 0; i < leftCount; i += 1) {
      const cell: SeatCell = {
        code: `${letter}${i + 1}`,
        rowIdx: r,
        colDistFromAisle: leftCount - 1 - i,
        color,
      };
      left.push(cell);
      allSeats.push(cell);
    }

    const right: SeatCell[] = [];
    for (let j = 0; j < rightCount; j += 1) {
      const cell: SeatCell = {
        code: `${letter}${leftCount + j + 1}`,
        rowIdx: r,
        colDistFromAisle: j,
        color,
      };
      right.push(cell);
      allSeats.push(cell);
    }

    rows.push({ letter, color, left, right });
    remaining -= rowCapacity;
  }

  return { rows, allSeats };
}

function computeCenterOutwardBooked(
  layout: ClassroomLayout,
  occupiedCount: number,
  seed: number
): Set<string> {
  const target = Math.max(0, Math.min(layout.allSeats.length - 1, occupiedCount));
  if (target === 0) return new Set();

  const rand = mulberry32(seed);
  const centerRow = (layout.rows.length - 1) / 2;

  const scored = layout.allSeats.map((seat) => {
    const dist = Math.hypot(seat.rowIdx - centerRow, seat.colDistFromAisle * 0.9);
    const jitter = rand() * 0.95;
    return { code: seat.code, score: dist + jitter };
  });

  scored.sort((a, b) => a.score - b.score);
  return new Set(scored.slice(0, target).map((item) => item.code));
}

export default function AeonLanding({
  content,
  courses,
  classes,
  tests,
}: {
  content: LandingContent;
  courses: PublicCourse[];
  classes: PublicClass[];
  tests: PublicSampleTest[];
  posts: PublicPostPreview[];
}) {
  const openClasses = classes.filter((item) => item.status === 'OPEN');
  const [dayPairFilter, setDayPairFilter] = useState<DayPairKey>('ALL');
  const [selectedClassId, setSelectedClassId] = useState<string>(openClasses[0]?.id ?? classes[0]?.id ?? '');
  const [previewFill, setPreviewFill] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(1);
  const [selectedSeatCode, setSelectedSeatCode] = useState<string>('');

  const [currentBand, setCurrentBand] = useState(5.0);
  const [targetBand, setTargetBand] = useState(6.5);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatCourse, setChatCourse] = useState<string | undefined>(undefined);
  const [chatNotes, setChatNotes] = useState<string | undefined>(undefined);

  const pairCounts = useMemo(() => {
    const map: Record<DayPairKey, number> = { ALL: openClasses.length, 'T2-T4': 0, 'T3-T5': 0, 'T4-T6': 0, 'T7-CN': 0 };
    for (const cls of openClasses) {
      map[detectDayPair(cls.schedule_text)] += 1;
    }
    return map;
  }, [openClasses]);

  const visibleClasses = useMemo(() => {
    if (dayPairFilter === 'ALL') return openClasses;
    return openClasses.filter((cls) => detectDayPair(cls.schedule_text) === dayPairFilter);
  }, [openClasses, dayPairFilter]);

  const selectedClass = useMemo(
    () => openClasses.find((c) => c.id === selectedClassId) ?? openClasses[0] ?? classes[0],
    [openClasses, classes, selectedClassId]
  );

  const activeDayPair = selectedClass ? detectDayPair(selectedClass.schedule_text) : 'T2-T4';

  const classroom = useMemo(
    () => buildClassroomSeats(selectedClass?.max_students ?? 12),
    [selectedClass]
  );

  const occupiedTarget = useMemo(() => {
    if (!selectedClass) return 0;
    if (previewFill) return Math.max(1, Math.round(selectedClass.max_students * 0.75));
    return selectedClass.enrolled_count;
  }, [selectedClass, previewFill]);

  const bookedSeatSet = useMemo(() => {
    const baseSeed = hashStr(selectedClass?.id ?? 'zlab') + shuffleTick * 97;
    return computeCenterOutwardBooked(classroom, occupiedTarget, baseSeed);
  }, [classroom, occupiedTarget, selectedClass, shuffleTick]);

  const activeSeat = useMemo(() => {
    if (selectedSeatCode && !bookedSeatSet.has(selectedSeatCode) && classroom.allSeats.some((s) => s.code === selectedSeatCode)) {
      return selectedSeatCode;
    }
    const centerFirst = [...classroom.allSeats].sort((a, b) => a.colDistFromAisle - b.colDistFromAisle);
    return centerFirst.find((s) => !bookedSeatSet.has(s.code))?.code ?? '';
  }, [selectedSeatCode, bookedSeatSet, classroom]);

  const bandEstimate = useMemo(() => {
    const gap = Math.max(0.5, targetBand - currentBand);
    const totalHours = Math.round(gap * 110);
    const weeks = Math.max(4, Math.ceil(totalHours / hoursPerWeek));
    const recommended = courses.find((c) => c.category === 'IELTS') ?? courses[0];
    return { gap, totalHours, weeks, recommended };
  }, [currentBand, targetBand, hoursPerWeek, courses]);

  function handleSelectClass(cls: PublicClass) {
    setSelectedClassId(cls.id);
    setSelectedSeatCode('');
  }

  function handleSelectDayPair(pair: DayPairKey) {
    setDayPairFilter(pair);
    if (pair !== 'ALL') {
      const firstMatch = openClasses.find((c) => detectDayPair(c.schedule_text) === pair);
      if (firstMatch) {
        setSelectedClassId(firstMatch.id);
        setSelectedSeatCode('');
      }
    }
  }

  function openConsult(courseTitle?: string, noteText?: string) {
    setChatCourse(courseTitle);
    setChatNotes(noteText);
    setChatOpen(true);
  }

  return (
    <div className="aeon-root">
      <header className="aeon-header">
        <div className="aeon-wrap aeon-header-inner">
          <Link href="/landing-lab/aeon" className="aeon-wordmark">
            <span className="aeon-wordmark-box">ZLAB</span>
            <span>ACADEMY</span>
          </Link>
          <nav className="aeon-nav" aria-label="Điều hướng chính">
            <a href="#studio">Lịch &amp; Chỗ ngồi</a>
            <a href="#calculator">Tính Band</a>
            <Link href="/tests">Kho đề ({tests.length})</Link>
            <Link href="/schedule">Lịch đầy đủ</Link>
          </nav>
          <div className="aeon-header-actions">
            <a href="#studio" className="aeon-btn aeon-btn-black">Chọn lớp</a>
            <Link href="/login" className="aeon-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main className="aeon-wrap">
        {/* Editorial Split Hero */}
        <section className="aeon-hero-split">
          <div className="aeon-hero-copy">
            <span className="aeon-tag aeon-tag-lime">Mẫu 9 · AEON Square Academy</span>
            <h1>HỌC TIẾNG ANH CHỦ ĐỘNG, CHỌN LỊCH &amp; VỊ TRÍ NGỒI</h1>
            <p>{content.lead}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <a href="#studio" className="aeon-btn aeon-btn-black">
                <span>Chọn lịch &amp; chỗ ngồi</span>
                <ArrowRight size={15} aria-hidden="true" />
              </a>
              <Link href="/tests" className="aeon-btn">Thi thử miễn phí</Link>
            </div>
            <div className="aeon-stat-strip">
              <div className="aeon-stat-box">
                <strong>{openClasses.length}</strong>
                <span>Lớp đang mở</span>
              </div>
              <div className="aeon-stat-box">
                <strong>{courses.length}</strong>
                <span>Chương trình</span>
              </div>
              <div className="aeon-stat-box">
                <strong>{tests.length}</strong>
                <span>Đề thi miễn phí</span>
              </div>
            </div>
          </div>

          <div className="aeon-hero-visual">
            <div className="aeon-hero-backplate" aria-hidden="true" />
            <div className="aeon-hero-accent" aria-hidden="true" />
            <div className="aeon-hero-frame">
              <img src="/assets/demo/hero-classroom.jpg" alt="Không gian lớp học nhóm nhỏ tại ZLAB" />
            </div>
          </div>
        </section>

        {/* Day-Pair Schedule Strip */}
        <section id="studio" className="aeon-pair-bar" aria-label="Lọc theo cặp ngày học">
          <div>
            <strong style={{ fontSize: '1.05rem', textTransform: 'uppercase', display: 'block' }}>
              Chọn cặp ngày &amp; lớp học
            </strong>
            <span style={{ fontSize: '.84rem', color: 'var(--aeon-muted)' }}>
              Đang xem lịch: <strong>{DAY_PAIRS.find((p) => p.key === (dayPairFilter === 'ALL' ? activeDayPair : dayPairFilter))?.label}</strong>
            </span>
          </div>
          <div className="aeon-pair-strip" role="group" aria-label="Cặp ngày học trong tuần">
            {DAY_PAIRS.map((pair) => {
              const isHighlighted = dayPairFilter === pair.key || (dayPairFilter === 'ALL' && pair.key === activeDayPair);
              return (
                <button
                  key={pair.key}
                  type="button"
                  className="aeon-pair-btn"
                  aria-pressed={isHighlighted}
                  onClick={() => handleSelectDayPair(pair.key)}
                >
                  <span>{pair.label}</span>
                  <span className="aeon-pair-count">{pairCounts[pair.key]}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2-Column Interactive Class Studio */}
        <section className="aeon-studio">
          <div className="aeon-class-list" aria-label="Danh sách lớp đang mở">
            {visibleClasses.length > 0 ? (
              visibleClasses.map((cls) => {
                const isSelected = selectedClass?.id === cls.id;
                const seatsLeft = remainingSeats(cls);
                const pair = detectDayPair(cls.schedule_text);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    className="aeon-class-card"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectClass(cls)}
                  >
                    <div className="aeon-class-head">
                      <span>{pair} · {cls.level_label}</span>
                      <span>{cls.enrolled_count}/{cls.max_students} học viên</span>
                    </div>
                    <div className="aeon-class-body">
                      <div className="aeon-class-title">{cls.name}</div>
                      <div className="aeon-class-facts">
                        <span>Khóa: <strong>{cls.course_title}</strong></span>
                        <span>Học phí: <strong>{formatTuition(cls.tuition_fee)}</strong></span>
                        <span>Thời lượng: <strong>{cls.duration_text ?? 'Liên hệ'}</strong></span>
                      </div>
                      <div className="aeon-class-facts">
                        <span><CalendarDays size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {localDate(cls.start_date)}</span>
                        <span><Clock3 size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {cls.schedule_text}</span>
                      </div>
                      <progress className="aeon-progress" value={seatsLeft} max={cls.max_students} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.8rem', fontWeight: 700 }}>
                        <span>GV {cls.teacher_name}</span>
                        <span style={{ color: 'var(--aeon-purple)' }}>Còn {seatsLeft} chỗ</span>
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="aeon-block-box">
                <strong>Chưa có lớp khai giảng ở cặp ngày {dayPairFilter}</strong>
                <span style={{ fontSize: '.88rem', color: 'var(--aeon-muted)' }}>
                  Bạn có thể bấm “Tất cả lịch” để xem các lớp đang mở hoặc nhắn trung tâm xếp lịch riêng.
                </span>
                <button type="button" className="aeon-btn aeon-btn-black aeon-btn-sm" style={{ width: 'fit-content' }} onClick={() => setDayPairFilter('ALL')}>
                  Xem tất cả lịch
                </button>
              </div>
            )}
          </div>

          {selectedClass && (
            <div className="aeon-seat-panel">
              <div className="aeon-booking-banner">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span className="aeon-tag aeon-tag-lime">{activeDayPair}</span>
                  <span className="aeon-tag aeon-tag-amber">{selectedClass.max_students} chỗ tối đa</span>
                </div>
                <h2>{selectedClass.course_title} — {selectedClass.name}</h2>
                <div className="aeon-booking-meta">
                  <span><MapPin size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {selectedClass.campus}</span>
                  <span><Users size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Đang học: {occupiedTarget}/{selectedClass.max_students}</span>
                </div>
              </div>

              <div className="aeon-seat-stage">
                <div className="aeon-sim-controls">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={!previewFill ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'}
                      onClick={() => setPreviewFill(false)}
                    >
                      Thực tế ({selectedClass.enrolled_count}/{selectedClass.max_students})
                    </button>
                    <button
                      type="button"
                      className={previewFill ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'}
                      onClick={() => setPreviewFill(true)}
                    >
                      Mô phỏng 75%
                    </button>
                  </div>
                  <button
                    type="button"
                    className="aeon-btn aeon-btn-sm"
                    onClick={() => setShuffleTick((t) => t + 1)}
                    aria-label="Xếp lại ngẫu nhiên từ trung tâm"
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    <span>Xếp lại</span>
                  </button>
                </div>

                {/* Compact Teacher Board */}
                <div className="aeon-board-bar" aria-hidden="true" />
                <div className="aeon-board-label">Bảng giáo viên</div>

                {/* 2-Wing Classroom Seat Map with Center Aisle Line */}
                <div className="aeon-matrix" role="group" aria-label="Sơ đồ lớp học 2 dãy có lối đi giữa">
                  {classroom.rows.map((row) => (
                    <div key={row.letter} className="aeon-aisle-row">
                      <span className="aeon-row-letter">{row.letter}</span>
                      <div className="aeon-wing">
                        {row.left.map((seat) => {
                          const isBooked = bookedSeatSet.has(seat.code);
                          const isSelected = activeSeat === seat.code;
                          return (
                            <button
                              key={seat.code}
                              type="button"
                              disabled={isBooked}
                              style={!isBooked && !isSelected ? { background: seat.color } : undefined}
                              className={`aeon-seat ${isSelected ? 'aeon-seat-selected' : ''} ${isBooked ? 'aeon-seat-booked' : ''}`}
                              aria-pressed={isSelected}
                              aria-label={`Chỗ ${seat.code}${isBooked ? ' (Đã có học viên)' : ''}`}
                              onClick={() => setSelectedSeatCode(seat.code)}
                            >
                              {isBooked ? '×' : seat.code}
                            </button>
                          );
                        })}
                      </div>

                      <div className="aeon-aisle-divider" aria-hidden="true" />

                      <div className="aeon-wing">
                        {row.right.map((seat) => {
                          const isBooked = bookedSeatSet.has(seat.code);
                          const isSelected = activeSeat === seat.code;
                          return (
                            <button
                              key={seat.code}
                              type="button"
                              disabled={isBooked}
                              style={!isBooked && !isSelected ? { background: seat.color } : undefined}
                              className={`aeon-seat ${isSelected ? 'aeon-seat-selected' : ''} ${isBooked ? 'aeon-seat-booked' : ''}`}
                              aria-pressed={isSelected}
                              aria-label={`Chỗ ${seat.code}${isBooked ? ' (Đã có học viên)' : ''}`}
                              onClick={() => setSelectedSeatCode(seat.code)}
                            >
                              {isBooked ? '×' : seat.code}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Clean 3-Item Legend */}
                <div className="aeon-legend-3">
                  <div className="aeon-legend-item">
                    <span className="aeon-swatch" style={{ background: '#73e5ea' }} />
                    <span>Còn trống</span>
                  </div>
                  <div className="aeon-legend-item">
                    <span className="aeon-swatch" style={{ background: '#0d0d0d', color: '#fff' }}>✓</span>
                    <span>Đang chọn</span>
                  </div>
                  <div className="aeon-legend-item">
                    <span className="aeon-swatch" style={{ background: '#e3e3e3', color: '#6b6b6b' }}>×</span>
                    <span>Đã đăng ký</span>
                  </div>
                </div>
              </div>

              <div className="aeon-summary-bar">
                <div>
                  <div style={{ fontSize: '.78rem', fontWeight: 700, color: 'var(--aeon-muted)', textTransform: 'uppercase' }}>
                    {selectedClass.name} · {activeDayPair}
                  </div>
                  <div className="aeon-summary-value">
                    {activeSeat ? `Vị trí ${activeSeat}` : 'Chưa chọn chỗ'} · {formatTuition(selectedClass.tuition_fee)}
                  </div>
                </div>
                <button
                  type="button"
                  className="aeon-btn aeon-btn-black aeon-btn-lg"
                  onClick={() =>
                    openConsult(
                      selectedClass.course_title,
                      `Lớp ${selectedClass.name} (${activeDayPair})${activeSeat ? ` · Vị trí ${activeSeat}` : ''}`
                    )
                  }
                >
                  GIỮ CHỖ &amp; HỌC THỬ
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Compact Square Band-Target Estimator */}
        <section id="calculator" className="aeon-calc-grid">
          <div style={{ display: 'grid', gap: 10 }}>
            <span className="aeon-tag aeon-tag-amber">Công cụ ước tính lộ trình</span>
            <h2 style={{ margin: 0, fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)', fontWeight: 800, textTransform: 'uppercase' }}>
              TÍNH NHANH THỜI GIAN ĐẠT BAND MỤC TIÊU
            </h2>
            <p style={{ margin: 0, color: 'var(--aeon-muted)', lineHeight: 1.6 }}>
              Chọn trình độ hiện tại, mục tiêu và số giờ học/tuần để xem lộ trình dự kiến từ dữ liệu ZLAB.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {[
                { label: '4.5 → 6.0', from: 4.5, to: 6.0, hrs: 8 },
                { label: '5.0 → 6.5', from: 5.0, to: 6.5, hrs: 10 },
                { label: '5.5 → 7.0', from: 5.5, to: 7.0, hrs: 12 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={currentBand === p.from && targetBand === p.to ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'}
                  onClick={() => { setCurrentBand(p.from); setTargetBand(p.to); setHoursPerWeek(p.hrs); }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="aeon-block-box">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <label className="aeon-field">
                <span>Band hiện tại</span>
                <select value={currentBand} onChange={(e) => {
                  const next = Number(e.target.value);
                  setCurrentBand(next);
                  if (targetBand <= next) setTargetBand(Math.min(8.5, next + 1));
                }}>
                  {[4.0, 4.5, 5.0, 5.5, 6.0, 6.5].map((b) => <option key={b} value={b}>IELTS {b.toFixed(1)}</option>)}
                </select>
              </label>
              <label className="aeon-field">
                <span>Band mục tiêu</span>
                <select value={targetBand} onChange={(e) => setTargetBand(Number(e.target.value))}>
                  {[5.5, 6.0, 6.5, 7.0, 7.5, 8.0].map((b) => <option key={b} value={b} disabled={b <= currentBand}>IELTS {b.toFixed(1)}</option>)}
                </select>
              </label>
            </div>
            <label className="aeon-field">
              <span>Thời gian học/tuần ({hoursPerWeek} giờ)</span>
              <input type="range" min={4} max={20} step={2} value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} />
            </label>
            <div style={{ background: '#ffffff', padding: '12px 14px', borderLeft: '4px solid #707efa', display: 'grid', gap: 4 }}>
              <strong>Ước tính: ~{bandEstimate.weeks} tuần (+{bandEstimate.gap.toFixed(1)} Band · {bandEstimate.totalHours} giờ)</strong>
              <span style={{ fontSize: '.86rem', color: 'var(--aeon-muted)' }}>
                Khóa gợi ý: {bandEstimate.recommended?.title ?? 'IELTS'} · {formatTuition(bandEstimate.recommended?.tuition_fee ?? null)}
              </span>
            </div>
            <button type="button" className="aeon-btn aeon-btn-black" onClick={() => openConsult(bandEstimate.recommended?.title)}>
              <Sparkles size={15} aria-hidden="true" />
              <span>Nhận kế hoạch Band {targetBand.toFixed(1)}</span>
            </button>
          </div>
        </section>

        {/* Sharp Square ZLAB Book Strip */}
        <section style={{ padding: '32px 0 8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className="aeon-tag aeon-tag-pink">ZLAB Teen Edition</span>
              <h2 style={{ margin: '8px 0 0', fontSize: '1.4rem', fontWeight: 800, textTransform: 'uppercase' }}>
                BỘ SÁCH LUYỆN ĐỀ MIỄN PHÍ
              </h2>
            </div>
            <Link href="/tests" className="aeon-btn aeon-btn-black">Mở kho đề ({tests.length})</Link>
          </div>

          <div className="aeon-books-grid">
            {ZLAB_BOOK_SERIES.map((book, idx) => {
              const bgColors = ['#707efa', '#cefa69', '#73e5ea', '#e476fa'];
              return (
                <Link key={book.id} href={book.href} className="aeon-book-card">
                  <div className="aeon-book-stage" style={{ background: bgColors[idx % bgColors.length] }}>
                    <div className="aeon-book-cover">
                      <img src={book.coverSrc} alt={book.seriesTitle} />
                    </div>
                  </div>
                  <strong style={{ fontSize: '.92rem', textTransform: 'uppercase' }}>{book.shortTitle}</strong>
                  <span style={{ fontSize: '.8rem', color: 'var(--aeon-muted)' }}>{book.audienceTag}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="aeon-footer">
        <div className="aeon-wrap">
          <div className="aeon-footer-links">
            <Link href="/courses">Khóa học</Link>
            <Link href="/schedule">Lịch khai giảng</Link>
            <Link href="/tests">Kho đề miễn phí</Link>
            <Link href="/blog">Bài viết học thuật</Link>
            <Link href="/landing-lab/widgets">8 Widget Tương tác</Link>
          </div>
          <div style={{ fontSize: '.88rem', color: 'rgba(255,255,255,.72)' }}>
            {content.address} · Hotline {content.phone}
          </div>
          <div className="aeon-footer-mega">ZLAB ACADEMY</div>
        </div>
      </footer>

      <ConceptSwitcher current="aeon" />
      <ConsultPopup
        open={chatOpen}
        onOpenChange={setChatOpen}
        courses={courses}
        preselectedCourse={chatCourse}
        preselectedNotes={chatNotes}
      />
    </div>
  );
}
