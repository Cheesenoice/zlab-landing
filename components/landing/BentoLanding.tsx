'use client';

import {
  ArrowRight, BookOpen, Calculator, CalendarDays, ChevronDown,
  Clock3, Compass, GraduationCap, MessageSquare, Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultFormFields, ConsultPopup } from './LandingLabShared';

const faqs = [
  {
    q: 'Kiểm tra đầu vào tại ZLAB diễn ra như thế nào?',
    a: 'Học viên làm bài đánh giá nhanh kỹ năng đọc hiểu và trao đổi trực tiếp 15 phút với giảng viên để xác định đúng trình độ hiện tại và lộ trình phù hợp.',
  },
  {
    q: 'Học viên có được dùng phòng luyện đề Reading online miễn phí không?',
    a: 'Có. Học viên và khách tham quan đều có thể mở kho đề thi thử trên web để trải nghiệm giao diện highlight, bật gợi ý dẫn chứng và xem giải thích chi tiết.',
  },
  {
    q: 'Sĩ số mỗi lớp tại ZLAB là bao nhiêu?',
    a: 'Các lớp được thiết kế theo quy mô nhỏ để giảng viên theo sát từng bài viết, từng lỗi phát âm và tiến độ làm đề của mỗi học viên.',
  },
  {
    q: 'Tôi có thể đăng ký học thử trước khi đóng học phí không?',
    a: 'Bạn chỉ cần để lại số điện thoại hoặc chọn lớp đang mở lịch khai giảng bên dưới để trung tâm sắp xếp buổi trải nghiệm thực tế.',
  },
];

