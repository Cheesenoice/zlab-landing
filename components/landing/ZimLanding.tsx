'use client';

import { ArrowRight, BookOpen, CalendarDays, Clock3, GraduationCap, MapPin, Phone, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';
import { ZlabBookShelf, getTestIllustration } from './ZlabBookShelf';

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

  const activeCourse = courses[selectedIndex] ?? courses[0];
  const openClasses = classes.filter((item) => item.status === 'OPEN');
  const totalSeats = openClasses.reduce((sum, item) => sum + remainingSeats(item), 0);
  const matchingClasses = activeCourse
    ? openClasses.filter((item) => item.category === activeCourse.category || item.course_title === activeCourse.title)
    : [];
  const matchingSeats = matchingClasses.reduce((sum, item) => sum + remainingSeats(item), 0);

  function openConsult(courseTitle?: string) {
    setChatCourse(courseTitle);
    setChatOpen(true);
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/zim" className="ll-brand">
            <img src="/assets/logo.avif" alt="" />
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

        <section className="ll-section">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Thi thử IELTS miễn phí &amp; Bài viết học thuật</h2>
                <p>Trải nghiệm ngay giao diện làm đề chuẩn thi thật có Highlight, Hint và giải thích chi tiết.</p>
              </div>
              <Link href="/tests" className="ll-btn ll-btn-primary">Vào kho đề miễn phí</Link>
            </div>
            <div style={{ marginBottom: 28 }}>
              <ZlabBookShelf testCount={tests.length} />
            </div>
            <div className="ll-grid-3">
              {tests.map((test, idx) => (
                <article className="ll-card" key={test.id}>
                  <div className="zbook-thumb-banner">
                    <img src={getTestIllustration(idx, test.title)} alt={test.title} />
                  </div>
                  <span className="ll-pill ll-pill-yellow">Đề thi thử miễn phí</span>
                  <h3>{test.title}</h3>
                  <div className="ll-meta-row">
                    <span><Clock3 size={15} aria-hidden="true" /> {test.duration_minutes} phút</span>
                    <span><BookOpen size={15} aria-hidden="true" /> {test.question_count} câu hỏi</span>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <Link href={`/tests/${test.id}`} className="ll-btn ll-btn-primary" style={{ width: '100%' }}>
                      Làm bài ngay
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {posts.length > 0 && (
              <div className="ll-grid-3" style={{ marginTop: 22 }}>
                {posts.map((post) => (
                  <article className="ll-card" key={post.id}>
                    <span className="ll-pill">Bài viết SEO</span>
                    <h3>{post.title}</h3>
                    <p>{post.excerpt ?? 'Chia sẻ kinh nghiệm học tập và lộ trình chinh phục mục tiêu tại ZLAB.'}</p>
                    <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                      <Link href={`/blog/${post.slug}`} className="ll-btn">Đọc bài viết</Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="ll-section ll-section-muted">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Lớp sắp khai giảng</h2>
                <p>Dữ liệu lớp học và sĩ số trống đồng bộ trực tiếp từ hệ thống quản trị trung tâm.</p>
              </div>
              <Link href="/schedule" className="ll-btn">Xem đầy đủ lịch học</Link>
            </div>
            <div className="ll-grid-3">
              {openClasses.slice(0, 3).map((item) => (
                <article className="ll-card" key={item.id}>
                  <span className="ll-pill ll-pill-green">Còn {remainingSeats(item)} chỗ</span>
                  <h3>{item.name}</h3>
                  <p>{item.course_title} · {item.level_label}</p>
                  <div className="ll-meta-row">
                    <span><CalendarDays size={15} aria-hidden="true" /> {item.schedule_text}</span>
                    <span><GraduationCap size={15} aria-hidden="true" /> {item.teacher_name}</span>
                    <span><Users size={15} aria-hidden="true" /> Khai giảng {localDate(item.start_date)}</span>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <button type="button" className="ll-btn ll-btn-primary" style={{ width: '100%' }} onClick={() => openConsult(item.course_title)}>
                      Giữ chỗ lớp này
                    </button>
                  </div>
                </article>
              ))}
            </div>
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
