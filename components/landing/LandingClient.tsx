'use client';

import Link from 'next/link';
import { CalendarDays, Clock3, MapPin, MessageCircle, Phone } from 'lucide-react';
import { AchievementShowcase } from '@/components/achievement-showcase';
import { ConsultationModal } from '@/components/portal/ConsultationModal';
import { PublicMenu } from '@/components/portal/PublicMenu';
import { consultationCourse } from '@/lib/public/consultation';
import {
  formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse, type PublicPostPreview, type PublicSampleTest,
} from '@/lib/public/shared';

const navigation = [
  ['/courses', 'Khóa học'],
  ['/schedule', 'Lịch học'],
  ['/tests', 'Luyện đề'],
  ['/blog', 'Bài viết'],
  ['/login', 'Đăng nhập'],
] as const;

type LandingProps = {
  content: LandingContent;
  courses: PublicCourse[];
  classes: PublicClass[];
  tests: PublicSampleTest[];
  posts: PublicPostPreview[];
};

export default function LandingClient({ content, courses, classes, tests, posts }: LandingProps) {
  const note = /^zlab\s*[·-]\s*nhà bè$/i.test(content.note) ? '' : content.note;
  return (
    <div className="landing-page">
      <a className="skip" href="#main">Đến nội dung</a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/" aria-label="ZLAB, trang chủ">
            <img src="/assets/logo-mark.png" alt="" /><span>ZLAB<small>Anh ngữ tại Nhà Bè</small></span>
          </Link>
          <nav className="desktop-nav" aria-label="Menu chính">
            {navigation.map(([href, label]) => <Link href={href} key={href}>{label}</Link>)}
            <ConsultationModal contact={content} sourcePage="/" />
          </nav>
          <PublicMenu links={[...navigation, ['/contact', 'Nhận tư vấn']]} />
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="hero shell" aria-labelledby="landing-title">
          <div className="hero-location"><MapPin size={17} aria-hidden="true" /> Nhà Bè, TP. Hồ Chí Minh</div>
          <div className="hero-stage">
            <div className="hero-text">
              <h1 id="landing-title">{content.title}</h1>
              <p className="hero-lead">{content.lead}</p>
              <div className="hero-action">
                <ConsultationModal contact={content} sourcePage="/" className="portal-btn portal-btn-secondary" />
                <Link className="landing-hero-courses" href="/courses">Xem khóa học</Link>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-orbit" aria-hidden="true" />
              <a className="hero-poster" href="#hoc-vien">
                <img src="/assets/kieu-phung.jpg" alt="Kiều Phụng đạt IELTS 7.0" fetchPriority="high" />
              </a>
            </div>
          </div>
          {(content.announcement || note) && (
            <div className="landing-announcement">
              {content.announcement && <span>{content.announcement}</span>}
              {note && <span>{note}</span>}
            </div>
          )}
        </section>

        <section className="section shell landing-preview" id="chuong-trinh" aria-labelledby="landing-courses">
          <div className="landing-preview-head">
            <h2 id="landing-courses">Chọn khóa học phù hợp</h2>
            <Link className="portal-text-link" href="/courses">Xem tất cả khóa học</Link>
          </div>
          {courses.length ? <div className="landing-preview-grid">
            {courses.map((course) => (
              <article className="landing-preview-item" key={course.id}>
                <p className="landing-preview-meta">{course.level_label}</p>
                <h3>{course.title}</h3>
                {course.description && <p>{course.description}</p>}
                <div className="portal-actions">
                  <Link className="portal-text-link" href={`/courses?category=${course.category}`}>Xem khóa học</Link>
                  <ConsultationModal contact={content} sourcePage="/" label="Hỏi về khóa này" className="portal-btn portal-button-quiet"
                    initialCourse={consultationCourse(course.category, course.title)} interest={course.title} />
                </div>
              </article>
            ))}
          </div> : <p>ZLAB đang cập nhật danh mục khóa học.</p>}
        </section>

        <section className="section shell landing-preview" id="lich-hoc" aria-labelledby="landing-schedule">
          <div className="landing-preview-head">
            <h2 id="landing-schedule">Lớp đang tuyển sinh</h2>
            <Link className="portal-text-link" href="/schedule">Xem lịch học đầy đủ</Link>
          </div>
          {classes.length ? <div className="schedule-list">
            {classes.map((item) => {
              const seats = remainingSeats(item);
              return (
                <article key={item.id}>
                  <div>
                    <span className="level-tag">{item.level_label}</span>
                    <h3>{item.name}</h3>
                    <dl className="portal-course-facts">
                      <div><dt>Học phí</dt><dd className={item.tuition_fee === null ? undefined : 'portal-mark'}>{formatTuition(item.tuition_fee)}</dd></div>
                      <div><dt>Thời lượng</dt><dd>{item.duration_text || 'Liên hệ'}</dd></div>
                    </dl>
                  </div>
                  <p><CalendarDays size={17} aria-hidden="true" />
                    <span><time dateTime={item.start_date}>{localDate(item.start_date)}</time><small>{item.schedule_text}</small></span>
                  </p>
                  <p><span className="landing-seat-details">
                    <span className="landing-seat" data-full={!seats}>{seats ? `Còn ${seats} chỗ` : 'Đã đủ chỗ'}</span>
                    <progress className="portal-seat-progress" value={seats} max={item.max_students}
                      aria-label={`Chỗ còn trống lớp ${item.name}`}>{seats} / {item.max_students}</progress>
                  </span></p>
                  <ConsultationModal contact={content} sourcePage="/" label="Hỏi lớp này" className="portal-btn portal-button-quiet"
                    initialCourse={consultationCourse(item.category, item.course_title)} interest={item.name} />
                </article>
              );
            })}
          </div> : <p>Chưa có lớp mở đăng ký. Bạn có thể liên hệ ZLAB để hỏi lịch sắp tới.</p>}
        </section>

        <section className="section shell landing-preview landing-practice" id="goc-hoc-tap" aria-labelledby="landing-tests">
          <div className="landing-preview-head">
            <h2 id="landing-tests">Luyện đề IELTS &amp; kiểm tra đầu vào miễn phí</h2>
            <Link className="portal-text-link" href="/tests">Xem kho đề</Link>
          </div>
          {tests.length ? <div className="landing-preview-grid">
            {tests.map((test) => (
              <article className="landing-preview-item" key={test.id}>
                <h3><Link href={`/tests/${encodeURIComponent(test.id)}`}>{test.title}</Link></h3>
                <div className="landing-test-meta">
                  <span>{test.question_count} câu</span>
                  <span><Clock3 size={16} aria-hidden="true" /> {test.duration_minutes} phút</span>
                </div>
              </article>
            ))}
          </div> : <p>ZLAB đang cập nhật đề luyện tập.</p>}
        </section>

        {posts.length > 0 && <section className="section shell landing-preview" aria-labelledby="landing-articles-title">
          <div className="landing-preview-head">
            <h2 id="landing-articles-title">Bài viết &amp; kinh nghiệm học</h2>
            <Link className="portal-text-link" href="/blog">Xem tất cả bài viết</Link>
          </div>
          <div className="landing-preview-grid">
            {posts.map((post) => (
              <article className="landing-preview-item" key={post.id}>
                <h3><Link href={`/blog/${encodeURIComponent(post.slug)}`}>{post.title}</Link></h3>
                {post.excerpt && <p>{post.excerpt}</p>}
              </article>
            ))}
          </div>
        </section>}

        <AchievementShowcase />
        <section className="contact-section" id="lien-he" aria-labelledby="landing-contact">
          <div className="shell landing-contact-inner">
            <div>
              <h2 id="landing-contact">Hỏi ZLAB trước khi chọn lớp</h2>
              <p>{content.address}</p>
            </div>
            <div className="landing-contact-actions">
              <ConsultationModal contact={content} sourcePage="/" />
              <a href={content.zaloUrl} target="_blank" rel="noreferrer"><MessageCircle size={18} aria-hidden="true" /> Nhắn Zalo</a>
              <a href={`tel:${content.phoneHref}`}><Phone size={17} aria-hidden="true" /> {content.phone}</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="shell">
        <div className="footer-top">
          <div><strong>Anh ngữ ZLAB</strong><p>{content.address}</p></div>
          <nav className="landing-footer-links" aria-label="Liên kết nhanh">
            <Link href="/contact">Liên hệ và chỉ đường</Link>
            <a href={content.facebookUrl ?? 'https://www.facebook.com/profile.php?id=61586687183939'} target="_blank" rel="noreferrer">Facebook ZLAB</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
