'use client';

import {
  ArrowRight, CalendarDays, CheckCircle2, Clock3, Compass,
  GraduationCap, MessageSquare, MinusCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultFormFields, ConsultPopup } from './LandingLabShared';

const stages = [
  {
    step: 'Giai đoạn 01',
    title: 'Đánh giá đầu vào 1:1',
    summary: 'Kiểm tra chính xác lỗ hổng ngữ pháp, từ vựng và phản xạ Speaking để xếp đúng lớp theo mục tiêu.',
    deliverable: 'Báo cáo điểm mạnh/yếu từng kỹ năng & lộ trình tuần học cụ thể.',
    photo: '/assets/demo/campus-lounge.jpg',
    alt: 'Không gian tiếp đón và kiểm tra đầu vào tại ZLAB',
  },
  {
    step: 'Giai đoạn 02',
    title: 'Xây nền & Tư duy đề thi',
    summary: 'Hệ thống hóa cấu trúc câu, tư duy đọc hiểu tuyến tính và phương pháp xử lý từng dạng bài chuẩn Cambridge/IELTS.',
    deliverable: 'Tài liệu trọng tâm theo tuần + bài tập thực hành trực tiếp cùng giảng viên.',
    photo: '/assets/demo/cambridge-class.jpg',
    alt: 'Lớp học tương tác xây nền tảng tiếng Anh tại ZLAB',
  },
  {
    step: 'Giai đoạn 03',
    title: 'Thực chiến trên phòng đề số',
    summary: 'Luyện đề Reading/Listening có công cụ highlight, bật gợi ý định vị dẫn chứng và xem phân tích đáp án chi tiết.',
    deliverable: 'Lịch sử làm đề, điểm Band từng bài và thống kê câu sai cần cải thiện.',
    photo: '/assets/demo/reading-lab.jpg',
    alt: 'Học viên thực chiến đề thi trên thiết bị số tại ZLAB',
  },
  {
    step: 'Giai đoạn 04',
    title: 'Coaching Speaking & Writing 1:1',
    summary: 'Chữa chi tiết từng bài viết và luyện phản xạ phỏng vấn 1 kèm 1 giúp tự tin bước vào kỳ thi chính thức.',
    deliverable: 'Nhận xét chi tiết theo tiêu chí chấm thi thực tế trước ngày thi.',
    photo: '/assets/demo/speaking-1on1.jpg',
    alt: 'Buổi coaching Speaking 1 kèm 1 cùng giảng viên ZLAB',
  },
];

const compareRows = [
  {
    feature: 'Đánh giá trình độ đầu vào',
    selfStudy: 'Tự làm đề rời rạc, khó biết rõ điểm yếu theo từng dạng câu hỏi.',
    zlabWay: 'Giảng viên kiểm tra 1:1 và chốt lộ trình phù hợp với quỹ thời gian.',
  },
  {
    feature: 'Thực hành Reading & Listening',
    selfStudy: 'Đọc PDF/giấy thủ công, mất thời gian dò đáp án và tìm dẫn chứng.',
    zlabWay: 'Kho đề trực tuyến có highlight, nút gợi ý dẫn chứng và giải thích từng câu.',
  },
  {
    feature: 'Sửa bài Writing & Speaking',
    selfStudy: 'Ít người góp ý trực tiếp nên dễ lặp lại lỗi diễn đạt cũ.',
    zlabWay: 'Lớp nhóm nhỏ + coaching 1:1 giúp sửa lỗi trực tiếp từng buổi.',
  },
  {
    feature: 'Theo dõi lịch học & tiến độ',
    selfStudy: 'Dễ bỏ dở giữa chừng khi bận lịch học trên trường hoặc công việc.',
    zlabWay: 'Điểm danh, bài tập giao theo lớp và nhắc tiến độ đồng bộ trên cổng học viên.',
  },
];