export default function BentoLanding({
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
  const [currentBand, setCurrentBand] = useState(5.0);
  const [targetBand, setTargetBand] = useState(6.5);
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>(undefined);

  const openClasses = classes.filter((item) => item.status === 'OPEN');

  const estimate = useMemo(() => {
    const gap = Math.max(0.5, targetBand - currentBand);
    const totalHours = Math.round(gap * 110);
    const weeks = Math.max(4, Math.ceil(totalHours / hoursPerWeek));
    const recommended =
      targetBand >= 7.0
        ? courses.find((c) => c.category === 'IELTS') ?? courses[0]
        : currentBand <= 4.5
          ? courses.find((c) => c.category === 'CAMBRIDGE' || c.category === 'THCS_THPT') ?? courses[0]
          : courses[0];
    return { gap, totalHours, weeks, recommended };
  }, [currentBand, targetBand, hoursPerWeek, courses]);

  function openConsult(courseName?: string) {
    setSelectedCourse(courseName);
    setChatOpen(true);
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/bento" className="ll-brand">
            <img src="/assets/logo-mark.png" alt="" />
            <span>ZLAB</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <a href="#bento">Tổng quan</a>
            <a href="#calculator">Tính lộ trình</a>
            <a href="#classes">Lớp đang mở</a>
            <a href="#faq">Hỏi đáp</a>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
              Tư vấn lộ trình
            </button>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section id="bento" className="ll-wrap ll-section" style={{ paddingTop: 28 }}>
          <div className="ll-section-head" style={{ marginBottom: 22 }}>
            <div>
              <span className="ll-pill ll-pill-yellow">Mẫu 4 · Bento Grid &amp; Band Calculator</span>
              <h1 style={{ margin: '10px 0 8px', fontSize: 'clamp(1.9rem, 3.6vw, 2.95rem)', fontWeight: 900, lineHeight: 1.1, letterSpacing: '-.03em' }}>
                {content.title}
              </h1>
              <p className="ll-muted" style={{ margin: 0, maxWidth: 680, lineHeight: 1.65 }}>{content.lead}</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/tests" className="ll-btn ll-btn-primary">
                <span>Làm đề thử ngay</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <button type="button" className="ll-btn" onClick={() => openConsult()}>
                Nhận tư vấn 1:1
              </button>
            </div>
          </div>

          <div className="ll-bento-grid">
            <div className="ll-bento-tile ll-bento-wide ll-bento-tall ll-bento-photo">
              <img src="/assets/demo/hero-classroom.jpg" alt="Lớp học nhóm nhỏ IELTS tại ZLAB" />
            </div>

            <div className="ll-bento-tile ll-bento-navy">
              <span className="ll-pill ll-pill-yellow">Dữ liệu trực tiếp</span>
              <div>
                <div style={{ fontSize: '2.1rem', fontWeight: 900, lineHeight: 1 }}>{openClasses.length}</div>
                <p style={{ margin: '6px 0 0', fontSize: '.92rem' }}>Lớp đang mở nhận đăng ký và còn chỗ trống theo lịch học mới nhất.</p>
              </div>
              <a href="#classes" style={{ color: 'var(--ll-yellow)', fontWeight: 700, fontSize: '.9rem' }}>
                Xem lịch khai giảng →
              </a>
            </div>

            <div className="ll-bento-tile ll-bento-photo">
              <img src="/assets/demo/speaking-1on1.jpg" alt="Coaching Speaking 1 kèm 1 tại ZLAB" />
            </div>

            <div className="ll-bento-tile ll-bento-blue">
              <span className="ll-pill">Kho đề miễn phí</span>
              <div>
                <strong style={{ fontSize: '1.25rem' }}>{tests.length} đề thi thử sẵn sàng</strong>
                <p className="ll-muted" style={{ margin: '6px 0 0', fontSize: '.88rem' }}>
                  Làm trực tiếp trên điện thoại hoặc máy tính, có highlight và gợi ý đáp án.
                </p>
              </div>
              <Link href="/tests" style={{ color: 'var(--ll-blue)', fontWeight: 700, fontSize: '.9rem' }}>
                Mở kho đề →
              </Link>
            </div>

            <div className="ll-bento-tile ll-bento-yellow">
              <span className="ll-pill" style={{ background: 'var(--ll-paper)', color: 'var(--ll-ink)' }}>Chương trình</span>
              <div>
                <strong style={{ fontSize: '1.25rem' }}>{courses.length} khóa học trọng tâm</strong>
                <p style={{ margin: '6px 0 0', fontSize: '.88rem', color: 'var(--ll-ink)' }}>
                  Từ mất gốc, Cambridge THCS đến luyện thi IELTS theo từng mục tiêu band.
                </p>
              </div>
              <a href="#courses" style={{ color: 'var(--ll-ink)', fontWeight: 800, fontSize: '.9rem' }}>
                Xem học phí &amp; giáo trình →
              </a>
            </div>

            <div className="ll-bento-tile ll-bento-wide ll-bento-photo" style={{ minHeight: 200 }}>
              <img src="/assets/demo/reading-lab.jpg" alt="Học viên luyện Reading trên nền tảng số ZLAB" />
            </div>

            <div className="ll-bento-tile ll-bento-wide">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span className="ll-pill">Góc học thuật</span>
                <span className="ll-muted" style={{ fontSize: '.82rem' }}>{posts.length} bài viết mới</span>
              </div>
              <div>
                <strong style={{ fontSize: '1.15rem' }}>
                  {posts[0]?.title ?? 'Chiến lược luyện IELTS & Phương pháp học hiệu quả'}
                </strong>
                <p className="ll-muted" style={{ margin: '6px 0 0', fontSize: '.9rem' }}>
                  {posts[0]?.excerpt ?? 'Tổng hợp kiến thức trọng tâm giúp học viên tối ưu thời gian ôn luyện.'}
                </p>
              </div>
              <Link href="/blog" style={{ color: 'var(--ll-blue)', fontWeight: 700, fontSize: '.9rem' }}>
                Đọc chuyên mục học thuật →
              </Link>
            </div>
          </div>
        </section>

        <section id="calculator" className="ll-section ll-section-soft">
          <div className="ll-wrap ll-grid-2" style={{ alignItems: 'center' }}>
            <div>
              <span className="ll-pill"><Calculator size={14} aria-hidden="true" /> Công cụ ước tính lộ trình</span>
              <h2 style={{ margin: '12px 0 10px', fontSize: 'clamp(1.5rem, 2.8vw, 2.2rem)', fontWeight: 900, letterSpacing: '-.025em' }}>
                Tính nhanh thời gian đạt Band mục tiêu của bạn
              </h2>
              <p className="ll-muted" style={{ margin: 0, lineHeight: 1.68 }}>
                Chọn trình độ hiện tại, mục tiêu mong muốn và quỹ thời gian học mỗi tuần để xem gợi ý lộ trình và khóa học tương ứng từ dữ liệu trung tâm.
              </p>
              <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
                <span className="ll-pill ll-pill-green">Chẩn đoán 1:1 miễn phí</span>
                <span className="ll-pill">Giáo trình chuẩn hóa theo cấp độ</span>
              </div>
            </div>

            <div className="ll-calc-box">
              <div className="ll-calc-grid">
                <label className="ll-field">
                  <span>Band hiện tại</span>
                  <select value={currentBand} onChange={(e) => {
                    const next = Number(e.target.value);
                    setCurrentBand(next);
                    if (targetBand <= next) setTargetBand(Math.min(8.5, next + 1));
                  }}>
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
                  <strong>Ước tính lộ trình: ~{estimate.weeks} tuần</strong>
                  <span className="ll-pill">Tăng +{estimate.gap.toFixed(1)} Band</span>
                </div>
                <div className="ll-muted" style={{ fontSize: '.9rem' }}>
                  Tổng thời lượng rèn luyện đề xuất: khoảng {estimate.totalHours} giờ (bao gồm giờ học trên lớp và tự luyện đề).
                </div>
                {estimate.recommended && (
                  <div style={{ fontSize: '.9rem', fontWeight: 700, color: 'var(--ll-ink)' }}>
                    Khóa gợi ý: {estimate.recommended.title} · {formatTuition(estimate.recommended.tuition_fee)}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="ll-btn ll-btn-primary"
                onClick={() => openConsult(estimate.recommended?.title)}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Nhận kế hoạch chi tiết cho Band {targetBand.toFixed(1)}</span>
              </button>
            </div>
          </div>
        </section>

        <section id="courses" className="ll-wrap ll-section">
          <div className="ll-section-head">
            <div>
              <h2>Khóa học &amp; Lịch lớp đang mở</h2>
              <p>Dữ liệu đồng bộ trực tiếp từ hệ thống quản lý đào tạo ZLAB.</p>
            </div>
            <Link href="/tests" className="ll-btn">Vào phòng luyện đề</Link>
          </div>
          <div className="ll-grid-3">
            {courses.map((course) => (
              <article key={course.id} className="ll-card">
                <span className="ll-pill">{categories[course.category]}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="ll-meta-row">
                  <span><Clock3 size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {course.duration_text ?? 'Theo lộ trình'}</span>
                  <span><GraduationCap size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {formatTuition(course.tuition_fee)}</span>
                </div>
                <button
                  type="button"
                  className="ll-btn ll-btn-primary"
                  style={{ marginTop: 'auto' }}
                  onClick={() => openConsult(course.title)}
                >
                  Đăng ký khóa này
                </button>
              </article>
            ))}
          </div>

          <div id="classes" className="ll-schedule-list" style={{ marginTop: 28 }}>
            {openClasses.map((item) => {
              const seats = remainingSeats(item);
              return (
                <div key={item.id} className="ll-schedule-row">
                  <div>
                    <strong style={{ display: 'block', fontSize: '1.03rem' }}>{item.name}</strong>
                    <span className="ll-muted" style={{ fontSize: '.88rem' }}>{item.course_title} · GV {item.teacher_name}</span>
                  </div>
                  <div className="ll-muted" style={{ fontSize: '.9rem' }}>
                    <div><CalendarDays size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> Khai giảng {localDate(item.start_date)}</div>
                    <div>{item.schedule_text || 'Lịch học linh hoạt'}</div>
                  </div>
                  <div>
                    <span className="ll-pill ll-pill-green">Còn {seats} chỗ</span>
                  </div>
                  <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult(`${item.course_title} — ${item.name}`)}>
                    Giữ chỗ
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section id="faq" className="ll-section ll-section-soft">
          <div className="ll-wrap ll-grid-2" style={{ alignItems: 'start' }}>
            <div>
              <h2>Câu hỏi thường gặp</h2>
              <p className="ll-muted" style={{ marginBottom: 18 }}>Giải đáp nhanh trước khi bạn đăng ký buổi kiểm tra trình độ.</p>
              <div className="ll-faq-list">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="ll-faq-item">
                      <button
                        type="button"
                        className="ll-faq-trigger"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          size={18}
                          aria-hidden="true"
                          style={{ transform: isOpen ? 'rotate(180deg)' : 'none', flexShrink: 0 }}
                        />
                      </button>
                      {isOpen && <div className="ll-faq-body">{item.a}</div>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="ll-card" style={{ padding: 24 }}>
              <span className="ll-pill"><Compass size={14} aria-hidden="true" /> Đặt lịch trực tiếp</span>
              <h3 style={{ fontSize: '1.3rem' }}>Nhận tư vấn lộ trình học tập</h3>
              <p>Điền thông tin ngắn gọn để đội ngũ học thuật liên hệ kiểm tra đầu vào miễn phí.</p>
              <ConsultFormFields
                courses={courses}
                preselectedCourse={selectedCourse}
              />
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

      <ConceptSwitcher current="bento" />
      <ConsultPopup
        open={chatOpen}
        onOpenChange={setChatOpen}
        courses={courses}
        preselectedCourse={selectedCourse}
      />
    </>
  );
}
