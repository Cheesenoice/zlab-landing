'use client';

import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2,
  GraduationCap, MessageSquare, Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultFormFields, ConsultPopup } from './LandingLabShared';
import { ZlabBookShelf, getTestIllustration } from './ZlabBookShelf';

const gradeTracks = [
  {
    id: 'grade-6-7',
    badge: 'Khối 6–7 (THCS)',
    title: 'Xây nền Cambridge KET / PET vững từ lớp 6–7',
    desc: 'Giúp học sinh cấp 2 làm chủ ngữ âm, từ vựng nền tảng và phản xạ giao tiếp tự nhiên thông qua bài học tương tác.',
    outcomes: [
      'Củng cố toàn bộ ngữ pháp trọng tâm cấp THCS',
      'Luyện 4 kỹ năng chuẩn định dạng Cambridge KET / PET',
      'Báo cáo tiến độ học tập gửi phụ huynh định kỳ',
    ],
    photo: '/assets/demo/cambridge-class.jpg',
    alt: 'Học sinh THCS học tiếng Anh Cambridge tại ZLAB',
  },
  {
    id: 'grade-8-9',
    badge: 'Khối 8–9 (Chuyển cấp)',
    title: 'Bứt phá Tiếng Anh 9 & Chuyển tiếp Pre-IELTS',
    desc: 'Kết hợp ôn thi vào 10 hiệu quả và làm quen sớm với tư duy đọc hiểu học thuật IELTS.',
    outcomes: [
      'Thành thạo cấu trúc đề thi vào 10 và kỹ thuật đọc nhanh',
      'Làm quen dạng bài Reading & Listening IELTS mức 4.5–5.5',
      'Thực hành đều đặn trên hệ thống đề số hóa',
    ],
    photo: '/assets/demo/students-group.jpg',
    alt: 'Nhóm học sinh cấp 2-3 năng động tại trung tâm ZLAB',
  },
  {
    id: 'grade-10-12',
    badge: 'Khối 10–12 (THPT)',
    title: 'Chinh phục IELTS 6.5–7.5+ xét tuyển Đại học',
    desc: 'Lộ trình tăng band rõ ràng theo từng giai đoạn, có coaching Speaking 1:1 và chữa bài Writing chi tiết.',
    outcomes: [
      'Chiến lược xử lý Reading & Listening tối ưu thời gian',
      'Chữa bài Writing & Speaking 1:1 sát tiêu chí chấm thi',
      'Phòng luyện đề có highlight & định vị dẫn chứng từng câu',
    ],
    photo: '/assets/demo/hero-classroom.jpg',
    alt: 'Lớp học nhóm nhỏ IELTS dành cho học sinh THPT tại ZLAB',
  },
];