export default function JourneyLanding({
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
  const [activeStage, setActiveStage] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>(undefined);
  const openClasses = classes.filter((item) => item.status === 'OPEN');
  const stage = stages[activeStage] ?? stages[0];

  function openConsult(courseName?: string) {
    setSelectedCourse(courseName);
    setChatOpen(true);
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/journey" className="ll-brand">
            <img src="/assets/logo-mark.png" alt="" />
            <span>ZLAB</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <a href="#roadmap">Lộ trình 4 chặng</a>
            <a href="#compare">So sánh phương pháp</a>
            <a href="#classes">Lớp khai giảng</a>
            <Link href="/tests">Luyện đề</Link>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
              Kiểm tra đầu vào
            </button>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-ed-hero">
          <div>
            <span className="ll-pill ll-pill-yellow">Mẫu 5 · Journey Roadmap &amp; Method Comparison</span>
            <h1 style={{ marginTop: 14 }}>{content.title}</h1>
            <p className="ll-zim-lead">{content.lead}</p>
            <div className="ll-zim-actions">
              <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
                <span>Đặt lịch đánh giá trình độ</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              <Link href="/tests" className="ll-btn">Trải nghiệm phòng đề số</Link>
            </div>
          </div>
          <div className="ll-ed-frame">
            <img src="/assets/demo/students-group.jpg" alt="Học viên ZLAB đồng hành cùng lộ trình học tập" />
          </div>
        </section>

        <section id="roadmap" className="ll-section ll-section-soft">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Lộ trình 4 chặng tại ZLAB</h2>
                <p>Chạm từng chặng để xem cách trung tâm đồng hành từ ngày đầu đến khi đi thi.</p>
              </div>
              <span className="ll-pill"><Compass size={14} aria-hidden="true" /> Từng bước rõ ràng</span>
            </div>

            <div className="ll-journey-tabs" role="tablist" aria-label="Lộ trình 4 chặng">
              {stages.map((item, idx) => (
                <button
                  key={item.step}
                  type="button"
                  role="tab"
                  aria-selected={activeStage === idx}
                  className="ll-journey-tab"
                  onClick={() => setActiveStage(idx)}
                >
                  <span style={{ fontSize: '.78rem', fontWeight: 700, opacity: activeStage === idx ? 0.8 : 0.7 }}>
                    {item.step}
                  </span>
                  <strong style={{ fontSize: '.98rem' }}>{item.title}</strong>
                </button>
              ))}
            </div>

            <div className="ll-journey-stage" role="tabpanel">
              <div style={{ display: 'grid', gap: 14 }}>
                <span className="ll-pill ll-pill-yellow">{stage.step}</span>
                <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-.02em' }}>{stage.title}</h3>
                <p className="ll-muted" style={{ margin: 0, lineHeight: 1.7 }}>{stage.summary}</p>
                <div className="ll-detail-block">
                  <strong>Đầu ra của chặng:</strong> {stage.deliverable}
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
                    Đăng ký trải nghiệm lộ trình
                  </button>
                  <Link href="/tests" className="ll-btn">Thử ngay bài Reading</Link>
                </div>
              </div>
              <div className="ll-ed-frame" style={{ aspectRatio: '4 / 3' }}>
                <img src={stage.photo} alt={stage.alt} />
              </div>
            </div>
          </div>
        </section>

        <section id="compare" className="ll-wrap ll-section">
          <div className="ll-section-head">
            <div>
              <h2>Khác biệt khi học theo hệ thống ZLAB</h2>
              <p>Kết hợp lớp học tương tác trực tiếp với nền tảng luyện đề số hóa.</p>
            </div>
          </div>

          <div className="ll-compare-table">
            <div className="ll-compare-row">
              <div>Hạng mục</div>
              <div>Tự ôn luyện rời rạc</div>
              <div style={{ color: 'var(--ll-blue)' }}>Học tại ZLAB</div>
            </div>
            {compareRows.map((row) => (
              <div key={row.feature} className="ll-compare-row">
                <strong>{row.feature}</strong>
                <div className="ll-muted" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <MinusCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                  <span>{row.selfStudy}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', color: 'var(--ll-ink)' }}>
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--ll-blue)' }} aria-hidden="true" />
                  <span>{row.zlabWay}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="classes" className="ll-section ll-section-soft">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Khóa học &amp; Lịch lớp đang mở</h2>
                <p>Chọn lớp phù hợp hoặc làm thử bộ đề mẫu trước khi đăng ký.</p>
              </div>
              <Link href="/tests" className="ll-btn ll-btn-accent">Xem {tests.length} đề thi thử</Link>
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
                    Tư vấn khóa này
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
                    Đăng ký
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="ll-wrap ll-section">
          <div className="ll-grid-2" style={{ alignItems: 'start' }}>
            <div>
              <h2>Bài viết mới từ đội ngũ học thuật</h2>
              <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                {posts.map((post) => (
                  <Link key={post.slug} href={`/blog/${post.slug}`} className="ll-prep-test-row">
                    <div>
                      <span className="ll-pill" style={{ marginBottom: 6 }}>Học thuật ZLAB</span>
                      <strong style={{ display: 'block' }}>{post.title}</strong>
                      <span className="ll-muted" style={{ fontSize: '.88rem' }}>{post.excerpt}</span>
                    </div>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="ll-card" style={{ padding: 24 }}>
              <h3>Đăng ký tư vấn lộ trình</h3>
              <p>Để lại thông tin để nhận tư vấn lịch học và lịch kiểm tra đầu vào.</p>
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
            <div>{content.address}</div>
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

      <ConceptSwitcher current="journey" />
      <ConsultPopup
        open={chatOpen}
        onOpenChange={setChatOpen}
        courses={courses}
        preselectedCourse={selectedCourse}
      />
    </>
  );
}
