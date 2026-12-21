'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, CalendarDays, CheckCircle, Clock3, MapPin, Menu, Plus, RefreshCw, Send, Users, X } from 'lucide-react';
import { extractRoomCode, getRoomSpec } from '@/lib/timetable/rooms';
import type { CourseCategory } from '@/lib/types/zlab';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse,
} from '@/lib/public/shared';
import { Piece } from './Collage';
import s from './puzzle-schedule.module.css';

type DayPairKey = 'ALL' | 'T2-T4' | 'T3-T5' | 'T4-T6' | 'T7-CN';
type SizeFilter = 'ALL' | 'SMALL' | 'LARGE';

const DAY_PAIRS: { key: DayPairKey; label: string }[] = [
  { key: 'ALL', label: 'Tất cả lịch' },
  { key: 'T2-T4', label: 'T2 – T4' },
  { key: 'T3-T5', label: 'T3 – T5' },
  { key: 'T4-T6', label: 'T4 – T6' },
  { key: 'T7-CN', label: 'T7 – CN' },
];

const COURSE_PAPER: Record<string, string> = {
  THCS_THPT: '#FFEA85',
  CAMBRIDGE: '#D7C6FF',
  IELTS: '#99EBD8',
  TOAN_VAN: '#E5F3FF',
};

const ROW_COLORS = ['#99ebd8', '#d7c6ff', '#ffea85', '#ffb884', '#8be1b3'];

function detectDayPair(scheduleText: string): Exclude<DayPairKey, 'ALL'> {
  const txt = scheduleText.toLowerCase();
  if (txt.includes('thứ 7') || txt.includes('chủ nhật') || txt.includes('t7') || txt.includes('cn')) return 'T7-CN';
  if (txt.includes('thứ 3') || txt.includes('thứ 5') || txt.includes('t3') || txt.includes('t5')) return 'T3-T5';
  if (txt.includes('thứ 6') || txt.includes('t6')) return 'T4-T6';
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
  rows: { letter: string; isFlexRow: boolean; left: SeatCell[]; right: SeatCell[] }[];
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
      const cell: SeatCell = { code: `${letter}${i + 1}`, rowIdx: r, colDistFromAisle: leftCount - 1 - i, color, isFlex: false };
      left.push(cell);
      allSeats.push(cell);
    }

    const right: SeatCell[] = [];
    for (let j = 0; j < rightCount; j += 1) {
      const cell: SeatCell = { code: `${letter}${leftCount + j + 1}`, rowIdx: r, colDistFromAisle: j, color, isFlex: false };
      right.push(cell);
      allSeats.push(cell);
    }

    rows.push({ letter, isFlexRow: false, left, right });
    remaining -= rowCapacity;
  }

  if (flexExtraSeats > 0) {
    const flexLeft = Math.ceil(flexExtraSeats / 2);
    const flexRight = flexExtraSeats - flexLeft;
    const left: SeatCell[] = [];
    const right: SeatCell[] = [];
    for (let i = 0; i < flexLeft; i += 1) {
      const cell: SeatCell = { code: `+${i + 1}`, rowIdx: rowCount, colDistFromAisle: flexLeft - 1 - i, color: '#ffea85', isFlex: true };
      left.push(cell);
      allSeats.push(cell);
    }
    for (let j = 0; j < flexRight; j += 1) {
      const cell: SeatCell = { code: `+${flexLeft + j + 1}`, rowIdx: rowCount, colDistFromAisle: j, color: '#ffea85', isFlex: true };
      right.push(cell);
      allSeats.push(cell);
    }
    rows.push({ letter: '+', isFlexRow: true, left, right });
  }

  return { rows, allSeats };
}

