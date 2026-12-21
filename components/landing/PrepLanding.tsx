'use client';

import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3, GraduationCap, MapPin, Phone } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { CourseCategory } from '@/lib/types/zlab';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultFormFields, ConsultPopup } from './LandingLabShared';
import { ZlabBookShelf } from './ZlabBookShelf';

export default function PrepLanding({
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
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CourseCategory>('ALL');
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>(undefined);

  const visibleCourses = categoryFilter === 'ALL'
    ? courses
    : courses.filter((course) => course.category === categoryFilter);
  const openClasses = classes.filter((item) => item.status === 'OPEN');

  function openConsult(title?: string) {
    setSelectedCourse(title);
    setChatOpen(true);
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/prep" className="ll-brand">
            <img src="/assets/logo-mark.png" alt="" />
            <span>ZLAB</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <Link href="/tests">Phòng luyện đề</Link>
            <a href="#roadmap">Lộ trình khóa học</a>
            <a href="#classes">Lớp sắp mở</a>
            <Link href="/blog">Tài liệu SEO</Link>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/tests" className="ll-btn ll-btn-primary">Luyện đề ngay</Link>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-prep-hero">
          <div>
            <span className="ll-pill">Luyện thi IELTS &amp; Tiếng Anh định hướng mục tiêu</span>
            <h1 style={{ marginTop: 12 }}>
              Luyện đề chuẩn thi thật, bứt tốc band điểm cùng ZLAB.
            </h1>
            <p className="ll-zim-lead">
              {content.lead} Học viên được thực hành trực tiếp trên bộ đề Reading/Listening có highlight, gợi ý từng bước và lời giải chi tiết.
            </p>
            <div className="ll-zim-actions">
              <Link href="/tests" className="ll-btn ll-btn-primary">
                <span>Mở kho đề miễn phí</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <button type="button" className="ll-btn ll-btn-accent" onClick={() => openConsult()}>
                Nhận lộ trình cá nhân
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 20, fontSize: '.9rem', color: 'var(--ll-muted)' }}>
              <span><CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', color: 'var(--ll-blue)' }} aria-hidden="true" /> Chấm điểm Band 0.0–9.0</span>
              <span><CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', color: 'var(--ll-blue)' }} aria-hidden="true" /> Định vị dẫn chứng trong bài đọc</span>
              <span><CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', color: 'var(--ll-blue)' }} aria-hidden="true" /> Lớp học sĩ số nhỏ</span>
            </div>
          </div>

          <div className="ll-prep-panel">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <strong>Đề thi thử nổi bật (Miễn phí)</strong>
              <span className="ll-pill ll-pill-yellow">Không cần đăng nhập</span>
            </div>
            <div className="ll-ed-frame" style={{ aspectRatio: '16 / 9' }}>
              <img src="/assets/demo/reading-lab.jpg" alt="Phòng luyện thi IELTS tương tác tại ZLAB" />
            </div>
            {tests.map((test) => (
              <Link href={`/tests/${test.id}`} className="ll-prep-test-row" key={test.id}>
                <div>
                  <strong style={{ display: 'block', fontSize: '.95rem' }}>{test.title}</strong>
                  <span style={{ fontSize: '.82rem', color: 'var(--ll-muted)' }}>
                    {test.question_count} câu hỏi · {test.duration_minutes} phút
                  </span>
                </div>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <section id="roadmap" className="ll-section ll-section-muted">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Lộ trình khóa học &amp; Học phí</h2>
                <p>Lọc theo mục tiêu để chọn chương trình phù hợp nhất.</p>
              </div>
            </div>

            <div className="ll-filter-tabs" role="group" aria-label="Lọc khóa học theo danh mục">
              <button type="button" className="ll-filter-tab" aria-pressed={categoryFilter === 'ALL'} onClick={() => setCategoryFilter('ALL')}>
                Tất cả ({courses.length})
              </button>
              {(Object.keys(categories) as CourseCategory[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className="ll-filter-tab"
                  aria-pressed={categoryFilter === key}
                  onClick={() => setCategoryFilter(key)}
                >
                  {categories[key]}
                </button>
              ))}
            </div>

            <div className="ll-grid-3">
              {visibleCourses.map((course) => (
                <article className="ll-card" key={course.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="ll-pill">{categories[course.category]}</span>
                    <span className="ll-pill ll-pill-green">{course.open_seat_count} chỗ trống</span>
                  </div>
                  <h3>{course.title}</h3>
                  <p>{course.description ?? course.level_label}</p>
                  <div className="ll-meta-row">
                    <span><Clock3 size={15} aria-hidden="true" /> {course.duration_text ?? 'Theo lộ trình'}</span>
                    <span><strong>{formatTuition(course.tuition_fee)}</strong></span>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <button type="button" className="ll-btn ll-btn-primary" style={{ width: '100%' }} onClick={() => openConsult(course.title)}>
                      Nhận tư vấn lộ trình
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="classes" className="ll-section">
          <div className="ll-wrap">
            <div style={{ marginBottom: 28 }}>
              <ZlabBookShelf testCount={tests.length} />
            </div>
            <div className="ll-section-head">
              <div>
                <h2>Lớp học đang mở &amp; Tài liệu SEO</h2>
                <p>Đăng ký giữ chỗ trực tiếp hoặc đọc hướng dẫn phương pháp từ giáo viên ZLAB.</p>
              </div>
              <Link href="/schedule" className="ll-btn">Xem lịch khai giảng</Link>
            </div>
            <div className="ll-grid-3">
              {openClasses.slice(0, 3).map((item) => (
                <article className="ll-card" key={item.id}>
                  <span className="ll-pill ll-pill-green">Còn {remainingSeats(item)} chỗ</span>
                  <h3>{item.name}</h3>
                  <div className="ll-meta-row">
                    <span><CalendarDays size={15} aria-hidden="true" /> {item.schedule_text}</span>
                    <span><GraduationCap size={15} aria-hidden="true" /> {item.teacher_name}</span>
                    <span><BookOpen size={15} aria-hidden="true" /> {localDate(item.start_date)}</span>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <button type="button" className="ll-btn" style={{ width: '100%' }} onClick={() => openConsult(item.course_title)}>
                      Giữ chỗ ngay
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {posts.length > 0 && (
              <div className="ll-grid-3" style={{ marginTop: 20 }}>
                {posts.map((post) => (
                  <article className="ll-card" key={post.id}>
                    <span className="ll-pill">Bài viết hướng dẫn</span>
                    <h3>{post.title}</h3>
                    <p>{post.excerpt ?? 'Phương pháp học tập hiệu quả tại ZLAB.'}</p>
                    <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                      <Link href={`/blog/${post.slug}`} className="ll-btn">Đọc tiếp</Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="ll-section ll-section-muted">
          <div className="ll-wrap ll-grid-2" style={{ alignItems: 'center' }}>
            <div>
              <h2>Chưa biết chọn lộ trình nào?</h2>
              <p style={{ color: 'var(--ll-muted)', lineHeight: 1.65 }}>
                Để lại số điện thoại, ZLAB sẽ liên hệ đặt lịch test trình độ và gợi ý lớp phù hợp nhất với lịch rảnh của bạn.
              </p>
              <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
                <div><MapPin size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" /> {content.address}</div>
                <div><Phone size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" /> {content.phone}</div>
              </div>
            </div>
            <ConsultFormFields courses={courses} preselectedCourse={selectedCourse} />
          </div>
        </section>
      </main>

      <ConsultPopup courses={courses} open={chatOpen} onOpenChange={setChatOpen} preselectedCourse={selectedCourse} />
      <ConceptSwitcher current="prep" />
    </>
  );
}
