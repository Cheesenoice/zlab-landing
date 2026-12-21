'use client';

import { ArrowRight, BookOpen, CalendarDays, Clock3, GraduationCap, MapPin, Phone } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultFormFields, ConsultPopup } from './LandingLabShared';

const studentShowcase = [
  { src: '/assets/demo/hero-classroom.jpg', name: 'Lớp nhóm nhỏ 1:8', role: 'Tương tác trực tiếp' },
  { src: '/assets/demo/speaking-1on1.jpg', name: 'Coaching Speaking 1:1', role: 'Sửa phát âm & ý tưởng' },
  { src: '/assets/demo/reading-lab.jpg', name: 'Phòng tự luyện đề', role: 'Highlight & dẫn chứng' },
  { src: '/assets/demo/students-group.jpg', name: 'Cộng đồng học viên', role: 'Đồng hành xuyên suốt' },
];

export default function EditorialLanding({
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
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>(undefined);
  const openClasses = classes.filter((item) => item.status === 'OPEN');

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/editorial" className="ll-brand">
            <img src="/assets/logo-mark.png" alt="" />
            <span>ZLAB</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <a href="#classes">Lịch lớp mở</a>
            <a href="#courses">Chương trình</a>
            <Link href="/tests">Luyện đề</Link>
            <Link href="/blog">Bài viết</Link>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <a href="#consult" className="ll-btn ll-btn-primary">Đăng ký tư vấn</a>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-ed-hero">
          <div>
            <span className="ll-pill ll-pill-yellow">{content.note}</span>
            <h1 style={{ marginTop: 14 }}>{content.title}</h1>
            <p className="ll-zim-lead">{content.lead}</p>
            <div className="ll-zim-actions">
              <a href="#consult" className="ll-btn ll-btn-primary">
                <span>Đặt lịch kiểm tra đầu vào</span>
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <Link href="/tests" className="ll-btn">Làm đề thi thử</Link>
            </div>
          </div>
          <div className="ll-ed-frame">
            <img src="/assets/demo/campus-lounge.jpg" alt="Không gian học tập tại trung tâm ZLAB" />
          </div>
        </section>

        <section id="classes" className="ll-section ll-section-muted">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Lịch khai giảng &amp; Chỗ trống hiện tại</h2>
                <p>Lớp sĩ số nhỏ, theo dõi tiến độ từng tuần cùng giáo viên phụ trách.</p>
              </div>
              <Link href="/schedule" className="ll-btn">Xem toàn bộ lịch học</Link>
            </div>
            <div className="ll-schedule-table">
              {openClasses.map((item) => (
                <div className="ll-schedule-row" key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <div style={{ fontSize: '.88rem', color: 'var(--ll-muted)', marginTop: 2 }}>
                      {item.course_title} · {item.level_label}
                    </div>
                  </div>
                  <div className="ll-meta-row">
                    <span><CalendarDays size={15} aria-hidden="true" /> {item.schedule_text}</span>
                    <span><GraduationCap size={15} aria-hidden="true" /> {item.teacher_name}</span>
                  </div>
                  <div>
                    <span className="ll-pill ll-pill-green">Còn {remainingSeats(item)} chỗ</span>
                    <div style={{ fontSize: '.82rem', color: 'var(--ll-muted)', marginTop: 4 }}>
                      Khai giảng {localDate(item.start_date)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ll-btn ll-btn-primary"
                    onClick={() => { setSelectedCourse(item.course_title); setChatOpen(true); }}
                  >
                    Giữ chỗ
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="ll-section">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Nhịp học thực tế tại ZLAB</h2>
                <p>Hình ảnh học viên đang theo học các lộ trình IELTS, Cambridge và phổ thông tại cơ sở Nhà Bè.</p>
              </div>
            </div>
            <div className="ll-grid-4">
              {studentShowcase.map((item) => (
                <article className="ll-portrait-card" key={item.src}>
                  <img src={item.src} alt={`${item.name} - ${item.role}`} />
                  <div className="ll-portrait-body">
                    <h3>{item.name}</h3>
                    <p>{item.role}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="courses" className="ll-section ll-section-muted">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Chương trình đào tạo &amp; Luyện đề miễn phí</h2>
                <p>Học phí minh bạch, giáo trình cập nhật và kho đề đọc hiểu chuẩn phòng thi.</p>
              </div>
            </div>
            <div className="ll-grid-3">
              {courses.slice(0, 3).map((course) => (
                <article className="ll-card" key={course.id}>
                  <span className="ll-pill">{categories[course.category]}</span>
                  <h3>{course.title}</h3>
                  <p>{course.description ?? course.level_label}</p>
                  <div className="ll-meta-row">
                    <span><strong>{formatTuition(course.tuition_fee)}</strong></span>
                    <span>{course.duration_text ?? 'Theo lộ trình'}</span>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <button
                      type="button"
                      className="ll-btn"
                      style={{ width: '100%' }}
                      onClick={() => { setSelectedCourse(course.title); setChatOpen(true); }}
                    >
                      Nhận tư vấn khóa này
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {tests.length > 0 && (
              <div className="ll-grid-3" style={{ marginTop: 20 }}>
                {tests.map((test) => (
                  <article className="ll-card" key={test.id}>
                    <span className="ll-pill ll-pill-yellow">Thi thử miễn phí</span>
                    <h3>{test.title}</h3>
                    <div className="ll-meta-row">
                      <span><Clock3 size={15} aria-hidden="true" /> {test.duration_minutes} phút</span>
                      <span><BookOpen size={15} aria-hidden="true" /> {test.question_count} câu</span>
                    </div>
                    <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                      <Link href={`/tests/${test.id}`} className="ll-btn ll-btn-primary" style={{ width: '100%' }}>
                        Vào làm bài
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section id="consult" className="ll-section">
          <div className="ll-wrap ll-grid-2" style={{ alignItems: 'start' }}>
            <div>
              <span className="ll-pill">Liên hệ &amp; Tư vấn 1:1</span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', margin: '12px 0' }}>
                Nhận lộ trình học và lịch test đầu vào miễn phí
              </h2>
              <p style={{ color: 'var(--ll-muted)', lineHeight: 1.65 }}>
                Để lại thông tin, đội ngũ ZLAB sẽ kiểm tra lịch lớp phù hợp và gửi bạn lịch hẹn trực tiếp tại cơ sở hoặc online.
              </p>
              <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
                <div><MapPin size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" /> {content.address}</div>
                <div><Phone size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" /> {content.phone}</div>
              </div>
              {posts.length > 0 && (
                <div style={{ marginTop: 22 }}>
                  <strong style={{ display: 'block', marginBottom: 8 }}>Bài viết mới nhất</strong>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {posts.map((post) => (
                      <li key={post.id}><Link href={`/blog/${post.slug}`}>{post.title}</Link></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <ConsultFormFields courses={courses} preselectedCourse={selectedCourse} />
          </div>
        </section>
      </main>

      <ConsultPopup courses={courses} open={chatOpen} onOpenChange={setChatOpen} preselectedCourse={selectedCourse} />
      <ConceptSwitcher current="editorial" />
    </>
  );
}