function computeCenterOutwardBooked(layout: ClassroomLayout, occupiedCount: number, seed: number): Set<string> {
  const target = Math.max(0, Math.min(layout.allSeats.length - 1, occupiedCount));
  if (target === 0) return new Set();

  const rand = mulberry32(seed);
  const standardSeats = layout.allSeats.filter((seat) => !seat.isFlex);
  const flexSeats = layout.allSeats.filter((seat) => seat.isFlex);
  const centerRow = Math.max(0, (layout.rows.filter((r) => !r.isFlexRow).length - 1) / 2);

  const scored = standardSeats.map((seat) => ({
    code: seat.code,
    score: Math.hypot(seat.rowIdx - centerRow, seat.colDistFromAisle * 0.9) + rand() * 0.95,
  }));
  scored.sort((a, b) => a.score - b.score);

  const chosen = scored.slice(0, Math.min(target, standardSeats.length)).map((item) => item.code);
  const overflow = target - chosen.length;
  if (overflow > 0) {
    for (let i = 0; i < Math.min(overflow, flexSeats.length); i += 1) {
      chosen.push(flexSeats[i].code);
    }
  }
  return new Set(chosen);
}

export default function PuzzleScheduleStudio({
  classes,
  courses,
  contact,
  initialCategory,
  initialCourse,
}: {
  classes: PublicClass[];
  courses: PublicCourse[];
  contact: LandingContent;
  initialCategory?: CourseCategory;
  initialCourse?: string;
}) {
  const openClasses = useMemo(() => classes.filter((item) => item.status === 'OPEN'), [classes]);

  const defaultSelectedClass = useMemo(() => {
    if (initialCourse) {
      const exact = openClasses.find((c) => c.course_title.toLowerCase() === initialCourse.toLowerCase());
      if (exact) return exact;
    }
    if (initialCategory) {
      const byCat = openClasses.find((c) => c.category === initialCategory);
      if (byCat) return byCat;
    }
    return openClasses[0] ?? classes[0];
  }, [openClasses, classes, initialCategory, initialCourse]);

  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function outside(event: Event) {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [menuOpen]);

  const [dayPairFilter, setDayPairFilter] = useState<DayPairKey>('ALL');
  const [catFilter, setCatFilter] = useState<'ALL' | CourseCategory>(initialCategory ?? 'ALL');
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>('ALL');
  const [showAllMobile, setShowAllMobile] = useState(false);

  const [selectedClassId, setSelectedClassId] = useState<string>(defaultSelectedClass?.id ?? '');
  const [previewFill, setPreviewFill] = useState(false);
  const [manualFlexOn, setManualFlexOn] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(1);
  const [selectedSeatCode, setSelectedSeatCode] = useState<string>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCourse, setLeadCourse] = useState(defaultSelectedClass?.course_title ?? courses[0]?.title ?? 'IELTS');
  const [leadNotes, setLeadNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sentDone, setSentDone] = useState(false);
  const [sendError, setSendError] = useState('');

  const pairCounts = useMemo(() => {
    const map: Record<DayPairKey, number> = { ALL: 0, 'T2-T4': 0, 'T3-T5': 0, 'T4-T6': 0, 'T7-CN': 0 };
    for (const cls of openClasses) {
      if (catFilter !== 'ALL' && cls.category !== catFilter) continue;
      if (sizeFilter === 'SMALL' && cls.max_students > 16) continue;
      if (sizeFilter === 'LARGE' && cls.max_students <= 16) continue;
      map.ALL += 1;
      map[detectDayPair(cls.schedule_text)] += 1;
    }
    return map;
  }, [openClasses, catFilter, sizeFilter]);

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
    if (selectedSeatCode && !bookedSeatSet.has(selectedSeatCode) && classroom.allSeats.some((seat) => seat.code === selectedSeatCode)) {
      return selectedSeatCode;
    }
    const centerFirst = [...classroom.allSeats].sort((a, b) => Number(a.isFlex) - Number(b.isFlex) || a.colDistFromAisle - b.colDistFromAisle);
    return centerFirst.find((seat) => !bookedSeatSet.has(seat.code))?.code ?? '';
  }, [selectedSeatCode, bookedSeatSet, classroom]);

  function handleSelectClass(cls: PublicClass) {
    setSelectedClassId(cls.id);
    setSelectedSeatCode('');
    setManualFlexOn(false);
  }

  function handleSelectCategory(nextCat: 'ALL' | CourseCategory) {
    setCatFilter(nextCat);
    const firstMatch = openClasses.find((c) => nextCat === 'ALL' || c.category === nextCat);
    if (firstMatch) {
      setSelectedClassId(firstMatch.id);
      setSelectedSeatCode('');
      setManualFlexOn(false);
    }
  }

  function handleSelectDayPair(pair: DayPairKey) {
    setDayPairFilter(pair);
    if (pair !== 'ALL') {
      const firstMatch = openClasses.find(
        (c) => detectDayPair(c.schedule_text) === pair && (catFilter === 'ALL' || c.category === catFilter)
      );
      if (firstMatch) {
        setSelectedClassId(firstMatch.id);
        setSelectedSeatCode('');
        setManualFlexOn(false);
      }
    }
  }

  function openReserveModal() {
    if (!selectedClass) return;
    setLeadCourse(selectedClass.course_title);
    setLeadNotes(`Lớp ${selectedClass.name} (${activeDayPair})${activeSeat ? ` · Vị trí ${activeSeat}` : ''}`);
    setSentDone(false);
    setSendError('');
    setModalOpen(true);
  }

  async function submitLead(event: FormEvent) {
    event.preventDefault();
    if (!leadName.trim() || !leadPhone.trim()) {
      setSendError('Vui lòng nhập đầy đủ họ tên và số điện thoại.');
      return;
    }
    setSending(true);
    setSendError('');
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: leadName.trim(),
          phone: leadPhone.trim(),
          course_interest: leadCourse,
          notes: leadNotes.trim() || undefined,
          source_page: '/schedule/puzzle',
        }),
      });
      if (!res.ok) throw new Error('Chưa gửi được yêu cầu. Vui lòng thử lại.');
      setSentDone(true);
      setLeadName('');
      setLeadPhone('');
    } catch (reason) {
      setSendError(reason instanceof Error ? reason.message : 'Chưa gửi được yêu cầu.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <header
        className={s.header}
        ref={headerRef}
        onKeyDown={(e) => {
          if (menuOpen && e.key === 'Escape') {
            setMenuOpen(false);
            toggleRef.current?.focus();
          }
        }}
      >
        <Link href="/landing-lab/puzzle" onClick={() => setMenuOpen(false)} aria-label="ZLAB Puzzle – Trang chủ">
          <img src="/assets/logo-zlab.png" alt="ZLAB" />
        </Link>
        <button
          type="button"
          className={s.toggle}
          ref={toggleRef}
          aria-controls="puzzle-schedule-menu"
          aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav id="puzzle-schedule-menu" className={menuOpen ? s.open : ''} aria-label="Điều hướng lịch học">
          <Link href="/landing-lab/puzzle" onClick={() => setMenuOpen(false)}>Trang Puzzle</Link>
          <Link href="/courses" onClick={() => setMenuOpen(false)}>Khóa học</Link>
          <Link href="/schedule/puzzle" aria-current="page" onClick={() => setMenuOpen(false)}>Lịch &amp; Chọn chỗ</Link>
          <Link href="/tests" onClick={() => setMenuOpen(false)}>Kho đề</Link>
          <Link href="/schedule" onClick={() => setMenuOpen(false)}>Bản AEON</Link>
        </nav>
        <Link className={s.dark} href="/login" onClick={() => setMenuOpen(false)}>
          Đăng nhập <ArrowUpRight size={17} />
        </Link>
      </header>

      <main className={s.wrap}>
        <section className={s.hero}>
          <div className={s.heroCopy}>
            <h1>
              Lịch khai giảng &amp; <em>chọn chỗ ngồi</em>
            </h1>
            <p>
              Chọn cặp ngày, lọc theo chương trình bạn quan tâm và chạm vào vị trí ngồi trên sơ đồ để đặt lịch học thử tại ZLAB Nhà Bè.
            </p>
            <div className={s.heroActions}>
              <Link href="/landing-lab/puzzle" className={s.pillLink}>← Quay lại ZLAB Puzzle</Link>
              <Link href="/schedule" className={s.pillLink}>Xem bản AEON tối giản</Link>
            </div>
          </div>
          <Piece className={s.heroPiece} />
        </section>

        <section className={s.pairBar} aria-label="Lọc theo cặp ngày học">
          <div>
            <strong style={{ fontSize: '17px', display: 'block' }}>
              Chọn cặp ngày &amp; lớp học ({visibleClasses.length} lớp khớp)
            </strong>
            <span style={{ fontSize: '14px', color: 'var(--slate)' }}>
              Lớp đang xem: <strong>{selectedClass?.name}</strong> ({activeDayPair})
            </span>
          </div>
          <div className={s.pairStrip} role="group" aria-label="Cặp ngày học trong tuần">
            {DAY_PAIRS.map((pair) => {
              const isHighlighted = dayPairFilter === pair.key || (dayPairFilter === 'ALL' && pair.key === activeDayPair);
              return (
                <button
                  key={pair.key}
                  type="button"
                  className={s.pairBtn}
                  aria-pressed={isHighlighted}
                  onClick={() => handleSelectDayPair(pair.key)}
                >
                  <span>{pair.label}</span>
                  <span className={s.pairCount}>{pairCounts[pair.key]}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className={s.subFilters}>
          <div className={s.chipGroup} role="group" aria-label="Lọc theo chương trình">
            <button
              type="button"
              className={s.chipBtn}
              aria-pressed={catFilter === 'ALL'}
              onClick={() => handleSelectCategory('ALL')}
            >
              Tất cả môn
            </button>
            {(Object.keys(categories) as CourseCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                className={s.chipBtn}
                aria-pressed={catFilter === key}
                onClick={() => handleSelectCategory(key)}
              >
                {categories[key]}
              </button>
            ))}
          </div>

          <div className={s.chipGroup} role="group" aria-label="Lọc theo quy mô phòng">
            <button type="button" className={s.chipBtn} aria-pressed={sizeFilter === 'ALL'} onClick={() => setSizeFilter('ALL')}>
              Mọi phòng
            </button>
            <button type="button" className={s.chipBtn} aria-pressed={sizeFilter === 'SMALL'} onClick={() => setSizeFilter('SMALL')}>
              Phòng nhỏ (12–16)
            </button>
            <button type="button" className={s.chipBtn} aria-pressed={sizeFilter === 'LARGE'} onClick={() => setSizeFilter('LARGE')}>
              Phòng lớn (24–26)
            </button>
          </div>
        </div>

        <section className={s.studio}>
          <div>
            <div className={s.classList} aria-label="Danh sách lớp đang mở">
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
                      className={s.classCard}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectClass(cls)}
                    >
                      <div className={s.cardTop}>
                        <span className={s.paperPill} style={{ background: COURSE_PAPER[cls.category] ?? '#E5F3FF' }}>
                          {pair} · {spec ? `Tầng ${spec.floor} (${spec.code})` : cls.level_label}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--slate)' }}>
                          {cls.enrolled_count}/{cls.max_students} HV
                        </span>
                      </div>
                      <div className={s.classTitle}>{cls.name}</div>
                      <div className={s.facts}>
                        <span><strong>{cls.course_title}</strong></span>
                        <span>Học phí <strong>{formatTuition(cls.tuition_fee)}</strong></span>
                      </div>
                      <div className={s.facts}>
                        <span><CalendarDays size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {localDate(cls.start_date)}</span>
                        <span><Clock3 size={13} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {cls.schedule_text}</span>
                      </div>
                      <progress className={s.progress} value={Math.min(cls.max_students, seatsLeft)} max={cls.max_students} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700 }}>
                        <span>GV {cls.teacher_name}</span>
                        {isOverflow ? (
                          <span style={{ color: '#962931' }}>Đã kê +{cls.enrolled_count - cls.max_students} ghế phụ</span>
                        ) : seatsLeft === 0 ? (
                          <span style={{ color: '#962931' }}>Đủ {cls.max_students} chỗ (kê thêm được)</span>
                        ) : (
                          <span style={{ color: 'var(--blue)' }}>Còn {seatsLeft} chỗ</span>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div style={{ padding: 24, borderRadius: 22, background: 'var(--sky)', display: 'grid', gap: 10 }}>
                  <strong>Không có lớp khớp bộ lọc hiện tại</strong>
                  <button
                    type="button"
                    className={s.ctaBtn}
                    style={{ width: 'fit-content', padding: '10px 18px', fontSize: '14px' }}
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
                className={s.chipBtn}
                style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
                onClick={() => setShowAllMobile((v) => !v)}
              >
                {showAllMobile ? 'Thu gọn danh sách' : `Xem thêm ${visibleClasses.length - 8} lớp nữa`}
              </button>
            )}
          </div>

          {selectedClass && (
            <div className={s.seatPanel}>
              <div className={s.seatBanner}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span className={s.paperPill} style={{ background: COURSE_PAPER[selectedClass.category] ?? '#D7C6FF' }}>
                    {activeDayPair}
                  </span>
                  <span className={s.paperPill} style={{ background: 'white' }}>
                    {roomSpec ? `Tầng ${roomSpec.floor} · ${roomSpec.code} (${roomSpec.sizeTier === 'SMALL' ? 'Phòng nhỏ' : 'Phòng lớn'})` : `${selectedClass.max_students} chỗ`}
                  </span>
                </div>
                <h2>{selectedClass.course_title} — {selectedClass.name}</h2>
                <div className={s.seatMeta}>
                  <span><MapPin size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {selectedClass.campus}</span>
                  <span><Users size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Sĩ số: {occupiedTarget}/{selectedClass.max_students}{flexExtraSeats > 0 ? ` (+${flexExtraSeats} ghế phụ)` : ''}</span>
                </div>
              </div>

              <div className={s.seatStage}>
                <div className={s.simBar}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={s.chipBtn}
                      aria-pressed={!previewFill}
                      onClick={() => setPreviewFill(false)}
                    >
                      Thực tế ({selectedClass.enrolled_count}/{selectedClass.max_students})
                    </button>
                    <button
                      type="button"
                      className={s.chipBtn}
                      aria-pressed={previewFill}
                      onClick={() => setPreviewFill(true)}
                    >
                      Mô phỏng 80%
                    </button>
                    <button
                      type="button"
                      className={s.chipBtn}
                      aria-pressed={flexExtraSeats > 0}
                      onClick={() => setManualFlexOn((v) => !v)}
                    >
                      <Plus size={13} aria-hidden="true" />
                      <span>Kê thêm ghế</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    className={s.chipBtn}
                    onClick={() => setShuffleTick((t) => t + 1)}
                    aria-label="Xếp lại ngẫu nhiên từ trung tâm"
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    <span>Xếp lại</span>
                  </button>
                </div>

                <div className={s.boardBar} aria-hidden="true" />
                <div className={s.boardLabel}>Bảng giáo viên</div>

                <div className={s.matrix} role="group" aria-label="Sơ đồ lớp học 2 dãy có lối đi giữa">
                  {classroom.rows.map((row) => (
                    <div key={row.letter} className={s.aisleRow}>
                      <span className={s.rowLetter}>{row.letter}</span>
                      <div className={s.wing}>
                        {row.left.map((seat) => {
                          const isBooked = bookedSeatSet.has(seat.code);
                          const isSelected = activeSeat === seat.code;
                          return (
                            <button
                              key={seat.code}
                              type="button"
                              disabled={isBooked}
                              style={!isBooked && !isSelected && !seat.isFlex ? { background: seat.color } : undefined}
                              className={`${s.seat} ${seat.isFlex ? s.seatFlex : ''} ${isSelected ? s.seatSelected : ''} ${isBooked ? s.seatBooked : ''}`}
                              aria-pressed={isSelected}
                              aria-label={`Chỗ ${seat.code}${seat.isFlex ? ' (Ghế phụ)' : ''}${isBooked ? ' (Đã có học viên)' : ''}`}
                              onClick={() => setSelectedSeatCode(seat.code)}
                            >
                              {isBooked ? '×' : seat.code}
                            </button>
                          );
                        })}
                      </div>

                      <div className={s.aisleDivider} aria-hidden="true" />

                      <div className={s.wing}>
                        {row.right.map((seat) => {
                          const isBooked = bookedSeatSet.has(seat.code);
                          const isSelected = activeSeat === seat.code;
                          return (
                            <button
                              key={seat.code}
                              type="button"
                              disabled={isBooked}
                              style={!isBooked && !isSelected && !seat.isFlex ? { background: seat.color } : undefined}
                              className={`${s.seat} ${seat.isFlex ? s.seatFlex : ''} ${isSelected ? s.seatSelected : ''} ${isBooked ? s.seatBooked : ''}`}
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

                <div className={s.legend}>
                  <div className={s.legendItem}>
                    <span className={s.swatch} style={{ background: '#99ebd8' }} />
                    <span>Còn trống</span>
                  </div>
                  <div className={s.legendItem}>
                    <span className={s.swatch} style={{ background: 'var(--blue)', color: 'white' }}>✓</span>
                    <span>Đang chọn</span>
                  </div>
                  <div className={s.legendItem}>
                    <span className={s.swatch} style={{ background: '#edf1f7', color: '#8b95a8' }}>×</span>
                    <span>Đã đăng ký</span>
                  </div>
                  {flexExtraSeats > 0 && (
                    <div className={s.legendItem}>
                      <span className={s.swatch} style={{ background: 'var(--butter)', border: '2px dashed var(--ink)' }}>+</span>
                      <span>Ghế phụ kê thêm</span>
                    </div>
                  )}
                </div>
              </div>

              <div className={s.summaryBar}>
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--slate)' }}>
                    {selectedClass.name} · {activeDayPair}
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 800 }}>
                    {activeSeat ? `Vị trí ${activeSeat}` : 'Chưa chọn chỗ'} · {formatTuition(selectedClass.tuition_fee)}
                  </div>
                </div>
                <button type="button" className={s.ctaBtn} onClick={openReserveModal}>
                  Giữ chỗ &amp; học thử <ArrowUpRight size={17} />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className={s.footer}>
        <Link href="/landing-lab/puzzle"><img src="/assets/logo-zlab.png" alt="ZLAB" /></Link>
        <span>{contact.address} · {contact.phone}</span>
        <Link href="/landing-lab/puzzle">Trang Puzzle</Link>
        <Link href="/tests">Kho đề</Link>
        <Link href="/schedule">Bản AEON</Link>
      </footer>

      {modalOpen && (
        <div className={s.modalBackdrop} onClick={() => setModalOpen(false)}>
          <div className={s.modal} role="dialog" aria-modal="true" aria-label="Đăng ký giữ chỗ" onClick={(e) => e.stopPropagation()}>
            <div className={s.modalHead}>
              <strong style={{ fontSize: '18px' }}>Giữ chỗ · ZLAB Puzzle</strong>
              <button type="button" className={s.chipBtn} aria-label="Đóng" onClick={() => setModalOpen(false)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            {sentDone ? (
              <div style={{ padding: '14px 16px', borderRadius: 16, background: '#dcfce7', color: '#14532d', fontWeight: 600 }}>
                <CheckCircle size={18} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
                Đã nhận thông tin giữ chỗ! Tư vấn viên ZLAB sẽ liên hệ xác nhận sớm nhất.
              </div>
            ) : (
              <form className={s.modalForm} onSubmit={(e) => void submitLead(e)}>
                {sendError && <div style={{ padding: 10, borderRadius: 12, background: '#fde8e8', color: '#962931', fontSize: 14 }}>{sendError}</div>}
                <label>
                  Họ và tên
                  <input placeholder="Nhập họ và tên" value={leadName} onChange={(e) => setLeadName(e.target.value)} required />
                </label>
                <label>
                  Số điện thoại
                  <input type="tel" placeholder="Nhập số điện thoại" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} required />
                </label>
                <label>
                  Khóa học quan tâm
                  <select value={leadCourse} onChange={(e) => setLeadCourse(e.target.value)}>
                    {courses.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}
                  </select>
                </label>
                <label>
                  Lớp &amp; Vị trí dự kiến
                  <input value={leadNotes} onChange={(e) => setLeadNotes(e.target.value)} />
                </label>
                <button type="submit" className={s.ctaBtn} disabled={sending}>
                  <Send size={15} aria-hidden="true" />
                  <span>{sending ? 'Đang gửi...' : 'Xác nhận giữ chỗ'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
