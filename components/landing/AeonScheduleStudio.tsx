'use client';

import { CalendarDays, CheckCircle2, Clock3, MapPin, Plus, RefreshCw, Send, Users, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { extractRoomCode, getRoomSpec } from '@/lib/timetable/rooms';
import type { CourseCategory } from '@/lib/types/zlab';
import {
  categories, formatTuition, localDate, remainingSeats,
  type PublicClass, type PublicCourse,
} from '@/lib/public/shared';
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

export default function AeonScheduleStudio({
  classes,
  courses,
  initialCategory,
  initialCourse,
}: {
  classes: PublicClass[];
  courses: PublicCourse[];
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

  const [dayPairFilter, setDayPairFilter] = useState<DayPairKey>('ALL');
  const [catFilter, setCatFilter] = useState<'ALL' | CourseCategory>(initialCategory ?? 'ALL');
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>('ALL');
  const [showAllMobile, setShowAllMobile] = useState(false);

  const [selectedClassId, setSelectedClassId] = useState<string>(defaultSelectedClass?.id ?? '');
  const [previewFill, setPreviewFill] = useState(false);
  const [manualFlexOn, setManualFlexOn] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(1);
  const [selectedSeatCode, setSelectedSeatCode] = useState<string>('');

  // Self-contained sharp square Consult Modal for /schedule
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
    if (selectedSeatCode && !bookedSeatSet.has(selectedSeatCode) && classroom.allSeats.some((s) => s.code === selectedSeatCode)) {
      return selectedSeatCode;
    }
    const centerFirst = [...classroom.allSeats].sort((a, b) => Number(a.isFlex) - Number(b.isFlex) || a.colDistFromAisle - b.colDistFromAisle);
    return centerFirst.find((s) => !bookedSeatSet.has(s.code))?.code ?? '';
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
          source_page: '/schedule',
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
    <div className="aeon-studio-embed">
      {/* Day-Pair Schedule Strip */}
      <section className="aeon-pair-bar" aria-label="Lọc theo cặp ngày học">
        <div>
          <strong style={{ fontSize: '1.05rem', textTransform: 'uppercase', display: 'block' }}>
            Chọn cặp ngày &amp; lớp học ({visibleClasses.length} lớp khớp)
          </strong>
          <span style={{ fontSize: '.86rem', color: 'var(--aeon-muted)' }}>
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
          <button
            type="button"
            className={catFilter === 'ALL' ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'}
            onClick={() => handleSelectCategory('ALL')}
          >
            Tất cả môn
          </button>
          {(Object.keys(categories) as CourseCategory[]).map((key) => (
            <button
              key={key}
              type="button"
              className={catFilter === key ? 'aeon-btn aeon-btn-black aeon-btn-sm' : 'aeon-btn aeon-btn-sm'}
              onClick={() => handleSelectCategory(key)}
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

              <div className="aeon-board-bar" aria-hidden="true" />
              <div className="aeon-board-label">Bảng giáo viên</div>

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
              <button type="button" className="aeon-btn aeon-btn-black aeon-btn-lg" onClick={openReserveModal}>
                GIỮ CHỖ &amp; HỌC THỬ
              </button>
            </div>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="aeon-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="aeon-modal" role="dialog" aria-modal="true" aria-label="Đăng ký giữ chỗ" onClick={(e) => e.stopPropagation()}>
            <div className="aeon-modal-head">
              <strong style={{ textTransform: 'uppercase' }}>Giữ chỗ · ZLAB Academy</strong>
              <button type="button" className="aeon-btn aeon-btn-sm" aria-label="Đóng" onClick={() => setModalOpen(false)}>
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            {sentDone ? (
              <div style={{ padding: '12px 14px', background: '#cefa69', fontWeight: 700, fontSize: '.92rem' }}>
                <CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
                Đã nhận thông tin giữ chỗ! Tư vấn viên ZLAB sẽ liên hệ xác nhận sớm nhất.
              </div>
            ) : (
              <form className="aeon-modal-form" onSubmit={(e) => void submitLead(e)}>
                {sendError && <div style={{ padding: 10, background: '#fde8e8', color: '#9b1c1c', fontSize: '.86rem' }}>{sendError}</div>}
                <label className="aeon-field">
                  <span>Họ và tên</span>
                  <input placeholder="Nhập họ và tên" value={leadName} onChange={(e) => setLeadName(e.target.value)} required />
                </label>
                <label className="aeon-field">
                  <span>Số điện thoại</span>
                  <input type="tel" placeholder="Nhập số điện thoại" value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} required />
                </label>
                <label className="aeon-field">
                  <span>Khóa học quan tâm</span>
                  <select value={leadCourse} onChange={(e) => setLeadCourse(e.target.value)}>
                    {courses.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}
                  </select>
                </label>
                <label className="aeon-field">
                  <span>Lớp &amp; Vị trí dự kiến</span>
                  <input value={leadNotes} onChange={(e) => setLeadNotes(e.target.value)} />
                </label>
                <button type="submit" className="aeon-btn aeon-btn-black aeon-btn-lg" disabled={sending}>
                  <Send size={15} aria-hidden="true" />
                  <span>{sending ? 'Đang gửi...' : 'Xác nhận giữ chỗ'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
