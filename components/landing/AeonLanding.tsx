'use client';

import { ArrowRight, CalendarDays, Clock3, MapPin, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';
import { ZLAB_BOOK_SERIES } from './zlab-books';
import './aeon-landing.css';

const dayFilters = [
  { key: 'ALL', month: 'TẤT', num: 'CẢ', label: 'Mọi ngày', promo: false },
  { key: 'T2', month: 'TH12', num: 'T2', label: 'Thứ 2', promo: false },
  { key: 'T3', month: 'TH12', num: 'T3', label: 'Thứ 3', promo: false },
  { key: 'T4', month: 'TH12', num: 'T4', label: 'Thứ 4', promo: true },
  { key: 'T5', month: 'TH12', num: 'T5', label: 'Thứ 5', promo: false },
  { key: 'T6', month: 'TH12', num: 'T6', label: 'Thứ 6', promo: false },
  { key: 'T7', month: 'TH12', num: 'T7', label: 'Học thử', promo: true },
  { key: 'CN', month: 'TH12', num: 'CN', label: 'Cuối tuần', promo: false },
];

type SeatZone = 'vip' | 'std' | 'lab' | 'couple';

interface SeatDef {
  code: string;
  zone: SeatZone;
  label: string;
}

const SEAT_ROWS: { row: string; seats: SeatDef[] }[] = [
  {
    row: 'A',
    seats: [
      { code: 'A1', zone: 'vip', label: 'Bàn đầu 1:1' },
      { code: 'A2', zone: 'vip', label: 'Bàn đầu 1:1' },
      { code: 'A3', zone: 'vip', label: 'Bàn đầu 1:1' },
      { code: 'A4', zone: 'vip', label: 'Bàn đầu 1:1' },
      { code: 'A5', zone: 'vip', label: 'Bàn đầu 1:1' },
      { code: 'A6', zone: 'vip', label: 'Bàn đầu 1:1' },
    ],
  },
  {
    row: 'B',
    seats: [
      { code: 'B1', zone: 'std', label: 'Khu tiêu chuẩn' },
      { code: 'B2', zone: 'std', label: 'Khu tiêu chuẩn' },
      { code: 'B3', zone: 'std', label: 'Khu tiêu chuẩn' },
      { code: 'B4', zone: 'std', label: 'Khu tiêu chuẩn' },
      { code: 'B5', zone: 'std', label: 'Khu tiêu chuẩn' },
      { code: 'B6', zone: 'std', label: 'Khu tiêu chuẩn' },
    ],
  },
  {
    row: 'C',
    seats: [
      { code: 'C1', zone: 'lab', label: 'Khu luyện đề số' },
      { code: 'C2', zone: 'lab', label: 'Khu luyện đề số' },
      { code: 'C3', zone: 'lab', label: 'Khu luyện đề số' },
      { code: 'C4', zone: 'lab', label: 'Khu luyện đề số' },
      { code: 'C5', zone: 'lab', label: 'Khu luyện đề số' },
      { code: 'C6', zone: 'lab', label: 'Khu luyện đề số' },
    ],
  },
  {
    row: 'D',
    seats: [
      { code: 'D1-2', zone: 'couple', label: 'Bàn đôi học nhóm' },
      { code: 'D3-4', zone: 'couple', label: 'Bàn đôi học nhóm' },
      { code: 'D5-6', zone: 'couple', label: 'Bàn đôi học nhóm' },
    ],
  },
];

const ALL_SEAT_CODES = SEAT_ROWS.flatMap((r) => r.seats.map((s) => s.code));

const coursePosters = [
  '/assets/demo/hero-classroom.jpg',
  '/assets/demo/cambridge-class.jpg',
  '/assets/demo/speaking-1on1.jpg',
  '/assets/demo/reading-lab.jpg',
];

function badgeClassForCourse(cat: string): string {
  if (cat === 'IELTS') return 'aeon-tag aeon-tag-coral';
  if (cat === 'CAMBRIDGE') return 'aeon-tag aeon-tag-amber';
  return 'aeon-tag aeon-tag-cyan';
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
  const [catTab, setCatTab] = useState<'ALL' | 'IELTS' | 'TEEN'>('ALL');
  const [dayKey, setDayKey] = useState('ALL');
  const [selectedClassId, setSelectedClassId] = useState<string>(openClasses[0]?.id ?? classes[0]?.id ?? '');
  const [selectedSeats, setSelectedSeats] = useState<string[]>(['A3']);

  const [currentBand, setCurrentBand] = useState(5.0);
  const [targetBand, setTargetBand] = useState(6.5);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatCourse, setChatCourse] = useState<string | undefined>(undefined);
  const [chatNotes, setChatNotes] = useState<string | undefined>(undefined);

  const visibleCourses = useMemo(() => {
    if (catTab === 'ALL') return courses;
    if (catTab === 'IELTS') return courses.filter((c) => c.category === 'IELTS');
    return courses.filter((c) => c.category !== 'IELTS');
  }, [courses, catTab]);

  const selectedClass = useMemo(
    () => openClasses.find((c) => c.id === selectedClassId) ?? openClasses[0] ?? classes[0],
    [openClasses, classes, selectedClassId]
  );

  // Deterministically mark booked seats based on live enrolled_count
  const bookedSeatSet = useMemo(() => {
    const enrolled = selectedClass?.enrolled_count ?? 1;
    const count = Math.min(ALL_SEAT_CODES.length - 4, Math.max(1, enrolled));
    return new Set(ALL_SEAT_CODES.slice(0, count));
  }, [selectedClass]);

  const bandEstimate = useMemo(() => {
    const gap = Math.max(0.5, targetBand - currentBand);
    const totalHours = Math.round(gap * 110);
    const weeks = Math.max(4, Math.ceil(totalHours / hoursPerWeek));
    const recommended = courses.find((c) => c.category === 'IELTS') ?? courses[0];
    return { gap, totalHours, weeks, recommended };
  }, [currentBand, targetBand, hoursPerWeek, courses]);

  function handleSelectClass(cls: PublicClass) {
    setSelectedClassId(cls.id);
    const enrolled = Math.min(ALL_SEAT_CODES.length - 4, Math.max(1, cls.enrolled_count));
    const booked = new Set(ALL_SEAT_CODES.slice(0, enrolled));
    const firstOpen = ALL_SEAT_CODES.find((code) => !booked.has(code)) ?? 'B2';
    setSelectedSeats([firstOpen]);
    if (typeof document !== 'undefined') {
      document.getElementById('seat-picker')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function toggleSeat(code: string) {
    if (bookedSeatSet.has(code)) return;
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
          <Link href="/landing-lab/aeon" className="aeon-wordmark">
            <span className="aeon-wordmark-box">ZLAB</span>
            <span>ACADEMY</span>
          </Link>
          <nav className="aeon-nav" aria-label="Điều hướng chính">
            <a href="#programs">Khóa học</a>
            <a href="#seat-picker">Chọn chỗ</a>
            <a href="#calculator">Lộ trình</a>
            <Link href="/tests">Kho đề ({tests.length})</Link>
          </nav>
          <div className="aeon-header-actions">
            <a href="#seat-picker" className="aeon-btn aeon-btn-black">Chọn chỗ</a>
            <Link href="/login" className="aeon-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main className="aeon-wrap">
        {/* Sharp Geometric Banner */}
        <section className="aeon-banner">
          <svg className="aeon-banner-shards" viewBox="0 0 980 260" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="680,0 980,0 980,260 590,260" fill="#e476fa" opacity="0.88" />
            <polygon points="810,0 980,0 980,175 740,120" fill="#cefa69" opacity="0.92" />
            <polygon points="560,260 760,150 980,260" fill="#73e5ea" opacity="0.55" />
          </svg>
          <div className="aeon-banner-content">
            <span className="aeon-tag aeon-tag-lime">Mẫu 9 · AEON Square Minimalist</span>
            <h1>HỌC TIẾNG ANH TỐI GIẢN &amp; CHỌN CHỖ TRỰC TIẾP</h1>
            <p>{content.lead}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
              <a href="#seat-picker" className="aeon-btn aeon-btn-black">
                <span>Chọn chỗ lớp đang mở</span>
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <Link href="/tests" className="aeon-btn" style={{ background: '#ffffff', borderColor: '#ffffff' }}>
                Làm đề miễn phí
              </Link>
            </div>
          </div>
        </section>

        <div className="aeon-campus-bar">
          <MapPin size={16} aria-hidden="true" />
          <span>{content.address}</span>
        </div>

        {/* Category Tabs */}
        <div id="programs" className="aeon-tabs" role="tablist" aria-label="Danh mục khóa học">
          <button type="button" role="tab" className="aeon-tab" aria-selected={catTab === 'ALL'} onClick={() => setCatTab('ALL')}>
            Tất cả chương trình ({courses.length})
          </button>
          <button type="button" role="tab" className="aeon-tab" aria-selected={catTab === 'IELTS'} onClick={() => setCatTab('IELTS')}>
            IELTS Học thuật
          </button>
          <button type="button" role="tab" className="aeon-tab" aria-selected={catTab === 'TEEN'} onClick={() => setCatTab('TEEN')}>
            Cambridge &amp; THCS
          </button>
        </div>

        {/* Square Day Strip */}
        <div className="aeon-day-strip" role="group" aria-label="Lọc theo ngày học">
          {dayFilters.map((d) => (
            <div key={d.key} className="aeon-day-col" data-promo={d.promo}>
              <span className="aeon-day-month">{d.month}</span>
              <button
                type="button"
                className="aeon-day-btn"
                aria-pressed={dayKey === d.key}
                onClick={() => setDayKey(d.key)}
              >
                {d.num}
              </button>
              <span className="aeon-day-label">{d.label}</span>
            </div>
          ))}
        </div>

        {/* Courses + AEON-style Showtime Class Cards */}
        <section aria-label="Danh sách khóa học và suất học">
          {visibleCourses.map((course, idx) => {
            const matching = openClasses.filter((cls) => {
              if (cls.category !== course.category && cls.course_title !== course.title) return false;
              if (dayKey === 'ALL') return true;
              const s = cls.schedule_text.toLowerCase();
              if (dayKey === 'T7') return s.includes('thứ 7') || s.includes('t7');
              if (dayKey === 'CN') return s.includes('chủ nhật') || s.includes('cn');
              if (dayKey === 'T3') return s.includes('thứ 3') || s.includes('t3');
              if (dayKey === 'T5') return s.includes('thứ 5') || s.includes('t5');
              return true;
            });

            return (
              <article key={course.id} className="aeon-course-row">
                <div className="aeon-course-top">
                  <div className="aeon-poster">
                    <img src={coursePosters[idx % coursePosters.length]} alt={course.title} />
                  </div>
                  <div className="aeon-course-info">
                    <span className={badgeClassForCourse(course.category)}>{course.level_label}</span>
                    <h2>{course.title}</h2>
                    <p style={{ margin: 0, color: 'var(--aeon-muted)', fontSize: '.92rem', lineHeight: 1.55 }}>
                      {course.description}
                    </p>
                    <div className="aeon-meta-cols">
                      <div>
                        <span>Danh mục</span>
                        <strong>{categories[course.category]}</strong>
                      </div>
                      <div>
                        <span>Thời lượng</span>
                        <strong>{course.duration_text ?? 'Theo lộ trình'}</strong>
                      </div>
                      <div>
                        <span>Học phí</span>
                        <strong>{formatTuition(course.tuition_fee)}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="aeon-showtime-grid">
                  {(matching.length > 0 ? matching : openClasses.slice(0, 2)).map((cls) => {
                    const seats = remainingSeats(cls);
                    const timePart = cls.schedule_text.match(/\d{2}:\d{2}(?:–\d{2}:\d{2})?/)?.[0] ?? '18:00';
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
                          <span>{cls.name}</span>
                          <span>GV {cls.teacher_name}</span>
                        </div>
                        <div className="aeon-showtime-body">
                          <div className="aeon-showtime-time">{timePart}</div>
                          <div className="aeon-showtime-sub">
                            <span>{seats} chỗ trống</span>
                            <strong>{localDate(cls.start_date)}</strong>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </section>

        {/* AEON-Inspired Interactive Classroom Seat Picker */}
        {selectedClass && (
          <section id="seat-picker" className="aeon-seat-section">
            <div className="aeon-booking-banner">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <span className="aeon-tag aeon-tag-coral">{selectedClass.level_label}</span>
                <span className="aeon-tag aeon-tag-lime">{formatTuition(selectedClass.tuition_fee)}</span>
              </div>
              <h2>{selectedClass.course_title} — {selectedClass.name}</h2>
              <div className="aeon-booking-meta">
                <span><MapPin size={15} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {selectedClass.campus}</span>
                <span><CalendarDays size={15} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Khai giảng {localDate(selectedClass.start_date)}</span>
                <span><Clock3 size={15} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {selectedClass.schedule_text}</span>
              </div>
            </div>

            <div className="aeon-seat-stage">
              <h3 className="aeon-seat-heading">Chọn vị trí ngồi yêu thích của bạn?</h3>
              <div className="aeon-screen-bar" aria-hidden="true" />
              <div className="aeon-screen-label">Bảng &amp; Màn hình giảng dạy</div>

              <div className="aeon-matrix" role="group" aria-label="Sơ đồ chỗ ngồi lớp học">
                {SEAT_ROWS.map((r) => (
                  <div key={r.row} className="aeon-matrix-row">
                    <span className="aeon-row-letter">{r.row}</span>
                    {r.seats.map((seat) => {
                      const isBooked = bookedSeatSet.has(seat.code);
                      const isSelected = selectedSeats.includes(seat.code);
                      const zoneClass =
                        seat.zone === 'vip'
                          ? 'aeon-seat-vip'
                          : seat.zone === 'std'
                            ? 'aeon-seat-std'
                            : seat.zone === 'lab'
                              ? 'aeon-seat-lab'
                              : 'aeon-seat-couple';

                      if (seat.zone === 'couple') {
                        const fill = isSelected ? '#0d0d0d' : isBooked ? '#e3e3e3' : '#e476fa';
                        const txt = isSelected ? '#ffffff' : isBooked ? '#6b6b6b' : '#0d0d0d';
                        return (
                          <button
                            key={seat.code}
                            type="button"
                            disabled={isBooked}
                            className={`aeon-seat ${zoneClass}`}
                            aria-pressed={isSelected}
                            aria-label={`${seat.code} ${seat.label}${isBooked ? ' (Đã có học viên)' : ''}`}
                            onClick={() => toggleSeat(seat.code)}
                          >
                            <svg viewBox="0 0 54 24" width="100%" height="100%" aria-hidden="true">
                              <path d="M0 0H13.5H23L24.5 3H27H29.5L31 0H40.5H54V24H0V0Z" fill={fill} />
                              {isBooked && <path d="M4 4L50 20M50 4L4 20" stroke="#9b9b9b" strokeWidth="1.5" />}
                              <text x="27" y="16" textAnchor="middle" fill={txt} fontSize="9" fontWeight="800">
                                {seat.code}
                              </text>
                            </svg>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={seat.code}
                          type="button"
                          disabled={isBooked}
                          className={`aeon-seat ${zoneClass} ${isSelected ? 'aeon-seat-selected' : ''} ${isBooked ? 'aeon-seat-booked' : ''}`}
                          aria-pressed={isSelected}
                          aria-label={`${seat.code} ${seat.label}${isBooked ? ' (Đã có học viên)' : ''}`}
                          onClick={() => toggleSeat(seat.code)}
                        >
                          {isBooked ? '×' : seat.code}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="aeon-legend">
                <div className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#cefa69' }} />
                  <span>Bàn đầu 1:1</span>
                </div>
                <div className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#73e5ea' }} />
                  <span>Khu tiêu chuẩn</span>
                </div>
                <div className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#707efa' }} />
                  <span>Khu luyện đề số</span>
                </div>
                <div className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#e476fa', width: 42 }} />
                  <span>Bàn đôi học nhóm</span>
                </div>
                <div className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#0d0d0d', color: '#fff', fontSize: '.65rem', fontWeight: 800 }}>✓</span>
                  <span>Đang chọn</span>
                </div>
                <div className="aeon-legend-item">
                  <span className="aeon-swatch" style={{ background: '#e3e3e3', color: '#6b6b6b', fontSize: '.85rem', fontWeight: 800 }}>×</span>
                  <span>Đã đặt chỗ</span>
                </div>
              </div>
            </div>

            <div className="aeon-summary-bar">
              <div className="aeon-summary-left">
                <div className="aeon-summary-label">Đã chọn · {selectedClass.name}</div>
                <div className="aeon-summary-value">
                  {selectedSeats.length > 0 ? `Vị trí ${selectedSeats.join(', ')}` : 'Chạm ô màu để chọn vị trí'}
                </div>
              </div>
              <button
                type="button"
                className="aeon-btn aeon-btn-black aeon-btn-lg"
                style={{ minWidth: 250 }}
                onClick={() =>
                  openConsult(
                    selectedClass.course_title,
                    `Lớp ${selectedClass.name}${selectedSeats.length ? ` · Vị trí ${selectedSeats.join(', ')}` : ''}`
                  )
                }
              >
                GIỮ CHỖ NGAY
              </button>
            </div>
          </section>
        )}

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
                  className={currentBand === p.from && targetBand === p.to ? 'aeon-btn aeon-btn-black' : 'aeon-btn'}
                  style={{ height: 38, padding: '0 14px', fontSize: '.8rem' }}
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
              <span style={{ fontSize: '.88rem', color: 'var(--aeon-muted)' }}>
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
        <section style={{ padding: '36px 0 8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className="aeon-tag aeon-tag-pink">ZLAB Teen Edition</span>
              <h2 style={{ margin: '8px 0 0', fontSize: '1.45rem', fontWeight: 800, textTransform: 'uppercase' }}>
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
                  <strong style={{ fontSize: '.95rem', textTransform: 'uppercase' }}>{book.shortTitle}</strong>
                  <span style={{ fontSize: '.82rem', color: 'var(--aeon-muted)' }}>{book.audienceTag}</span>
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
