'use client';

import { ArrowRight, CalendarDays, Clock3, MapPin, Plus, RefreshCw, Sparkles, Users } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { extractRoomCode, getRoomSpec } from '@/lib/timetable/rooms';
import type { CourseCategory } from '@/lib/types/zlab';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';
import { ZLAB_BOOK_SERIES } from './zlab-books';
import './aeon-landing.css';

type DayPairKey = 'ALL' | 'T2-T4' | 'T3-T5' | 'T4-T6' | 'T7-CN';
type SizeFilter = 'ALL' | 'SMALL' | 'LARGE';

const DAY_PAIRS: { key: DayPairKey; label: string }[] = [
  { key: 'ALL', label: 'Tất cả lịch' },
  { key: 'T2-T4', label: 'T2 – T4' },
  { key: 'T3-T5', label: 'T3 – T5' },
  { key: 'T4-T6', label: 'T4 – T6' },
  { key: 'T7-CN', label: 'T7 – CN' },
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
  isFlex: boolean;
}

interface ClassroomLayout {
  rows: { letter: string; color: string; isFlexRow: boolean; left: SeatCell[]; right: SeatCell[] }[];
  allSeats: SeatCell[];
}

function buildClassroomSeats(maxStudents: number, flexExtraSeats: number): ClassroomLayout {
  const standardTotal = Math.max(6, Math.min(28, maxStudents || 12));
  const perSide = standardTotal <= 16 ? 2 : 3;
  const seatsPerRow = perSide * 2;
  const rowCount = Math.ceil(standardTotal / seatsPerRow);

  const rows: ClassroomLayout['rows'] = [];
  const allSeats: SeatCell[] = [];
  let remaining = standardTotal;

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
        isFlex: false,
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
        isFlex: false,
      };
      right.push(cell);
      allSeats.push(cell);
    }

    rows.push({ letter, color, isFlexRow: false, left, right });
    remaining -= rowCapacity;
  }

  if (flexExtraSeats > 0) {
    const flexLeftCount = Math.ceil(flexExtraSeats / 2);
    const flexRightCount = flexExtraSeats - flexLeftCount;
    const left: SeatCell[] = [];
    const right: SeatCell[] = [];
    for (let i = 0; i < flexLeftCount; i += 1) {
      const cell: SeatCell = {
        code: `+${i + 1}`,
        rowIdx: rowCount,
        colDistFromAisle: flexLeftCount - 1 - i,
        color: '#fadc65',
        isFlex: true,
      };
      left.push(cell);
      allSeats.push(cell);
    }
    for (let j = 0; j < flexRightCount; j += 1) {
      const cell: SeatCell = {
        code: `+${flexLeftCount + j + 1}`,
        rowIdx: rowCount,
        colDistFromAisle: j,
        color: '#fadc65',
        isFlex: true,
      };
      right.push(cell);
      allSeats.push(cell);
    }
    rows.push({ letter: '+', color: '#fadc65', isFlexRow: true, left, right });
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
  const standardSeats = layout.allSeats.filter((s) => !s.isFlex);
  const flexSeats = layout.allSeats.filter((s) => s.isFlex);
  const centerRow = Math.max(0, (layout.rows.filter((r) => !r.isFlexRow).length - 1) / 2);

  const scoredStandard = standardSeats.map((seat) => {
    const dist = Math.hypot(seat.rowIdx - centerRow, seat.colDistFromAisle * 0.9);
    return { code: seat.code, score: dist + rand() * 0.95 };
  });
  scoredStandard.sort((a, b) => a.score - b.score);

  const chosen = scoredStandard.slice(0, Math.min(target, standardSeats.length)).map((s) => s.code);
  const overflowNeeded = target - chosen.length;
  if (overflowNeeded > 0) {
    for (let i = 0; i < Math.min(overflowNeeded, flexSeats.length); i += 1) {
      chosen.push(flexSeats[i].code);
    }
  }
  return new Set(chosen);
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
  const [catFilter, setCatFilter] = useState<'ALL' | CourseCategory>('ALL');
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>('ALL');
  const [showAllMobile, setShowAllMobile] = useState(false);

  const [selectedClassId, setSelectedClassId] = useState<string>(openClasses[0]?.id ?? classes[0]?.id ?? '');
  const [previewFill, setPreviewFill] = useState(false);
  const [manualFlexOn, setManualFlexOn] = useState(false);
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
    return openClasses.filter((cls) => {
      if (dayPairFilter !== 'ALL' && detectDayPair(cls.schedule_text) !== dayPairFilter) return false;
      if (catFilter !== 'ALL' && cls.category !== catFilter) return false;
      if (sizeFilter === 'SMALL' && cls.max_students > 16) return false;
      if (sizeFilter === 'LARGE' && cls.max_students <= 16) return false;
      return true;
    });
  }, [openClasses, dayPairFilter, catFilter, sizeFilter]);

  const selectedClass = useMemo(
    () => openClasses.find((c) => c.id === selectedClassId) ?? visibleClasses[0] ?? openClasses[0] ?? classes[0],
    [openClasses, visibleClasses, classes, selectedClassId]
  );

  const activeDayPair = selectedClass ? detectDayPair(selectedClass.schedule_text) : 'T2-T4';
  const roomCode = selectedClass ? extractRoomCode(selectedClass.schedule_text) : null;
  const roomSpec = getRoomSpec(roomCode);
  const maxFlexAllowed = roomSpec?.maxFlexExtra ?? 2;

  const isNaturalOverflow = Boolean(selectedClass && selectedClass.enrolled_count >= selectedClass.max_students);
  const flexExtraSeats = manualFlexOn || isNaturalOverflow
    ? Math.max(maxFlexAllowed, selectedClass ? Math.max(0, selectedClass.enrolled_count - selectedClass.max_students + 1) : 2)
    : 0;

  const classroom = useMemo(
    () => buildClassroomSeats(selectedClass?.max_students ?? 12, flexExtraSeats),
    [selectedClass, flexExtraSeats]
  );

  const occupiedTarget = useMemo(() => {
    if (!selectedClass) return 0;
    if (previewFill) return Math.max(1, Math.round(selectedClass.max_students * 0.8));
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
    const centerFirst = [...classroom.allSeats].sort((a, b) => Number(a.isFlex) - Number(b.isFlex) || a.colDistFromAisle - b.colDistFromAisle);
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
    setManualFlexOn(false);
  }

  function handleSelectDayPair(pair: DayPairKey) {
    setDayPairFilter(pair);
    if (pair !== 'ALL') {
      const firstMatch = openClasses.find((c) => detectDayPair(c.schedule_text) === pair);
      if (firstMatch) {
        setSelectedClassId(firstMatch.id);
        setSelectedSeatCode('');
        setManualFlexOn(false);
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
                <span>Xem {openClasses.length} lớp đang mở</span>
                <ArrowRight size={15} aria-hidden="true" />
              </a>
              <Link href="/tests" className="aeon-btn">Thi thử miễn phí</Link>
            </div>
            <div className="aeon-stat-strip">
              <div className="aeon-stat-box">
                <strong>4 Tầng · 7 Phòng</strong>
                <span>4 nhỏ (12–16) · 3 lớn (24–26)</span>
              </div>
              <div className="aeon-stat-box">
                <strong>{openClasses.length} Lớp mở</strong>
                <span>Kín lịch T2–CN</span>
              </div>
              <div className="aeon-stat-box">
                <strong>+{maxFlexAllowed} Ghế phụ</strong>
                <span>Hỗ trợ ghép thêm khi đầy</span>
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

        {/* Facility Strip */}
        <section className="aeon-facility-strip" aria-label="Quy mô phòng học 4 tầng">
          <div className="aeon-facility-tile" style={{ borderLeftColor: '#cefa69' }}>
            <strong>Tầng 1 · P101, P102</strong>
            <span>2 phòng nhỏ (12–14 học viên)</span>
          </div>
          <div className="aeon-facility-tile" style={{ borderLeftColor: '#73e5ea' }}>
            <strong>Tầng 2 · P201, P202</strong>
            <span>2 phòng nhỏ (14–16 học viên)</span>
          </div>
          <div className="aeon-facility-tile" style={{ borderLeftColor: '#707efa' }}>
            <strong>Tầng 3 · P301, P302</strong>
            <span>2 phòng lớn (24–26 học viên)</span>
          </div>
          <div className="aeon-facility-tile" style={{ borderLeftColor: '#e476fa' }}>
            <strong>Tầng 4 · Hội trường P401</strong>
            <span>Phòng lớn 26 chỗ (+4 ghế phụ)</span>
          </div>
        </section>

        {/* Day-Pair Schedule Strip */}
        <section id="studio" className="aeon-pair-bar" aria-label="Lọc theo cặp ngày học">
          <div>
            <strong style={{ fontSize: '1.05rem', textTransform: 'uppercase', display: 'block' }}>
              Chọn cặp ngày &amp; lớp học ({visibleClasses.length} lớp khớp)
            </strong>
            <span style={{ fontSize: '.84rem', color: 'var(--aeon-muted)' }}>
              Lớp đang xem: <strong>{selectedClass?.name}</strong> ({activeDayPair})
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

        {/* Sub-filters: Course Category + Room Size */}
        <div className="aeon-subfilters">
          <div className="aeon-subfilter-group" role="group" aria-label="Lọc theo chương trình">
            <button type="button" className={catFilter === 'ALL' ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'} onClick={() => setCatFilter('ALL')}>
              Tất cả môn
            </button>
            {(Object.keys(categories) as CourseCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                className={catFilter === key ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'}
                onClick={() => setCatFilter(key)}
              >
                {categories[key]}
              </button>
            ))}
          </div>

          <div className="aeon-subfilter-group" role="group" aria-label="Lọc theo quy mô phòng">
            <button type="button" className={sizeFilter === 'ALL' ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'} onClick={() => setSizeFilter('ALL')}>
              Mọi phòng
            </button>
            <button type="button" className={sizeFilter === 'SMALL' ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'} onClick={() => setSizeFilter('SMALL')}>
              Phòng nhỏ (12–16)
            </button>
            <button type="button" className={sizeFilter === 'LARGE' ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'} onClick={() => setSizeFilter('LARGE')}>
              Phòng lớn (24–26)
            </button>
          </div>
        </div>

        {/* 2-Column Interactive Class Studio */}
        <section className="aeon-studio">
          <div>
            <div className="aeon-class-list" aria-label="Danh sách lớp đang mở">
              {visibleClasses.length > 0 ? (
                (showAllMobile ? visibleClasses : visibleClasses.slice(0, 8)).map((cls) => {
                  const isSelected = selectedClass?.id === cls.id;
                  const seatsLeft = remainingSeats(cls);
                  const pair = detectDayPair(cls.schedule_text);
                  const rCode = extractRoomCode(cls.schedule_text);
                  const spec = getRoomSpec(rCode);
                  const isOverflow = cls.enrolled_count > cls.max_students;
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      className="aeon-class-card"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectClass(cls)}
                    >
                      <div className="aeon-class-head">
                        <span>{pair} · {spec ? `Tầng ${spec.floor} (${spec.code})` : cls.level_label}</span>
                        <span>{cls.enrolled_count}/{cls.max_students} HV</span>
                      </div>
                      <div className="aeon-class-body">
                        <div className="aeon-class-title">{cls.name}</div>
                        <div className="aeon-class-facts">
                          <span><strong>{cls.course_title}</strong></span>
                          <span>Học phí <strong>{formatTuition(cls.tuition_fee)}</strong></span>
                        </div>
                        <div className="aeon-class-facts">
                          <span><CalendarDays size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {localDate(cls.start_date)}</span>
                          <span><Clock3 size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {cls.schedule_text}</span>
                        </div>
                        <progress className="aeon-progress" value={Math.min(cls.max_students, seatsLeft)} max={cls.max_students} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.78rem', fontWeight: 700 }}>
                          <span>GV {cls.teacher_name}</span>
                          {isOverflow ? (
                            <span style={{ color: '#9b1c1c' }}>Đã kê +{cls.enrolled_count - cls.max_students} ghế phụ</span>
                          ) : seatsLeft === 0 ? (
                            <span style={{ color: '#9b1c1c' }}>Đủ {cls.max_students} chỗ (kê thêm được)</span>
                          ) : (
                            <span style={{ color: 'var(--aeon-purple)' }}>Còn {seatsLeft} chỗ</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="aeon-block-box">
                  <strong>Không có lớp khớp bộ lọc hiện tại</strong>
                  <button
                    type="button"
                    className="aeon-btn aeon-btn-black aeon-btn-sm"
                    style={{ width: 'fit-content' }}
                    onClick={() => { setDayPairFilter('ALL'); setCatFilter('ALL'); setSizeFilter('ALL'); }}
                  >
                    Đặt lại bộ lọc
                  </button>
                </div>
              )}
            </div>
            {visibleClasses.length > 8 && (
              <button
                type="button"
                className="aeon-btn aeon-btn-sm"
                style={{ width: '100%', marginTop: 10 }}
                onClick={() => setShowAllMobile((v) => !v)}
              >
                {showAllMobile ? 'Thu gọn danh sách' : `Xem thêm ${visibleClasses.length - 8} lớp nữa`}
              </button>
            )}
          </div>

          {selectedClass && (
            <div className="aeon-seat-panel">
              <div className="aeon-booking-banner">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <span className="aeon-tag aeon-tag-lime">{activeDayPair}</span>
                  <span className="aeon-tag aeon-tag-amber">
                    {roomSpec ? `Tầng ${roomSpec.floor} · ${roomSpec.code} (${roomSpec.sizeTier === 'SMALL' ? 'Phòng nhỏ' : 'Phòng lớn'})` : `${selectedClass.max_students} chỗ`}
                  </span>
                </div>
                <h2>{selectedClass.course_title} — {selectedClass.name}</h2>
                <div className="aeon-booking-meta">
                  <span><MapPin size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {selectedClass.campus}</span>
                  <span><Users size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Sĩ số: {occupiedTarget}/{selectedClass.max_students}{flexExtraSeats > 0 ? ` (+${flexExtraSeats} ghế phụ)` : ''}</span>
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
                      Mô phỏng 80%
                    </button>
                    <button
                      type="button"
                      className={flexExtraSeats > 0 ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'}
                      onClick={() => setManualFlexOn((v) => !v)}
                    >
                      <Plus size={13} aria-hidden="true" />
                      <span>Kê thêm ghế</span>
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

                {/* 2-Wing Classroom Seat Map with Center Aisle Line (Zero Scrollbar) */}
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
                              style={!isBooked && !isSelected && !seat.isFlex ? { background: seat.color } : undefined}
                              className={`aeon-seat ${seat.isFlex ? 'aeon-seat-flex' : ''} ${isSelected ? 'aeon-seat-selected' : ''} ${isBooked ? 'aeon-seat-booked' : ''}`}
                              aria-pressed={isSelected}
                              aria-label={`Chỗ ${seat.code}${seat.isFlex ? ' (Ghế phụ)' : ''}${isBooked ? ' (Đã có học viên)' : ''}`}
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
                              style={!isBooked && !isSelected && !seat.isFlex ? { background: seat.color } : undefined}
                              className={`aeon-seat ${seat.isFlex ? 'aeon-seat-flex' : ''} ${isSelected ? 'aeon-seat-selected' : ''} ${isBooked ? 'aeon-seat-booked' : ''}`}
                              aria-pressed={isSelected}
                              aria-label={`Chỗ ${seat.code}${seat.isFlex ? ' (Ghế phụ)' : ''}${isBooked ? ' (Đã có học viên)' : ''}`}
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

                {/* Clean Legend */}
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
                  {flexExtraSeats > 0 && (
                    <div className="aeon-legend-item">
                      <span className="aeon-swatch" style={{ background: '#fadc65', border: '2px dashed #0d0d0d' }}>+</span>
                      <span>Ghế phụ kê thêm</span>
                    </div>
                  )}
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