export default function TeenStudioLanding({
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
  const [trackIndex, setTrackIndex] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>(undefined);
  const openClasses = classes.filter((item) => item.status === 'OPEN');
  const activeTrack = gradeTracks[trackIndex] ?? gradeTracks[0];

  function openConsult(courseName?: string) {
    setSelectedCourse(courseName);
    setChatOpen(true);
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/teen-studio" className="ll-brand" aria-label="ZLAB Teen">
            <img src="/assets/logo-zlab.png" alt="ZLAB" />
            <span>Teen</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <a href="#grade-tracks">Theo khối lớp</a>
            <a href="#teen-books">Bộ sách ZLAB</a>
            <a href="#teen-tests">Bài luyện mẫu</a>
            <a href="#classes">Lớp khai giảng</a>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
              Học thử
            </button>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-ed-hero">
          <div>
            <span className="ll-pill ll-pill-yellow"><Sparkles size={14} aria-hidden="true" /> Mẫu 8 · ZLAB Teen Studio (Cấp 2 &amp; Cấp 3)</span>
            <h1 style={{ marginTop: 14 }}>
              Học tiếng Anh đúng nhịp cho học sinh cấp 2 &amp; cấp 3
            </h1>
            <p className="ll-zim-lead">
              {content.lead} Thiết kế thân thiện cho lứa tuổi THCS &amp; THPT: lớp nhóm nhỏ tương tác cao, bộ sách minh họa trực quan và kho đề online làm ngay trên điện thoại.
            </p>
            <div className="ll-zim-actions">
              <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
                <span>Đăng ký kiểm tra trình độ</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              <Link href="/tests" className="ll-btn ll-btn-accent">Thử ngay bộ đề ZLAB</Link>
            </div>
          </div>
          <div className="ll-ed-frame">
            <img src="/assets/demo/cambridge-class.jpg" alt="Học sinh cấp 2 và cấp 3 học tập tại ZLAB" />
          </div>
        </section>

        <section id="grade-tracks" className="ll-section ll-section-soft">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Chọn lộ trình theo khối lớp</h2>
                <p>Phụ huynh và học sinh chọn đúng cấp lớp để xem mục tiêu và phương pháp phù hợp.</p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {gradeTracks.map((track, idx) => (
                  <button
                    key={track.id}
                    type="button"
                    className={trackIndex === idx ? 'll-btn ll-btn-primary' : 'll-btn'}
                    onClick={() => setTrackIndex(idx)}
                  >
                    {track.badge}
                  </button>
                ))}
              </div>
            </div>

            <div className="ll-journey-stage">
              <div style={{ display: 'grid', gap: 14 }}>
                <span className="ll-pill ll-pill-yellow">{activeTrack.badge}</span>
                <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-.02em' }}>{activeTrack.title}</h3>
                <p className="ll-muted" style={{ margin: 0, lineHeight: 1.7 }}>{activeTrack.desc}</p>
                <div style={{ display: 'grid', gap: 8 }}>
                  {activeTrack.outcomes.map((out) => (
                    <div key={out} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '.92rem' }}>
                      <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--ll-blue)' }} aria-hidden="true" />
                      <span>{out}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult(activeTrack.badge)}>
                    Nhận tư vấn cho {activeTrack.badge}
                  </button>
                  <Link href="/tests" className="ll-btn">Làm bài kiểm tra mẫu</Link>
                </div>
              </div>
              <div className="ll-ed-frame" style={{ aspectRatio: '4 / 3' }}>
                <img src={activeTrack.photo} alt={activeTrack.alt} />
              </div>
            </div>
          </div>
        </section>

        <section id="teen-books" className="ll-wrap ll-section">
          <ZlabBookShelf
            heading="Tủ sách ZLAB Teen Edition"
            subheading="Bộ bìa sách thiết kế riêng cho học sinh THCS & THPT luyện Reading, Listening, Cambridge và Từ vựng."
            testCount={tests.length}
          />
        </section>

        <section id="teen-tests" className="ll-section ll-section-soft">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Bài luyện tập trực quan</h2>
                <p>Mỗi bài luyện đi kèm ảnh minh họa chủ đề, đồng hồ bấm giờ và giải thích chi tiết.</p>
              </div>
              <Link href="/tests" className="ll-btn">Mở tất cả {tests.length} đề</Link>
            </div>

            <div className="ll-grid-3">
              {tests.map((test, idx) => (
                <article key={test.id} className="ll-card" style={{ padding: 16 }}>
                  <div className="zbook-thumb-banner">
                    <img src={getTestIllustration(idx, test.title)} alt={test.title} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="ll-pill ll-pill-green">Luyện miễn phí</span>
                    <span className="ll-muted" style={{ fontSize: '.84rem', fontWeight: 700 }}>{test.question_count} câu · {test.duration_minutes} phút</span>
                  </div>
                  <h3>{test.title}</h3>
                  <Link href={`/tests/${encodeURIComponent(test.id)}`} className="ll-btn ll-btn-primary" style={{ marginTop: 'auto' }}>
                    <span>Làm bài ngay</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="classes" className="ll-wrap ll-section">
          <div className="ll-section-head">
            <div>
              <h2>Khóa học &amp; Lịch lớp đang mở</h2>
              <p>Cập nhật sĩ số còn trống và học phí trực tiếp từ hệ thống ZLAB.</p>
            </div>
          </div>
          <div className="ll-grid-3">
            {courses.map((course) => (
              <article key={course.id} className="ll-card">
                <span className="ll-pill">{categories[course.category]}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="ll-meta-row">
                  <span><GraduationCap size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {formatTuition(course.tuition_fee)}</span>
                  <span>{course.duration_text ?? 'Theo lộ trình'}</span>
                </div>
                <button type="button" className="ll-btn ll-btn-primary" style={{ marginTop: 'auto' }} onClick={() => openConsult(course.title)}>
                  Đăng ký tư vấn
                </button>
              </article>
            ))}
          </div>

          <div className="ll-schedule-list" style={{ marginTop: 24 }}>
            {openClasses.map((item) => (
              <div key={item.id} className="ll-schedule-row">
                <div>
                  <strong style={{ display: 'block' }}>{item.name}</strong>
                  <span className="ll-muted" style={{ fontSize: '.88rem' }}>{item.course_title} · GV {item.teacher_name}</span>
                </div>
                <div className="ll-muted" style={{ fontSize: '.9rem' }}>
                  <div><CalendarDays size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Khai giảng {localDate(item.start_date)}</div>
                  <div>{item.schedule_text || 'Lịch học linh hoạt'}</div>
                </div>
                <span className="ll-pill ll-pill-green">Còn {remainingSeats(item)} chỗ</span>
                <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult(`${item.course_title} — ${item.name}`)}>
                  Giữ chỗ
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="ll-section ll-section-soft">
          <div className="ll-wrap ll-grid-2" style={{ alignItems: 'start' }}>
            <div>
              <h2>Chia sẻ kinh nghiệm học tập</h2>
              <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                {posts.map((post) => (
                  <Link key={post.slug} href={`/blog/${post.slug}`} className="ll-prep-test-row">
                    <div>
                      <strong style={{ display: 'block' }}>{post.title}</strong>
                      <span className="ll-muted" style={{ fontSize: '.88rem' }}>{post.excerpt}</span>
                    </div>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
            <div className="ll-card" style={{ padding: 24 }}>
              <h3>Đăng ký học thử cho học sinh</h3>
              <p>Phụ huynh hoặc học sinh để lại thông tin để đặt lịch kiểm tra trình độ miễn phí.</p>
              <ConsultFormFields courses={courses} preselectedCourse={selectedCourse} />
            </div>
          </div>
        </section>
      </main>

      <footer className="ll-footer">
        <div className="ll-wrap ll-footer-inner">
          <div>
            <strong>ZLAB English Academy</strong>
            <div><BookOpen size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {content.address}</div>
          </div>
          <div>Hotline: {content.phone}{content.hours ? ` · ${content.hours}` : ''}</div>
        </div>
      </footer>

      <button
        type="button"
        className="ll-chat-trigger"
        onClick={() => openConsult(selectedCourse)}
        aria-label="Mở hộp thoại tư vấn"
      >
        <MessageSquare size={18} aria-hidden="true" />
        <span>Chat tư vấn</span>
      </button>

      <ConceptSwitcher current="teen-studio" />
      <ConsultPopup
        open={chatOpen}
        onOpenChange={setChatOpen}
        courses={courses}
        preselectedCourse={selectedCourse}
      />
    </>
  );
}
