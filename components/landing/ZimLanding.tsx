'use client';

import { ArrowRight, Calculator, CalendarDays, ChevronDown, MapPin, Phone, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { CourseCategory } from '@/lib/types/zlab';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';
import { ZlabBookShelf } from './ZlabBookShelf';

const collagePhotos = [
  { src: '/assets/demo/hero-classroom.jpg', alt: 'Lớp học nhóm nhỏ IELTS tại trung tâm ZLAB' },
  { src: '/assets/demo/speaking-1on1.jpg', alt: 'Thực hành IELTS Speaking 1 kèm 1 cùng giảng viên' },
  { src: '/assets/demo/reading-lab.jpg', alt: 'Học viên tự luyện đề Reading trên máy tính bảng' },
  { src: '/assets/demo/students-group.jpg', alt: 'Nhóm học viên ZLAB trao đổi sau giờ học' },
  { src: '/assets/demo/cambridge-class.jpg', alt: 'Lớp tiếng Anh Cambridge cho học sinh THCS' },
  { src: '/assets/demo/campus-lounge.jpg', alt: 'Không gian học tập và sảnh tiếp đón ZLAB' },
];

const coursePhotos = [
  '/assets/demo/hero-classroom.jpg',
  '/assets/demo/cambridge-class.jpg',
  '/assets/demo/speaking-1on1.jpg',
  '/assets/demo/reading-lab.jpg',
];

export default function ZimLanding({
  content,
  courses,
  classes,
  tests,
  posts,
}: {
  content: LandingContent;
  courses: PublicCourse[];
  classes: PublicClass[];
  tests: PublicSampleTest[];
  posts: PublicPostPreview[];
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatCourse, setChatCourse] = useState<string | undefined>(undefined);
  const [currentBand, setCurrentBand] = useState(5.0);
  const [targetBand, setTargetBand] = useState(6.5);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [classFilter, setClassFilter] = useState<'ALL' | CourseCategory>('ALL');
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);

  const activeCourse = courses[selectedIndex] ?? courses[0];
  const openClasses = classes.filter((item) => item.status === 'OPEN');
  const totalSeats = openClasses.reduce((sum, item) => sum + remainingSeats(item), 0);
  const matchingClasses = activeCourse
    ? openClasses.filter((item) => item.category === activeCourse.category || item.course_title === activeCourse.title)
    : [];
  const matchingSeats = matchingClasses.reduce((sum, item) => sum + remainingSeats(item), 0);

  const filteredClasses = useMemo(() => {
    if (classFilter === 'ALL') return openClasses;
    return openClasses.filter((item) => item.category === classFilter);
  }, [classFilter, openClasses]);

  const bandEstimate = useMemo(() => {
    const gap = Math.max(0.5, targetBand - currentBand);
    const totalHours = Math.round(gap * 110);
    const weeks = Math.max(4, Math.ceil(totalHours / hoursPerWeek));
    const recommended =
      courses.find((c) => c.category === 'IELTS') ??
      courses[0];
    return { gap, totalHours, weeks, recommended };
  }, [currentBand, targetBand, hoursPerWeek, courses]);

  function openConsult(courseTitle?: string) {
    setChatCourse(courseTitle);
    setChatOpen(true);
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/zim" className="ll-brand">
            <img src="/assets/logo-mark.png" alt="" />
            <span>ZLAB</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <a href="#programs">Khóa học</a>
            <Link href="/schedule">Lịch khai giảng</Link>
            <Link href="/tests">Thi thử IELTS</Link>
            <Link href="/blog">Bài viết</Link>
            <Link href="/contact">Liên hệ</Link>
          </nav>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-zim-hero">
          <div>
            <h1>
              One Learner, <span>One Journey.</span>
            </h1>
            <p className="ll-zim-lead">
              <strong>{content.title}</strong> — {content.lead}
            </p>
            <div className="ll-zim-actions">
              <Link href="/tests" className="ll-btn ll-btn-primary">
                <span>Kiểm tra trình độ miễn phí</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <button type="button" className="ll-btn" onClick={() => openConsult(activeCourse?.title)}>
                Tư vấn chương trình học
              </button>
            </div>
            <div className="ll-zim-stats" aria-label="Thông số trực tiếp từ hệ thống">
              <div className="ll-zim-stat">
                <strong>{courses.length} chương trình</strong>
                <span>Lộ trình cá nhân hoá</span>
              </div>
              <div className="ll-zim-stat">
                <strong>{openClasses.length} lớp đang mở</strong>
                <span>Cập nhật trực tiếp</span>
              </div>
              <div className="ll-zim-stat">
                <strong>{totalSeats} chỗ trống</strong>
                <span>Sĩ số nhỏ theo dõi sát</span>
              </div>
              <div className="ll-zim-stat">
                <strong>{tests.length} đề thi thử</strong>
                <span>IELTS Reading &amp; Listening</span>
              </div>
              <div className="ll-zim-stat">
                <strong>{posts.length} bài viết</strong>
                <span>Học thuật &amp; lộ trình</span>
              </div>
              <div className="ll-zim-stat">
                <strong>Nhà Bè</strong>
                <span>Học trực tiếp &amp; kèm sát</span>
              </div>
            </div>
          </div>

          <div className="ll-collage" aria-label="Hình ảnh lớp học và học viên ZLAB">
            {collagePhotos.map((photo) => (
              <div className="ll-collage-item" key={photo.src}>
                <img src={photo.src} alt={photo.alt} />
              </div>
            ))}
          </div>
        </section>

        <section id="programs" className="ll-section ll-section-muted">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Chương trình học</h2>
                <p>Chọn từng chương trình để xem đầu ra, thời lượng, học phí và số lớp đang mở tuyển sinh.</p>
              </div>
              <Link href="/courses" className="ll-btn">Xem tất cả khóa học</Link>
            </div>

            {courses.length > 0 && activeCourse && (
              <div className="ll-explorer">
                <div className="ll-course-list" role="tablist" aria-label="Danh sách chương trình học">
                  {courses.map((course, index) => (
                    <button
                      key={course.id}
                      type="button"
                      role="tab"
                      className="ll-course-tab"
                      aria-selected={index === selectedIndex}
                      onClick={() => setSelectedIndex(index)}
                    >
                      <span className="ll-course-tab-dot" aria-hidden="true" />
                      <span>{course.title}</span>
                    </button>
                  ))}
                </div>

                <div className="ll-explorer-photo">
                  <img
                    src={coursePhotos[selectedIndex % coursePhotos.length]}
                    alt={`Hình ảnh minh hoạ ${activeCourse.title}`}
                  />
                </div>

                <article className="ll-explorer-detail">
                  <span className="ll-pill">{categories[activeCourse.category]}</span>
                  <h3>{activeCourse.title}</h3>
                  <div className="ll-detail-block">
                    <strong>Đầu ra &amp; trình độ:</strong> {activeCourse.level_label}
                  </div>
                  <div className="ll-detail-block">
                    <strong>Thời lượng:</strong> {activeCourse.duration_text ?? 'Theo lộ trình cá nhân'} ·{' '}
                    <strong>Học phí:</strong> {formatTuition(activeCourse.tuition_fee)}
                  </div>
                  <div className="ll-detail-block">
                    <strong>Mô tả chương trình:</strong>{' '}
                    {activeCourse.description ?? 'Xây nền tảng vững và luyện đề sát cấu trúc thực tế cùng giáo viên theo sát từng buổi.'}
                  </div>
                  <div className="ll-availability-bar">
                    <span>
                      {matchingClasses.length > 0
                        ? `Hiện có ${matchingClasses.length} lớp đang mở (${matchingSeats} chỗ trống)`
                        : `Có ${activeCourse.open_class_count} lớp đang mở (${activeCourse.open_seat_count} chỗ trống)`}
                    </span>
                    <Link href="/schedule">Xem lịch</Link>
                  </div>
                  <div className="ll-detail-actions">
                    <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult(activeCourse.title)}>
                      Đăng ký học thử
                    </button>
                    <Link href="/schedule" className="ll-btn">
                      Xem lịch khai giảng
                    </Link>
                  </div>
                </article>
              </div>
            )}
          </div>
        </section>

        <section className="ll-section" id="calculator">
          <div className="ll-wrap ll-grid-2" style={{ alignItems: 'center' }}>
            <div>
              <span className="ll-pill"><Calculator size={14} aria-hidden="true" /> Công cụ ước tính lộ trình</span>
              <h2 style={{ margin: '12px 0 10px', fontSize: 'clamp(1.5rem, 2.7vw, 2.15rem)', fontWeight: 900, letterSpacing: '-.025em' }}>
                Tính nhanh thời gian đạt Band mục tiêu
              </h2>
              <p className="ll-muted" style={{ margin: 0, lineHeight: 1.65 }}>
                Chọn trình độ hiện tại, mục tiêu mong muốn và quỹ thời gian học mỗi tuần để xem gợi ý lộ trình và khóa học tương ứng từ dữ liệu trung tâm.
              </p>
              <div className="ll-preset-row" style={{ marginTop: 14 }}>
                {[
                  { label: '4.5 → 6.0', from: 4.5, to: 6.0, hrs: 8 },
                  { label: '5.0 → 6.5', from: 5.0, to: 6.5, hrs: 10 },
                  { label: '5.5 → 7.0', from: 5.5, to: 7.0, hrs: 12 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="ll-preset-btn"
                    aria-pressed={currentBand === preset.from && targetBand === preset.to}
                    onClick={() => {
                      setCurrentBand(preset.from);
                      setTargetBand(preset.to);
                      setHoursPerWeek(preset.hrs);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                <span className="ll-pill ll-pill-green">Chẩn đoán 1:1 miễn phí</span>
                <span className="ll-pill">Giáo trình chuẩn hóa theo cấp độ</span>
              </div>
            </div>

            <div className="ll-calc-box">
              <div className="ll-calc-grid">
                <label className="ll-field">
                  <span>Band hiện tại</span>
                  <select
                    value={currentBand}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setCurrentBand(next);
                      if (targetBand <= next) setTargetBand(Math.min(8.5, next + 1));
                    }}
                  >
                    {[4.0, 4.5, 5.0, 5.5, 6.0, 6.5].map((b) => (
                      <option key={b} value={b}>IELTS {b.toFixed(1)}</option>
                    ))}
                  </select>
                </label>

                <label className="ll-field">
                  <span>Band mục tiêu</span>
                  <select value={targetBand} onChange={(e) => setTargetBand(Number(e.target.value))}>
                    {[5.5, 6.0, 6.5, 7.0, 7.5, 8.0].map((b) => (
                      <option key={b} value={b} disabled={b <= currentBand}>IELTS {b.toFixed(1)}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="ll-field">
                <span>Thời gian học mỗi tuần ({hoursPerWeek} giờ/tuần)</span>
                <input
                  type="range"
                  min={4}
                  max={20}
                  step={2}
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(Number(e.target.value))}
                />
              </label>

              <div className="ll-calc-result">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <strong>Ước tính lộ trình: ~{bandEstimate.weeks} tuần</strong>
                  <span className="ll-pill">Tăng +{bandEstimate.gap.toFixed(1)} Band</span>
                </div>
                <div className="ll-muted" style={{ fontSize: '.9rem' }}>
                  Tổng thời lượng rèn luyện đề xuất: khoảng {bandEstimate.totalHours} giờ (bao gồm giờ học trên lớp và tự luyện đề).
                </div>
                {bandEstimate.recommended && (
                  <div style={{ fontSize: '.9rem', fontWeight: 700, color: 'var(--ll-ink)' }}>
                    Khóa gợi ý: {bandEstimate.recommended.title} · {formatTuition(bandEstimate.recommended.tuition_fee)}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="ll-btn ll-btn-primary"
                onClick={() => openConsult(bandEstimate.recommended?.title)}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Nhận kế hoạch chi tiết cho Band {targetBand.toFixed(1)}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="ll-section ll-section-muted" id="lich-tuyen-sinh">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Lớp đang tuyển sinh</h2>
                <p>Theo dõi sĩ số còn trống theo thời gian thực và chạm “Chi tiết” để xem giảng viên, cơ sở.</p>
              </div>
              <Link href="/schedule" className="ll-btn">Xem lịch học đầy đủ</Link>
            </div>

            <div className="ll-filter-tabs" role="group" aria-label="Lọc lớp đang tuyển sinh">
              <button
                type="button"
                className="ll-filter-tab"
                aria-pressed={classFilter === 'ALL'}
                onClick={() => setClassFilter('ALL')}
              >
                Tất cả ({openClasses.length})
              </button>
              {(Object.keys(categories) as CourseCategory[]).map((key) => {
                const count = openClasses.filter((c) => c.category === key).length;
                if (!count) return null;
                return (
                  <button
                    key={key}
                    type="button"
                    className="ll-filter-tab"
                    aria-pressed={classFilter === key}
                    onClick={() => setClassFilter(key)}
                  >
                    {categories[key]} ({count})
                  </button>
                );
              })}
            </div>

            <div className="ll-enroll-list">
              {filteredClasses.map((item) => {
                const seats = remainingSeats(item);
                const isExpanded = expandedClassId === item.id;
                return (
                  <article className="ll-enroll-row" key={item.id}>
                    <div className="ll-enroll-main">
                      <div>
                        <span className="ll-pill">{item.level_label}</span>
                        <h3 style={{ margin: '8px 0 0', fontSize: '1.14rem', fontWeight: 800 }}>{item.name}</h3>
                        <div className="ll-enroll-facts">
                          <span>Học phí <strong>{formatTuition(item.tuition_fee)}</strong></span>
                          <span>Thời lượng <strong>{item.duration_text || 'Liên hệ'}</strong></span>
                        </div>
                      </div>

                      <div className="ll-muted" style={{ fontSize: '.9rem', display: 'grid', gap: 4 }}>
                        <strong style={{ color: 'var(--ll-ink)' }}>
                          <CalendarDays size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
                          {localDate(item.start_date)}
                        </strong>
                        <span>{item.schedule_text}</span>
                      </div>

                      <div className="ll-seat-box">
                        <span className="ll-seat-pill" data-full={!seats}>
                          {seats ? `Còn ${seats} chỗ` : 'Đã đủ chỗ'}
                        </span>
                        <progress
                          className="ll-seat-progress"
                          value={seats}
                          max={item.max_students}
                          aria-label={`Chỗ còn trống lớp ${item.name}`}
                        >
                          {seats} / {item.max_students}
                        </progress>
                      </div>

                      <div className="ll-enroll-actions">
                        <button
                          type="button"
                          className="ll-btn"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedClassId(isExpanded ? null : item.id)}
                        >
                          <span>Chi tiết</span>
                          <ChevronDown size={15} style={{ transform: isExpanded ? 'rotate(180deg)' : 'none' }} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="ll-btn ll-btn-primary"
                          onClick={() => openConsult(`${item.course_title} — ${item.name}`)}
                        >
                          Hỏi lớp này
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="ll-enroll-extra">
                        <span>Khóa: <strong>{item.course_title}</strong></span>
                        <span>Giảng viên: <strong>{item.teacher_name}</strong></span>
                        <span>Cơ sở: <strong>{item.campus}</strong></span>
                        <span>Đã đăng ký: <strong>{item.enrolled_count}/{item.max_students} học viên</strong></span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="ll-section">
          <div className="ll-wrap">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end', marginBottom: 14 }}>
              <Link href="/tests" className="ll-btn ll-btn-primary">Vào kho đề miễn phí ({tests.length})</Link>
              <Link href="/blog" className="ll-btn">Bài viết học thuật ({posts.length})</Link>
              <Link href="/landing-lab/widgets" className="ll-btn ll-btn-accent">Xem 8 Widget Tương tác</Link>
            </div>
            <ZlabBookShelf testCount={tests.length} />
          </div>
        </section>
      </main>

      <footer className="ll-footer">
        <div className="ll-wrap ll-footer-inner">
          <div>
            <strong>ZLAB Education</strong>
            <p style={{ margin: '6px 0 0' }}><MapPin size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {content.address}</p>
          </div>
          <div>
            <a href={content.phoneHref} className="ll-btn"><Phone size={15} aria-hidden="true" /> {content.phone}</a>
          </div>
        </div>
      </footer>

      <ConsultPopup courses={courses} open={chatOpen} onOpenChange={setChatOpen} preselectedCourse={chatCourse} />
      <ConceptSwitcher current="zim" />
    </>
  );
}
