'use client';

import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, FileCheck2,
  Highlighter, Laptop, MessageSquare, Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import {
  formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultPopup } from './LandingLabShared';

const campusPhotos = [
  { src: '/assets/demo/hero-classroom.jpg', title: 'Phòng học nhóm nhỏ', desc: 'Bàn học mở giúp giảng viên tương tác sát từng học viên.' },
  { src: '/assets/demo/speaking-1on1.jpg', title: 'Góc Coaching 1:1', desc: 'Không gian riêng để sửa phát âm, phản xạ và bài viết.' },
  { src: '/assets/demo/reading-lab.jpg', title: 'Khu tự luyện đề số', desc: 'Thực hành Reading & Listening chuẩn giao diện thi máy.' },
  { src: '/assets/demo/cambridge-class.jpg', title: 'Lớp Cambridge THCS', desc: 'Môi trường năng động xây nền tảng học thuật từ sớm.' },
];

const toolkitItems = [
  { icon: Highlighter, title: 'Highlight & Dẫn chứng', desc: 'Tô đậm trực tiếp trên bài đọc và bật nút gợi ý định vị câu trả lời.' },
  { icon: FileCheck2, title: 'Chấm điểm & Giải thích', desc: 'Xem kết quả ngay sau khi nộp bài kèm giải thích chi tiết từng câu.' },
  { icon: CalendarDays, title: 'Lịch lớp trực tuyến', desc: 'Cập nhật số chỗ trống và ngày khai giảng trực tiếp từ hệ thống.' },
  { icon: Laptop, title: 'Tối ưu trên điện thoại', desc: 'Học viên làm đề và nộp bài thuận tiện ngay trên smartphone.' },
];

