'use client';

import {
  ArrowRight, BookOpen, CalendarDays, Clock3,
  MessageSquare, Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';
import { ConceptSwitcher, ConsultFormFields, ConsultPopup } from './LandingLabShared';
import { ZlabBookShelf, getTestIllustration } from './ZlabBookShelf';

type HubTab = 'ALL' | 'IELTS' | 'CAMBRIDGE' | 'FOUNDATION';

const hubTabs: { key: HubTab; label: string }[] = [
  { key: 'ALL', label: 'Tất cả kho luyện' },
  { key: 'IELTS', label: 'IELTS THPT' },
  { key: 'CAMBRIDGE', label: 'Cambridge THCS' },
  { key: 'FOUNDATION', label: 'Xây nền & Từ vựng' },
];

export default function DolHubLanding({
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
  const [activeTab, setActiveTab] = useState<HubTab>('ALL');
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | undefined>(undefined);
  const openClasses = classes.filter((item) => item.status === 'OPEN');

  const filteredCourses = useMemo(() => {
    if (activeTab === 'ALL') return courses;
    if (activeTab === 'IELTS') return courses.filter((c) => c.category === 'IELTS');
    if (activeTab === 'CAMBRIDGE') return courses.filter((c) => c.category === 'CAMBRIDGE' || c.category === 'THCS_THPT');
    return courses.filter((c) => c.category !== 'IELTS');
  }, [activeTab, courses]);

  function openConsult(courseName?: string) {
    setSelectedCourse(courseName);
    setChatOpen(true);
  }

  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab/dol-hub" className="ll-brand" aria-label="ZLAB Tự Học">
            <img src="/assets/logo-zlab.png" alt="ZLAB" />
            <span>Tự Học</span>
          </Link>
          <nav className="ll-nav" aria-label="Điều hướng chính">
            <a href="#bookshelf">Bộ sách ZLAB</a>
            <a href="#practice-cards">Đề thi thử</a>
            <a href="#programs">Khóa học</a>
            <a href="#classes">Lịch khai giảng</a>
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="ll-btn ll-btn-primary" onClick={() => openConsult()}>
              Nhận lộ trình
            </button>
            <Link href="/login" className="ll-btn">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-section" style={{ paddingTop: 28, paddingBottom: 24 }}>
          <div style={{
            padding: 'clamp(22px, 3.6vw, 40px)',
            borderRadius: 24,
            border: '1px solid var(--ll-line)',
            background: 'linear-gradient(135deg, #f3f6ff 0%, #fffef9 55%, #fff9db 100%)',
            display: 'grid',
            gap: 18,
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="ll-pill ll-pill-yellow"><Sparkles size={14} aria-hidden="true" /> Mẫu 7 · DOL Tự Học Hub (Cấp 2 &amp; Cấp 3)</span>
              <span className="ll-pill">Miễn phí 100% kho đề mẫu</span>
            </div>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.85rem, 3.6vw, 2.9rem)', fontWeight: 900, lineHeight: 1.1, letterSpacing: '-.03em', maxWidth: 820 }}>
              Tự học IELTS &amp; Cambridge 4 kỹ năng cùng bộ sách độc quyền ZLAB
            </h1>
            <p style={{ margin: 0, color: 'var(--ll-muted)', maxWidth: 740, lineHeight: 1.65 }}>
              {content.lead} Chọn nhanh bộ sách hoặc bài luyện bên dưới để trải nghiệm ngay phòng đọc hiểu có highlight, gợi ý dẫn chứng và chấm điểm tự động.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {hubTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={activeTab === tab.key ? 'll-btn ll-btn-primary' : 'll-btn'}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="bookshelf" className="ll-wrap ll-section" style={{ paddingTop: 12 }}>
          <ZlabBookShelf testCount={tests.length} />
        </section>

        <section id="practice-cards" className="ll-section ll-section-soft">
          <div className="ll-wrap">
            <div className="ll-section-head">
              <div>
                <h2>Bài luyện mẫu có hình minh họa</h2>
                <p>Mỗi bài test hiển thị trực quan kỹ năng, thời lượng và số câu hỏi để học sinh chọn nhanh.</p>
              </div>
              <Link href="/tests" className="ll-btn ll-btn-primary">
                <span>Xem toàn bộ kho đề</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="ll-grid-3">
              {tests.map((test, idx) => (
                <article key={test.id} className="ll-card" style={{ padding: 16 }}>
                  <div className="zbook-thumb-banner">
                    <img src={getTestIllustration(idx, test.title)} alt={test.title} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="ll-pill">Miễn phí</span>
                    <span className="ll-pill ll-pill-yellow">{test.question_count} câu · {test.duration_minutes} phút</span>
                  </div>
                  <h3>{test.title}</h3>
                  <p>Làm bài trực tuyến có highlight từ khóa, bật gợi ý dẫn chứng và xem giải thích chi tiết.</p>
                  <Link href={`/tests/${encodeURIComponent(test.id)}`} className="ll-btn ll-btn-primary" style={{ marginTop: 'auto' }}>
                    <span>Làm bài test</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="programs" className="ll-wrap ll-section">
          <div className="ll-section-head">
            <div>
              <h2>Chương trình đào tạo theo mục tiêu</h2>
              <p>Lọc theo tab phía trên để xem khóa phù hợp cho học sinh THCS &amp; THPT.</p>
            </div>
          </div>

          <div className="ll-grid-3">
            {filteredCourses.map((course) => (
              <article key={course.id} className="ll-card">
                <span className="ll-pill">{categories[course.category]}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
                <div className="ll-meta-row">
                  <span><Clock3 size={14} style={{ display: 'inline', verticalAlign: 'text-bottom' }} aria-hidden="true" /> {course.duration_text ?? 'Theo lộ trình'}</span>
                  <span>{formatTuition(course.tuition_fee)}</span>
                </div>
                <button type="button" className="ll-btn ll-btn-primary" style={{ marginTop: 'auto' }} onClick={() => openConsult(course.title)}>
                  Tư vấn khóa này
                </button>
              </article>
            ))}
          </div>

          <div id="classes" className="ll-schedule-list" style={{ marginTop: 28 }}>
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
              <h2>Bài viết tự học mới nhất</h2>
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
              <h3>Đăng ký kiểm tra trình độ miễn phí</h3>
              <p>Để lại thông tin để giáo viên ZLAB tư vấn lộ trình học phù hợp.</p>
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

      <ConceptSwitcher current="dol-hub" />
      <ConsultPopup
        open={chatOpen}
        onOpenChange={setChatOpen}
        courses={courses}
        preselectedCourse={selectedCourse}
      />
    </>
  );
}
