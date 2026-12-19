'use client';

import { ArrowRight, CalendarDays, Clock3, MapPin, Shuffle, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';
import { ZLAB_BOOK_SERIES } from './zlab-books';
import './aeon-landing.css';

interface DayPair {
  key: string;
  short: string;
  sub: string;
}

function extractDayPair(scheduleText: string): DayPair {
  const s = scheduleText.toLowerCase();
  if (s.includes('thứ 7') && s.includes('chủ nhật')) return { key: 'T7-CN', short: 'T7 · CN', sub: 'Cuối tuần' };
  if (s.includes('thứ 3') && s.includes('thứ 5')) return { key: 'T3-T5', short: 'T3 · T5', sub: 'Tối trong tuần' };
  if (s.includes('thứ 2') && s.includes('thứ 4')) return { key: 'T2-T4', short: 'T2 · T4', sub: 'Tối trong tuần' };
  if (s.includes('thứ 4') && s.includes('thứ 6')) return { key: 'T4-T6', short: 'T4 · T6', sub: 'Tối trong tuần' };
  if (s.includes('thứ 2') && s.includes('thứ 6')) return { key: 'T2-T6', short: 'T2 · T6', sub: 'Trong tuần' };
  return { key: 'FLEX', short: 'Linh hoạt', sub: 'Theo lịch lớp' };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface ClassroomSeat {
  code: string;
  rowLetter: string;
  wing: 'left' | 'right';
  color: string;
  occupied: boolean;
}

const ROW_COLORS = ['#ffd400', '#7dd3fc', '#b8f28a', '#c4d4ff'];

function buildClassroomLayout(
  maxStudents: number,
  enrolledCount: number,
  classId: string,
  shuffleOffset: number
): { rows: { letter: string; left: ClassroomSeat[]; right: ClassroomSeat[] }[]; allSeats: ClassroomSeat[] } {
  const total = Math.max(8, Math.min(24, maxStudents || 12));
  const colsPerWing = total <= 12 ? 2 : 3;
  const perRow = colsPerWing * 2;
  const rowCount = Math.ceil(total / perRow);
  const midRow = (rowCount - 1) / 2;
  const baseSeed = hashSeed(classId) + shuffleOffset * 97;

  const rawSeats: {
    code: string;
    rowIndex: number;
    rowLetter: string;
    wing: 'left' | 'right';
    color: string;
    score: number;
  }[] = [];

  let created = 0;
  for (let r = 0; r < rowCount; r += 1) {
    const letter = String.fromCharCode(65 + r);
    const color = ROW_COLORS[r % ROW_COLORS.length];
    for (let c = 0; c < perRow && created < total; c += 1) {
      const wing: 'left' | 'right' = c < colsPerWing ? 'left' : 'right';
      // Distance from center aisle: seats right next to the aisle (c === colsPerWing - 1 or c === colsPerWing) score lowest
      const distFromAisle = wing === 'left' ? colsPerWing - 1 - c : c - colsPerWing;
      const noise = seededRand(baseSeed + created * 31);
      const score = Math.abs(r - midRow) * 1.35 + distFromAisle * 0.9 + noise * 0.75;
      rawSeats.push({
        code: `${letter}${c + 1}`,
        rowIndex: r,
        rowLetter: letter,
        wing,
        color,
        score,
      });
      created += 1;
    }
  }

  // Fill from center outward according to enrolledCount (leaving at least 1 seat selectable if class is open)
  const targetOccupied = Math.max(0, Math.min(total, enrolledCount));
  const sortedByCenter = [...rawSeats].sort((a, b) => a.score - b.score);
  const occupiedCodes = new Set(sortedByCenter.slice(0, targetOccupied).map((s) => s.code));

  const allSeats: ClassroomSeat[] = rawSeats.map((s) => ({
    code: s.code,
    rowLetter: s.rowLetter,
    wing: s.wing,
    color: s.color,
    occupied: occupiedCodes.has(s.code),
  }));

  const rows = Array.from({ length: rowCount }, (_, r) => {
    const letter = String.fromCharCode(65 + r);
    const rowSeats = allSeats.filter((s) => s.rowLetter === letter);
    return {
      letter,
      left: rowSeats.filter((s) => s.wing === 'left'),
      right: rowSeats.filter((s) => s.wing === 'right'),
    };
  });

  return { rows, allSeats };
}

const heroPhotos = [
  { src: '/assets/demo/hero-classroom.jpg', alt: 'Lớp học nhóm nhỏ IELTS tại ZLAB' },
  { src: '/assets/demo/speaking-1on1.jpg', alt: 'Coaching Speaking 1 kèm 1 tại ZLAB' },
  { src: '/assets/demo/cambridge-class.jpg', alt: 'Lớp Cambridge THCS tại ZLAB' },
  { src: '/assets/demo/reading-lab.jpg', alt: 'Tự luyện đề Reading tại ZLAB' },
];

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
  const openClasses = useMemo(() => classes.filter((c) => c.status === 'OPEN'), [classes]);
  const totalSeats = useMemo(() => openClasses.reduce((sum, c) => sum + remainingSeats(c), 0), [openClasses]);

  const dayPairs = useMemo(() => {
    const seen = new Map<string, DayPair & { count: number }>();
    for (const cls of openClasses) {
      const pair = extractDayPair(cls.schedule_text);
      const prev = seen.get(pair.key);
      if (prev) prev.count += 1;
      else seen.set(pair.key, { ...pair, count: 1 });
    }
    return Array.from(seen.values());
  }, [openClasses]);

  const [catTab, setCatTab] = useState<'ALL' | 'IELTS' | 'TEEN'>('ALL');
  const [pairKey, setPairKey] = useState<string>('ALL');
  const [selectedClassId, setSelectedClassId] = useState<string>(openClasses[0]?.id ?? classes[0]?.id ?? '');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);

  const [currentBand, setCurrentBand] = useState(5.0);
  const [targetBand, setTargetBand] = useState(6.5);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatCourse, setChatCourse] = useState<string | undefined>(undefined);
  const [chatNotes, setChatNotes] = useState<string | undefined>(undefined);

  const filteredClasses = useMemo(() => {
    return openClasses.filter((cls) => {
      if (catTab === 'IELTS' && cls.category !== 'IELTS') return false;
      if (catTab === 'TEEN' && cls.category === 'IELTS') return false;
      if (pairKey !== 'ALL' && extractDayPair(cls.schedule_text).key !== pairKey) return false;
      return true;
    });
  }, [openClasses, catTab, pairKey]);

  const selectedClass = useMemo(
    () => openClasses.find((c) => c.id === selectedClassId) ?? filteredClasses[0] ?? openClasses[0] ?? classes[0],
    [openClasses, filteredClasses, classes, selectedClassId]
  );

  const classroom = useMemo(() => {
    if (!selectedClass) return { rows: [], allSeats: [] };
    return buildClassroomLayout(
      selectedClass.max_students,
      selectedClass.enrolled_count,
      selectedClass.id,
      shuffleSeed
    );
  }, [selectedClass, shuffleSeed]);

  // Keep selectedSeats valid & auto-pick first available if empty
  const activeSeats = useMemo(() => {
    const valid = selectedSeats.filter((code) => {
      const found = classroom.allSeats.find((s) => s.code === code);
      return found && !found.occupied;
    });
    if (valid.length > 0) return valid;
    const firstOpen = classroom.allSeats.find((s) => !s.occupied);
    return firstOpen ? [firstOpen.code] : [];
  }, [selectedSeats, classroom.allSeats]);

  const bandEstimate = useMemo(() => {
    const gap = Math.max(0.5, targetBand - currentBand);
    const totalHours = Math.round(gap * 110);
    const weeks = Math.max(4, Math.ceil(totalHours / hoursPerWeek));
    const recommended = courses.find((c) => c.category === 'IELTS') ?? courses[0];
    return { gap, totalHours, weeks, recommended };
  }, [currentBand, targetBand, hoursPerWeek, courses]);

  function handleSelectClass(cls: PublicClass) {
    setSelectedClassId(cls.id);
    setSelectedSeats([]);
    if (typeof document !== 'undefined') {
      document.getElementById('seat-picker')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function toggleSeat(code: string) {
    setSelectedSeats((prev) => {
      if (prev.includes(code)) return prev.filter((s) => s !== code);
      if (prev.length >= 2) return [prev[1], code];
      return [...prev, code];
    });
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
          <Link href="/landing-lab/aeon" className="aeon-brand">
            <span className="aeon-brand-box">
              <img src="/assets/logo.avif" alt="Logo ZLAB" />
            </span>
            <span>ZLAB ACADEMY</span>
          </Link>
          <nav className="aeon-nav" aria-label="Điều hướng chính">
            <a href="#schedule-pairs">Cặp ngày học</a>
            <a href="#seat-picker">Sơ đồ lớp</a>
            <a href="#calculator">Lộ trình Band</a>
            <Link href="/tests">Kho đề ({tests.length})</Link>
          </nav>
          <div className="aeon-header-actions">
            <a href="#seat-picker" className="aeon-btn aeon-btn-gold">Chọn chỗ</a>
            <Link href="/login" className="aeon-btn aeon-btn-navy">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main className="aeon-wrap">
        {/* Swiss-Square 2-Column Hero */}
        <section className="aeon-hero">
          <div className="aeon-hero-block">
            <svg className="aeon-hero-shards" viewBox="0 0 600 420" preserveAspectRatio="none" aria-hidden="true">
              <polygon points="440,0 600,0 600,190 360,90" fill="#ffd400" opacity="0.22" />
              <polygon points="470,420 600,260 600,420" fill="#38bdf8" opacity="0.28" />
            </svg>
            <div className="aeon-hero-inner">
              <span className="aeon-tag aeon-tag-gold">Mẫu 9 · ZLAB Square Minimalist</span>
              <h1>HỌC TIẾNG ANH RÕ LỘ TRÌNH · CHỌN LỚP TRỰC QUAN</h1>
              <p>{content.lead}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                <a href="#seat-picker" className="aeon-btn aeon-btn-gold">
                  <span>Xem sơ đồ chỗ lớp học</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
                <Link href="/tests" className="aeon-btn">
                  Làm đề thử ({tests.length})
                </Link>
              </div>
            </div>
            <div className="aeon-hero-stats">
              <div className="aeon-hero-stat">
                <strong>{courses.length}</strong>
                <span>Khóa học trọng tâm</span>
              </div>
              <div className="aeon-hero-stat">
                <strong>{openClasses.length}</strong>
                <span>Lớp đang tuyển sinh</span>
              </div>
              <div className="aeon-hero-stat">
                <strong>{totalSeats}</strong>
                <span>Chỗ trống hiện tại</span>
              </div>
            </div>
          </div>

          <div className="aeon-mosaic">
            {heroPhotos.map((photo) => (
              <div key={photo.src} className="aeon-mosaic-item">
                <img src={photo.src} alt={photo.alt} />
              </div>
            ))}
          </div>
        </section>

        <div className="aeon-campus-bar">
          <span>
            <MapPin size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6, color: 'var(--aeon-cobalt)' }} aria-hidden="true" />
            {content.address}
          </span>
          <span className="aeon-tag aeon-tag-navy">Hotline {content.phone}</span>
        </div>

        {/* Category Tabs + Real Schedule Day-Pair Strip */}
        <section id="schedule-pairs">
          <div className="aeon-tabs" role="tablist" aria-label="Danh mục lớp học">
            <button type="button" role="tab" className="aeon-tab" aria-selected={catTab === 'ALL'} onClick={() => setCatTab('ALL')}>
              Tất cả lớp ({openClasses.length})
            </button>
            <button type="button" role="tab" className="aeon-tab" aria-selected={catTab === 'IELTS'} onClick={() => setCatTab('IELTS')}>
              Lớp IELTS
            </button>
            <button type="button" role="tab" className="aeon-tab" aria-selected={catTab === 'TEEN'} onClick={() => setCatTab('TEEN')}>
              Cambridge &amp; THCS
            </button>
          </div>

          <div className="aeon-pair-strip" role="group" aria-label="Lọc theo cặp ngày học">
            <button
              type="button"
              className="aeon-pair-btn"
              aria-pressed={pairKey === 'ALL'}
              onClick={() => setPairKey('ALL')}
            >
              <strong>TẤT CẢ CẶP NGÀY</strong>
              <span>{openClasses.length} lớp đang mở</span>
            </button>
            {dayPairs.map((pair) => (
              <button
                key={pair.key}
                type="button"
                className="aeon-pair-btn"
                aria-pressed={pairKey === pair.key}
                onClick={() => setPairKey(pair.key)}
              >
                <strong>{pair.short}</strong>
                <span>{pair.sub} · {pair.count} lớp</span>
              </button>
            ))}
          </div>

          {/* AEON-Style Showtime Class Cards */}
          <div className="aeon-class-grid">
            {filteredClasses.map((cls) => {
              const seats = remainingSeats(cls);
              const timePart = cls.schedule_text.match(/\d{2}:\d{2}(?:–\d{2}:\d{2})?/)?.[0] ?? '18:00';
              const pair = extractDayPair(cls.schedule_text);
              const isSelected = selectedClass?.id === cls.id;

              return (
                <button
                  key={cls.id}
                  type="button"
                  className="aeon-showtime-card"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectClass(cls)}
                >
                  <div className="aeon-showtime-head">
                    <span>{cls.name} · {pair.short}</span>
                    <span>GV {cls.teacher_name}</span>
                  </div>
                  <div className="aeon-showtime-body">
                    <div className="aeon-showtime-top">
                      <span className="aeon-showtime-time">{timePart}</span>
                      <span className="aeon-tag aeon-tag-sky">{cls.level_label}</span>
                    </div>
                    <div className="aeon-showtime-facts">
                      <span>Học phí <strong>{formatTuition(cls.tuition_fee)}</strong></span>
                      <span>Khai giảng <strong>{localDate(cls.start_date)}</strong></span>
                      <span>Thời lượng <strong>{cls.duration_text ?? 'Theo lộ trình'}</strong></span>
                    </div>
                    <div className="aeon-seat-bar-row">
                      <span className="aeon-seat-pill">Còn {seats}/{cls.max_students} chỗ</span>
                      <progress className="aeon-seat-progress" value={seats} max={cls.max_students} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Side-by-Side Split: Smart Classroom Seat Map + Live Class Dossier */}
        {selectedClass && (
          <section id="seat-picker" className="aeon-studio-split">
            <div className="aeon-seat-panel">
              <div className="aeon-seat-panel-head">
                <div>
                  <span className="aeon-tag aeon-tag-gold">Sĩ số tối đa {selectedClass.max_students} học viên</span>
                  <h2 style={{ marginTop: 6 }}>Sơ đồ chỗ ngồi minh họa</h2>
                </div>
                <button
                  type="button"
                  className="aeon-btn"
                  style={{ height: 34, padding: '0 10px', fontSize: '.74rem' }}
                  onClick={() => { setShuffleSeed((s) => s + 1); setSelectedSeats([]); }}
                >
                  <Shuffle size={13} aria-hidden="true" />
                  <span>Xáo vị trí</span>
                </button>
              </div>

              <div className="aeon-board-wrap">
                <div className="aeon-board-bar" aria-hidden="true" />
                <span className="aeon-board-label">Bảng giáo viên</span>
              </div>

              <div className="aeon-room-grid" role="group" aria-label="Sơ đồ lớp học chia 2 dãy có lối đi giữa">
                {classroom.rows.map((row) => (
                  <div key={row.letter} className="aeon-room-row">
                    <span className="aeon-row-letter">{row.letter}</span>
                    <div className="aeon-wing">
                      {row.left.map((seat) => {
                        const isSelected = activeSeats.includes(seat.code);
                        return (
                          <button
                            key={seat.code}
                            type="button"
                            disabled={seat.occupied}
                            className={`aeon-seat ${isSelected ? 'aeon-seat-selected' : ''} ${seat.occupied ? 'aeon-seat-booked' : ''}`}
                            style={{ background: seat.color }}
                            aria-pressed={isSelected}
                            aria-label={`Ghế ${seat.code}${seat.occupied ? ' (Đã có học viên)' : ''}`}
                            onClick={() => toggleSeat(seat.code)}
                          >
                            {seat.occupied ? '×' : seat.code}
                          </button>
                        );
                      })}
                    </div>

                    <div className="aeon-aisle" title="Lối đi giữa lớp" aria-hidden="true" />

                    <div className="aeon-wing">
                      {row.right.map((seat) => {
                        const isSelected = activeSeats.includes(seat.code);
                        return (
                          <button
                            key={seat.code}
                            type="button"
                            disabled={seat.occupied}
                            className={`aeon-seat ${isSelected ? 'aeon-seat-selected' : ''} ${seat.occupied ? 'aeon-seat-booked' : ''}`}
                            style={{ background: seat.color }}
                            aria-pressed={isSelected}
                            aria-label={`Ghế ${seat.code}${seat.occupied ? ' (Đã có học viên)' : ''}`}
                            onClick={() => toggleSeat(seat.code)}
                          >
                            {seat.occupied ? '×' : seat.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="aeon-legend">
                <span className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#ffd400' }} />
                  Chỗ còn trống (chạm chọn)
                </span>
                <span className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#13244a', color: '#ffd400' }}>✓</span>
                  Bạn đang chọn
                </span>
                <span className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#e6eaf2', borderColor: '#c7d0e0', color: '#516282' }}>×</span>
                  Đã có học viên ({selectedClass.enrolled_count})
                </span>
              </div>
            </div>

            <aside className="aeon-dossier">
              <div className="aeon-dossier-head">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span className="aeon-tag aeon-tag-gold">{selectedClass.level_label}</span>
                  <span className="aeon-tag aeon-tag-sky">{categories[selectedClass.category]}</span>
                </div>
                <h3>{selectedClass.course_title} — {selectedClass.name}</h3>
              </div>

              <div className="aeon-dossier-body">
                <div className="aeon-dossier-row">
                  <span>Giảng viên phụ trách</span>
                  <strong>{selectedClass.teacher_name}</strong>
                </div>
                <div className="aeon-dossier-row">
                  <span>Lịch học</span>
                  <strong>{selectedClass.schedule_text}</strong>
                </div>
                <div className="aeon-dossier-row">
                  <span>Ngày khai giảng</span>
                  <strong><CalendarDays size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {localDate(selectedClass.start_date)}</strong>
                </div>
                <div className="aeon-dossier-row">
                  <span>Cơ sở học</span>
                  <strong>{selectedClass.campus}</strong>
                </div>
                <div className="aeon-dossier-row">
                  <span>Học phí &amp; Thời lượng</span>
                  <strong>{formatTuition(selectedClass.tuition_fee)} · {selectedClass.duration_text ?? 'Theo lộ trình'}</strong>
                </div>
                <div className="aeon-dossier-row" style={{ borderBottom: 0 }}>
                  <span>Sĩ số hiện tại</span>
                  <strong>{selectedClass.enrolled_count}/{selectedClass.max_students} học viên (Còn {remainingSeats(selectedClass)} chỗ)</strong>
                </div>

                <div className="aeon-selected-readout">
                  <span style={{ fontSize: '.76rem', fontWeight: 800, color: 'var(--aeon-muted)', textTransform: 'uppercase' }}>
                    Vị trí minh họa bạn chọn
                  </span>
                  <strong style={{ fontSize: '1.22rem', fontWeight: 900 }}>
                    {activeSeats.length ? `Ghế ${activeSeats.join(', ')}` : 'Chạm ô màu để chọn thử'}
                  </strong>
                </div>

                <button
                  type="button"
                  className="aeon-btn aeon-btn-cobalt aeon-btn-lg"
                  style={{ width: '100%', marginTop: 'auto' }}
                  onClick={() =>
                    openConsult(
                      selectedClass.course_title,
                      `Lớp ${selectedClass.name}${activeSeats.length ? ` · Vị trí ${activeSeats.join(', ')}` : ''}`
                    )
                  }
                >
                  GIỮ CHỖ LỚP NÀY
                </button>
              </div>
            </aside>
          </section>
        )}

        {/* Compact 2-Column Bottom Toolkit */}
        <section id="calculator" className="aeon-toolkit-grid">
          <div className="aeon-calc-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span className="aeon-tag aeon-tag-cobalt">Ước tính lộ trình Band</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { label: '4.5→6.0', from: 4.5, to: 6.0, hrs: 8 },
                  { label: '5.0→6.5', from: 5.0, to: 6.5, hrs: 10 },
                  { label: '5.5→7.0', from: 5.5, to: 7.0, hrs: 12 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className={currentBand === p.from && targetBand === p.to ? 'aeon-btn aeon-btn-navy' : 'aeon-btn'}
                    style={{ height: 30, padding: '0 9px', fontSize: '.72rem' }}
                    onClick={() => { setCurrentBand(p.from); setTargetBand(p.to); setHoursPerWeek(p.hrs); }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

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

            <div style={{ background: 'var(--aeon-cream)', borderLeft: '4px solid var(--aeon-cobalt)', padding: '10px 12px', display: 'grid', gap: 3 }}>
              <strong>Ước tính: ~{bandEstimate.weeks} tuần (+{bandEstimate.gap.toFixed(1)} Band · {bandEstimate.totalHours} giờ)</strong>
              <span style={{ fontSize: '.85rem', color: 'var(--aeon-muted)' }}>
                Khóa gợi ý: {bandEstimate.recommended?.title ?? 'IELTS'} · {formatTuition(bandEstimate.recommended?.tuition_fee ?? null)}
              </span>
            </div>

            <button
              type="button"
              className="aeon-btn aeon-btn-navy"
              onClick={() => openConsult(bandEstimate.recommended?.title, `Mục tiêu IELTS ${targetBand.toFixed(1)} (${hoursPerWeek}h/tuần)`)}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Nhận lộ trình Band {targetBand.toFixed(1)}</span>
            </button>
          </div>

          <div className="aeon-books-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <span className="aeon-tag aeon-tag-mint">ZLAB Teen Edition</span>
                <h2 style={{ margin: '6px 0 0', fontSize: '1.15rem', fontWeight: 900, textTransform: 'uppercase' }}>
                  Kho sách &amp; Đề thi thử
                </h2>
              </div>
              <Link href="/tests" className="aeon-btn aeon-btn-cobalt" style={{ height: 36, padding: '0 12px', fontSize: '.76rem' }}>
                Mở {tests.length} đề
              </Link>
            </div>

            <div className="aeon-books-2x2">
              {ZLAB_BOOK_SERIES.map((book) => (
                <Link key={book.id} href={book.href} className="aeon-book-mini">
                  <img src={book.coverSrc} alt={book.seriesTitle} />
                  <div style={{ display: 'grid', gap: 2 }}>
                    <span style={{ fontSize: '.7rem', fontWeight: 800, color: 'var(--aeon-cobalt)' }}>{book.vol}</span>
                    <strong style={{ fontSize: '.86rem', lineHeight: 1.2 }}>{book.shortTitle}</strong>
                    <span style={{ fontSize: '.74rem', color: 'var(--aeon-muted)' }}>{book.audienceTag}</span>
                  </div>
                </Link>
              ))}
            </div>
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
          <div style={{ fontSize: '.88rem', color: 'rgba(255,255,255,.78)' }}>
            <Clock3 size={14} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 5 }} aria-hidden="true" />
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