export default function CampusLanding({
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
  const [barName, setBarName] = useState('');
  const [barPhone, setBarPhone] = useState('');
  const [barCourse, setBarCourse] = useState(courses[0]?.title ?? 'IELTS');
  const [barStatus, setBarStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const openClasses = classes.filter((item) => item.status === 'OPEN');

  function openConsult(courseName?: string) {
    setSelectedCourse(courseName);
    setChatOpen(true);
  }

  async function submitQuickBar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!barName.trim() || !barPhone.trim()) return;
    setBarStatus('sending');
    try {
      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: barName.trim(),
          phone: barPhone.trim(),
          course_interest: barCourse,
          notes: 'Đặt lịch học thử từ Quick Bar (Mẫu 6 Campus)',
          source_page: '/landing-lab/campus',
        }),
      });
      if (!response.ok) throw new Error('Failed');
      setBarStatus('done');
      setBarName('');
      setBarPhone('');
    } catch {
      setBarStatus('error');
    }
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/campus" className="ll-brand">
            <img src="/assets/logo-mark.png" alt="" />
            <span>ZLAB</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <a href="#campus-tour">Không gian học</a>
            <a href="#formats">Hình thức lớp</a>
            <a href="#classes">Lớp đang mở</a>
            <Link href="/tests">Kho đề miễn phí</Link>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
              Đặt lịch tham quan
            </button>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap" style={{ paddingTop: 22 }}>
          <div className="ll-campus-hero">
            <img src="/assets/demo/campus-lounge.jpg" alt="Không gian sảnh tiếp đón và tự học tại trung tâm ZLAB" />
            <div className="ll-campus-scrim">
              <div style={{ maxWidth: 620 }}>
                <span className="ll-pill ll-pill-yellow">Mẫu 6 · Campus Magazine &amp; Quick Trial Booking</span>
                <h1 style={{ margin: '12px 0 10px', fontSize: 'clamp(1.85rem, 3.8vw, 3rem)', fontWeight: 900, lineHeight: 1.08, letterSpacing: '-.03em' }}>
                  {content.title}
                </h1>
                <p style={{ margin: '0 0 18px', fontSize: '1.02rem', lineHeight: 1.65, color: 'rgba(255, 254, 249, .9)' }}>
                  {content.lead}
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <Link href="/tests" className="ll-btn ll-btn-accent">
                    <span>Thi thử miễn phí ({tests.length} đề)</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <a href="#formats" className="ll-btn" style={{ background: 'rgba(255, 254, 249, .14)', color: 'var(--ll-paper)', borderColor: 'rgba(255, 254, 249, .35)' }}>
                    Xem các mô hình lớp
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="ll-campus-bar">
            <form onSubmit={submitQuickBar} className="ll-campus-bar-grid">
              <label className="ll-field">
                <span>Họ và tên</span>
                <input value={barName} onChange={(e) => setBarName(e.target.value)} placeholder="Nguyễn Minh Anh" required />
              </label>
              <label className="ll-field">
                <span>Số điện thoại</span>
                <input value={barPhone} onChange={(e) => setBarPhone(e.target.value)} placeholder="090x xxx xxx" required />
              </label>
              <label className="ll-field">
                <span>Khóa quan tâm</span>
                <select value={barCourse} onChange={(e) => setBarCourse(e.target.value)}>
                  {courses.map((course) => (
                    <option key={course.id} value={course.title}>{course.title}</option>
                  ))}
                </select>
              </label>
              <div className="ll-field">
                <span>Ưu đãi đặt lịch</span>
                <div style={{ height: 42, display: 'flex', alignItems: 'center', fontSize: '.86rem', fontWeight: 700, color: 'var(--ll-blue)' }}>
                  Kiểm tra đầu vào 1:1 miễn phí
                </div>
              </div>
              <button type="submit" className="ll-btn ll-btn-primary" disabled={barStatus === 'sending'}>
                <Sparkles size={16} aria-hidden="true" />
                <span>{barStatus === 'sending' ? 'Đang gửi...' : 'Đặt lịch ngay'}</span>
              </button>
            </form>
            {barStatus === 'done' && (
              <p style={{ margin: '10px 0 0', fontSize: '.88rem', fontWeight: 700, color: 'var(--ll-green-ink)' }}>
                Đã ghi nhận lịch hẹn! Trung tâm ZLAB sẽ liên hệ xác nhận trong thời gian sớm nhất.
              </p>
            )}
            {barStatus === 'error' && (
              <p style={{ margin: '10px 0 0', fontSize: '.88rem', fontWeight: 700, color: '#b42318' }}>
                Không gửi được thông tin, vui lòng thử lại hoặc dùng nút Chat tư vấn.
              </p>
            )}
          </div>
        </section>

        <section id="campus-tour" className="ll-wrap ll-section">
          <div className="ll-section-head">
            <div>
              <h2>Không gian học tập thực tế</h2>
              <p>Hình ảnh gợi ý chuẩn để trung tâm chụp bộ ảnh thực tế đồng bộ theo từng khu vực.</p>
            </div>
          </div>

          <div className="ll-grid-4">
            {campusPhotos.map((item) => (
              <article key={item.title} className="ll-card" style={{ padding: 14 }}>
                <div className="ll-ed-frame" style={{ aspectRatio: '4 / 3' }}>
                  <img src={item.src} alt={item.title} />
                </div>
                <strong style={{ marginTop: 4 }}>{item.title}</strong>
                <p style={{ fontSize: '.88rem' }}>{item.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="formats" className="ll-section ll-section-soft">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>3 mô hình lớp học linh hoạt</h2>
                <p>Lựa chọn hình thức học phù hợp mục tiêu điểm số và lịch sinh hoạt của bạn.</p>
              </div>
            </div>

            <div className="ll-tier-grid">
              <article className="ll-tier-card">
                <span className="ll-pill">Lớp nền tảng &amp; Cambridge</span>
                <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>Xây gốc vững chắc</h3>
                <p className="ll-muted" style={{ margin: 0 }}>
                  Phù hợp học sinh THCS, người mất gốc hoặc cần củng cố ngữ pháp, từ vựng và phản xạ giao tiếp.
                </p>
                <div style={{ display: 'grid', gap: 8, fontSize: '.9rem' }}>
                  <span><CheckCircle2 size={15} style={{ display: 'inline', color: 'var(--ll-blue)' }} aria-hidden="true" /> Giáo trình theo từng độ tuổi</span>
                  <span><CheckCircle2 size={15} style={{ display: 'inline', color: 'var(--ll-blue)' }} aria-hidden="true" /> Theo sát bài tập mỗi tuần</span>
                </div>
                <button type="button" className="ll-btn" style={{ marginTop: 'auto' }} onClick={() => openConsult(courses[1]?.title)}>
                  Tìm hiểu lớp nền tảng
                </button>
              </article>

              <article className="ll-tier-card ll-tier-featured">
                <span className="ll-pill ll-pill-yellow">Phổ biến nhất</span>
                <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>Lớp nhóm nhỏ IELTS</h3>
                <p className="ll-muted" style={{ margin: 0 }}>
                  Luyện 4 kỹ năng chuyên sâu cùng phòng luyện đề số hóa có gợi ý dẫn chứng và chữa bài trực tiếp.
                </p>
                <div style={{ display: 'grid', gap: 8, fontSize: '.9rem' }}>
                  <span><CheckCircle2 size={15} style={{ display: 'inline', color: 'var(--ll-blue)' }} aria-hidden="true" /> Học phí từ {formatTuition(courses[0]?.tuition_fee ?? 0)}</span>
                  <span><CheckCircle2 size={15} style={{ display: 'inline', color: 'var(--ll-blue)' }} aria-hidden="true" /> Kho {tests.length} đề thi thử trực tuyến</span>
                  <span><CheckCircle2 size={15} style={{ display: 'inline', color: 'var(--ll-blue)' }} aria-hidden="true" /> Chấm chữa Writing &amp; Speaking</span>
                </div>
                <button type="button" className="ll-btn ll-btn-primary" style={{ marginTop: 'auto' }} onClick={() => openConsult(courses[0]?.title)}>
                  Đăng ký lớp IELTS
                </button>
              </article>

              <article className="ll-tier-card">
                <span className="ll-pill">Cá nhân hóa 100%</span>
                <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>Coaching 1 kèm 1</h3>
                <p className="ll-muted" style={{ margin: 0 }}>
                  Lịch học thiết kế riêng theo giờ trống, tập trung nâng nhanh kỹ năng còn yếu trước kỳ thi.
                </p>
                <div style={{ display: 'grid', gap: 8, fontSize: '.9rem' }}>
                  <span><CheckCircle2 size={15} style={{ display: 'inline', color: 'var(--ll-blue)' }} aria-hidden="true" /> Lịch học linh hoạt theo tuần</span>
                  <span><CheckCircle2 size={15} style={{ display: 'inline', color: 'var(--ll-blue)' }} aria-hidden="true" /> Tối ưu trực tiếp cùng mentor</span>
                </div>
                <button type="button" className="ll-btn" style={{ marginTop: 'auto' }} onClick={() => openConsult('Coaching 1 kèm 1')}>
                  Đặt lịch tư vấn 1:1
                </button>
              </article>
            </div>

            <div className="ll-toolkit-strip" style={{ marginTop: 22 }}>
              {toolkitItems.map((tool) => {
                const Icon = tool.icon;
                return (
                  <div key={tool.title} className="ll-card" style={{ padding: 16 }}>
                    <span className="ll-pill"><Icon size={14} aria-hidden="true" /> Nền tảng ZLAB</span>
                    <strong style={{ fontSize: '.98rem' }}>{tool.title}</strong>
                    <p style={{ fontSize: '.86rem' }}>{tool.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="classes" className="ll-wrap ll-section">
          <div className="ll-section-head">
            <div>
              <h2>Lớp đang mở &amp; Bài viết mới</h2>
              <p>Cập nhật trực tiếp từ dữ liệu trung tâm.</p>
            </div>
            <Link href="/blog" className="ll-btn">Xem tất cả {posts.length} bài viết</Link>
          </div>
          <div className="ll-schedule-list">
            {openClasses.map((item) => (
              <div key={item.id} className="ll-schedule-row">
                <div>
                  <strong style={{ display: 'block' }}>{item.name}</strong>
                  <span className="ll-muted" style={{ fontSize: '.88rem' }}>{item.course_title} · GV {item.teacher_name}</span>
                </div>
                <div className="ll-muted" style={{ fontSize: '.9rem' }}>
                  <div>Khai giảng {localDate(item.start_date)}</div>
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

      <ConceptSwitcher current="campus" />
      <ConsultPopup
        open={chatOpen}
        onOpenChange={setChatOpen}
        courses={courses}
        preselectedCourse={selectedCourse}
      />
    </>
  );
}
