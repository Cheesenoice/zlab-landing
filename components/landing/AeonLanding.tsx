'use client';

import { ArrowRight, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  categories, formatTuition, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';
import { ZLAB_BOOK_SERIES } from './zlab-books';
import './aeon-landing.css';

const DOT_COLORS = ['#cefa69', '#73e5ea', '#707efa', '#e476fa', '#fadc65', '#fa6e66', '#73e5ea'];

const COURSE_PHOTOS = [
  '/assets/demo/cambridge-class.jpg',
  '/assets/demo/hero-classroom.jpg',
  '/assets/demo/speaking-1on1.jpg',
  '/assets/demo/reading-lab.jpg',
  '/assets/demo/students-group.jpg',
  '/assets/demo/campus-lounge.jpg',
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
  const openClasses = classes.filter((item) => item.status === 'OPEN');
  const totalSeats = openClasses.reduce((sum, item) => sum + remainingSeats(item), 0);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeCourse = courses[selectedIndex] ?? courses[0];

  const matchingClasses = useMemo(() => {
    if (!activeCourse) return [];
    const exact = openClasses.filter((item) => item.course_title === activeCourse.title);
    if (exact.length > 0) return exact;
    return openClasses.filter((item) => item.category === activeCourse.category);
  }, [activeCourse, openClasses]);

  const matchingSeats = matchingClasses.reduce((sum, item) => sum + remainingSeats(item), 0);
  const scheduleHref = activeCourse
    ? `/schedule?category=${activeCourse.category}&course=${encodeURIComponent(activeCourse.title)}`
    : '/schedule';

  const [currentBand, setCurrentBand] = useState(5.0);
  const [targetBand, setTargetBand] = useState(6.5);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatCourse, setChatCourse] = useState<string | undefined>(undefined);

  const bandEstimate = useMemo(() => {
    const gap = Math.max(0.5, targetBand - currentBand);
    const totalHours = Math.round(gap * 110);
    const weeks = Math.max(4, Math.ceil(totalHours / hoursPerWeek));
    const recommended = courses.find((c) => c.category === 'IELTS') ?? courses[0];
    return { gap, totalHours, weeks, recommended };
  }, [currentBand, targetBand, hoursPerWeek, courses]);

  function openConsult(courseTitle?: string) {
    setChatCourse(courseTitle);
    setChatOpen(true);
  }

  return (
    <div className="aeon-root">
      <header className="aeon-header">
        <div className="aeon-wrap aeon-header-inner">
          <Link href="/landing-lab/aeon" className="aeon-wordmark">
            <img src="/assets/logo-mark.png" alt="" style={{ width: 38, height: 38, objectFit: 'contain' }} />
            <span>ZLAB</span>
          </Link>
          <nav className="aeon-nav" aria-label="Điều hướng chính">
            <a href="#programs">Chương trình học</a>
            <a href="#calculator">Tính Band</a>
            <Link href="/schedule">Lịch khai giảng</Link>
            <Link href="/tests">Kho đề ({tests.length})</Link>
          </nav>
          <div className="aeon-header-actions">
            <Link href={scheduleHref} className="aeon-btn aeon-btn-black">Xem lịch</Link>
            <Link href="/login" className="aeon-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main className="aeon-wrap">
        {/* Editorial Split Hero (No Floor Counts) */}
        <section className="aeon-hero-split">
          <div className="aeon-hero-copy">
            <span className="aeon-tag aeon-tag-lime">Mẫu 9 · AEON Square Academy</span>
            <h1>HỌC TIẾNG ANH CHỦ ĐỘNG, LỘ TRÌNH RÕ RÀNG TỪ NGÀY ĐẦU</h1>
            <p>{content.lead}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <a href="#programs" className="aeon-btn aeon-btn-black">
                <span>Chọn chương trình học</span>
                <ArrowRight size={15} aria-hidden="true" />
              </a>
              <Link href="/tests" className="aeon-btn">Thi thử miễn phí</Link>
            </div>
            <div className="aeon-stat-strip">
              <div className="aeon-stat-box">
                <strong>{courses.length} Khóa học</strong>
                <span>Từ mất gốc đến IELTS 6.5+</span>
              </div>
              <div className="aeon-stat-box">
                <strong>{openClasses.length} Lớp mở</strong>
                <span>{totalSeats} chỗ trống sẵn sàng</span>
              </div>
              <div className="aeon-stat-box">
                <strong>{tests.length} Đề miễn phí</strong>
                <span>Luyện trực tuyến 24/7</span>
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

        {/* AEON 3-Column Interactive Program Explorer */}
        <section id="programs" className="aeon-explorer-section">
          <div className="aeon-section-head">
            <div>
              <span className="aeon-tag aeon-tag-purple">Chương trình học</span>
              <h2>CHỌN TỪNG CHƯƠNG TRÌNH ĐỂ XEM CHI TIẾT &amp; LỊCH MỞ</h2>
              <p>Chọn từng chương trình để xem đầu ra, thời lượng, học phí và số lớp đang mở tuyển sinh.</p>
            </div>
            <Link href="/courses" className="aeon-btn">Xem tất cả khóa học</Link>
          </div>

          {activeCourse && (
            <div className="aeon-explorer">
              <div className="aeon-course-tabs" role="tablist" aria-label="Danh sách chương trình học">
                {courses.map((course, index) => (
                  <button
                    key={course.id}
                    type="button"
                    role="tab"
                    className="aeon-course-tab"
                    aria-selected={selectedIndex === index}
                    onClick={() => setSelectedIndex(index)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <span className="aeon-course-dot" style={{ background: DOT_COLORS[index % DOT_COLORS.length] }} aria-hidden="true" />
                      <span>{course.title}</span>
                    </span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                ))}
              </div>

              <div className="aeon-explorer-photo">
                <img
                  src={COURSE_PHOTOS[selectedIndex % COURSE_PHOTOS.length]}
                  alt={`Lớp học ${activeCourse.title} tại ZLAB`}
                />
              </div>

              <article className="aeon-explorer-detail">
                <span className="aeon-tag aeon-tag-amber">{categories[activeCourse.category]}</span>
                <h3>{activeCourse.title}</h3>
                <div className="aeon-detail-block">
                  <strong>Đầu ra &amp; trình độ:</strong> {activeCourse.level_label}
                </div>
                <div className="aeon-detail-block">
                  <strong>Thời lượng:</strong> {activeCourse.duration_text ?? 'Theo lộ trình'} ·{' '}
                  <strong>Học phí:</strong> {formatTuition(activeCourse.tuition_fee)}
                </div>
                <div className="aeon-detail-block">
                  <strong>Mô tả chương trình:</strong>{' '}
                  {activeCourse.description ?? 'Lộ trình cá nhân hóa cùng giảng viên theo sát tiến độ từng buổi.'}
                </div>
                <div className="aeon-availability">
                  <span>
                    {matchingClasses.length > 0
                      ? `Hiện có ${matchingClasses.length} lớp đang mở (${matchingSeats} chỗ trống)`
                      : `Có ${activeCourse.open_class_count} lớp đang mở (${activeCourse.open_seat_count} chỗ trống)`}
                  </span>
                  <Link href={scheduleHref}>Xem lịch</Link>
                </div>
                <div className="aeon-detail-actions">
                  <button
                    type="button"
                    className="aeon-btn aeon-btn-black"
                    onClick={() => openConsult(activeCourse.title)}
                  >
                    Đăng ký học thử
                  </button>
                  <Link href={scheduleHref} className="aeon-btn">
                    Xem lịch khai giảng
                  </Link>
                </div>
              </article>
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
          <div style={{ display: 'inline-block', background: '#ffffff', padding: '10px 18px', marginTop: 18 }}>
            <img src="/assets/logo-wordmark.png" alt="ZLAB Academy" style={{ height: 46, width: 'auto', display: 'block', objectFit: 'contain' }} />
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
      />
    </div>
  );
}
