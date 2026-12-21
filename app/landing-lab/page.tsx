import { ArrowRight, BookOpen, Camera, CheckCircle2, Layers } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ConceptSwitcher } from '@/components/landing/LandingLabShared';
import { ZlabBookShelf } from '@/components/landing/ZlabBookShelf';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Chọn & Phối hợp 10 Mẫu Giao Diện',
};

const concepts = [
  {
    key: 'zim',
    href: '/landing-lab/zim',
    badge: 'Mẫu 1 · Tham khảo ZIM.vn',
    title: 'ZIM Interactive Explorer',
    photo: '/assets/demo/hero-classroom.jpg',
    summary: 'Hero 2 cột + Collage 6 ảnh + Chương trình học 3 cột chọn tương tác + Bộ sách ZLAB & Nút Chat nổi.',
    highlights: [
      'Collage 6 khung ảnh đồng bộ ở Hero',
      'Khối Chương trình học 3 cột + Kệ sách ZLAB Teen Edition',
      'Floating Chat tư vấn + Popup form gọn nhẹ',
    ],
  },
  {
    key: 'editorial',
    href: '/landing-lab/editorial',
    badge: 'Mẫu 2 · Tinh gọn Editorial',
    title: 'Editorial Academy Showcase',
    photo: '/assets/demo/campus-lounge.jpg',
    summary: 'Nhịp biên tập thoáng rộng, bảng lịch lớp đang mở trực quan và dải 4 thẻ trải nghiệm học tập.',
    highlights: [
      'Hero tỷ lệ rộng với 1 ảnh không gian trung tâm sắc nét',
      'Bảng lịch khai giảng & số chỗ trống trực tiếp từ DB',
      'Form đăng ký tư vấn đặt ngay cuối trang',
    ],
  },
  {
    key: 'prep',
    href: '/landing-lab/prep',
    badge: 'Mẫu 3 · Luyện đề làm tâm',
    title: 'Practice-First Funnel',
    photo: '/assets/demo/reading-lab.jpg',
    summary: 'Kéo học viên vào làm đề thi thử miễn phí ngay từ màn hình đầu tiên, lọc khóa học & bộ sách ZLAB.',
    highlights: [
      'Khối mở kho đề Reading/Listening ngay tại Hero',
      'Bộ lọc danh mục khóa học + Tủ sách luyện đề ZLAB',
      'Tối ưu phễu chuyển đổi từ thi thử sang đăng ký lớp',
    ],
  },
  {
    key: 'bento',
    href: '/landing-lab/bento',
    badge: 'Mẫu 4 · Sáng tạo',
    title: 'Bento Grid & Band Calculator',
    photo: '/assets/demo/speaking-1on1.jpg',
    summary: 'Lưới Bento đa nhịp kết hợp công cụ tính nhanh thời gian đạt Band mục tiêu và FAQ đóng mở.',
    highlights: [
      'Lưới Bento 6 ô xen kẽ ảnh demo + số liệu thật từ DB',
      'Công cụ Band-Target Calculator tự gợi ý khóa & tuần học',
      'Accordion hỏi đáp (FAQ) + form tư vấn song song',
    ],
  },
  {
    key: 'journey',
    href: '/landing-lab/journey',
    badge: 'Mẫu 5 · Sáng tạo',
    title: 'Journey Roadmap & Comparison',
    photo: '/assets/demo/students-group.jpg',
    summary: 'Trình bày lộ trình 4 chặng tương tác theo tab và bảng so sánh Tự học vs Lộ trình ZLAB.',
    highlights: [
      'Tab lộ trình 4 chặng kèm ảnh minh họa từng giai đoạn',
      'Bảng đối chiếu Tự học rời rạc vs Hệ thống ZLAB',
      'Lịch khai giảng + bài viết học thuật cuối trang',
    ],
  },
  {
    key: 'campus',
    href: '/landing-lab/campus',
    badge: 'Mẫu 6 · Sáng tạo',
    title: 'Campus Magazine & Quick Trial',
    photo: '/assets/demo/cambridge-class.jpg',
    summary: 'Hero tạp chí toàn khung + Thanh đặt lịch học thử nổi + 3 gói mô hình lớp & 4 thẻ công cụ số.',
    highlights: [
      'Quick Trial Booking Bar nổi ngay dưới ảnh Hero',
      'Tour 4 khu vực học tập thực tế + 3 mô hình lớp',
      'Dải 4 công cụ nền tảng số ZLAB',
    ],
  },
  {
    key: 'dol-hub',
    href: '/landing-lab/dol-hub',
    badge: 'Mẫu 7 · Tham khảo DOL Tự Học',
    title: 'DOL Tự Học Hub & Book Shelf',
    photo: '/assets/books/thumb-reading-quest.jpg',
    summary: 'Trung tâm tự luyện 4 kỹ năng: Kệ 4 cuốn sách bìa minh họa ZLAB + Thẻ đề thi có ảnh minh họa dễ thương.',
    highlights: [
      'Kệ 4 bìa sách ZLAB Teen Edition thiết kế riêng cho cấp 2–3',
      'Mỗi bài luyện mẫu có hình minh họa 16:9 trực quan',
      'Tab lọc theo trình độ IELTS THPT / Cambridge THCS',
    ],
  },
  {
    key: 'teen-studio',
    href: '/landing-lab/teen-studio',
    badge: 'Mẫu 8 · Cấp 2 & Cấp 3',
    title: 'ZLAB Teen Studio (THCS–THPT)',
    photo: '/assets/books/thumb-listening-lab.jpg',
    summary: 'Thiết kế riêng cho học sinh cấp 2–3 & phụ huynh: chọn lộ trình theo khối lớp 6–7, 8–9, 10–12.',
    highlights: [
      'Chuyển đổi lộ trình theo khối lớp (THCS / Chuyển cấp / THPT)',
      'Tủ sách ZLAB Teen Edition + Thẻ bài tập minh họa',
      'Lịch lớp mở + Form học thử cho phụ huynh & học sinh',
    ],
  },
  {
    key: 'aeon',
    href: '/landing-lab/aeon',
    badge: 'Mẫu 9 · Tham khảo AEON BETA',
    title: 'AEON Square Minimalist & Seat Picker',
    photo: '/assets/demo/hero-classroom.jpg',
    summary: 'Tối giản 0px vuông sắc nét, khối màu neon-pastel (#707EFA, #CEFA69, #73E5EA, #E476FA) và sơ đồ chọn chỗ ngồi trực tiếp.',
    highlights: [
      'Thẻ suất học vuông kiểu rạp phim + dải lọc ngày',
      'Sơ đồ chọn vị trí ngồi lớp học 4 khu màu trực quan',
      'Bộ ước tính Band + Kệ sách khối màu vuông tối giản',
    ],
  },
  {
    key: 'puzzle',
    href: '/landing-lab/puzzle',
    badge: 'Mẫu 10 · ZLAB Puzzle (Mới)',
    title: 'ZLAB Puzzle Notebook & Schedule',
    photo: '/assets/puzzle/preview-desktop.webp',
    summary: 'Phong cách sổ tay ghép hình dễ thương tinh tế: chân dung cắt dán, 3 mảnh ghép khóa học, Chương trình học 3 cột và trang Lịch Puzzle.',
    highlights: [
      'Hero xanh da trời bo tròn + 2 chân dung cắt dán + ghi chú dán băng keo',
      'Khối Chương trình học 3 cột liên kết sang /schedule/puzzle',
      'Menu hamburger bo tròn mềm mại trên mobile + sơ đồ chọn chỗ Puzzle',
    ],
  },
];

const photoBriefs = [
  { file: 'hero-classroom.jpg', title: '1. Lớp học nhóm nhỏ (16:9)', desc: '1 giảng viên hướng dẫn 3–4 học viên quanh bàn gỗ sáng, ánh sáng tự nhiên.' },
  { file: 'speaking-1on1.jpg', title: '2. Coaching Speaking 1:1 (4:3)', desc: 'Giảng viên và học viên trao đổi trực tiếp qua bàn, có sổ tay/giáo trình.' },
  { file: 'reading-lab.jpg', title: '3. Tự luyện đề trên thiết bị (4:3)', desc: 'Học viên tập trung làm bài Reading trên tablet/laptop tại bàn tự học.' },
  { file: 'students-group.jpg', title: '4. Nhóm học viên năng động (4:3)', desc: '3–4 học viên cầm sổ tay trò chuyện tự nhiên tại hành lang trung tâm.' },
  { file: 'cambridge-class.jpg', title: '5. Lớp Cambridge THCS (4:3)', desc: 'Học sinh cấp 2 tương tác vui vẻ trong giờ học tiếng Anh cùng giáo viên.' },
  { file: 'campus-lounge.jpg', title: '6. Không gian & Quầy tiếp đón (16:9)', desc: 'Toàn cảnh sảnh tiếp đón & khu tự học sáng sủa, gọn gàng, nhiều cây xanh.' },
];

export default function LandingLabIndexPage() {
  return (
    <>
      <header className="ll-header">
        <div className="ll-wrap ll-header-inner">
          <Link href="/landing-lab" className="ll-brand" aria-label="ZLAB Landing Lab">
            <img src="/assets/logo-zlab.png" alt="ZLAB" />
            <span>Landing Lab</span>
          </Link>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link href="/landing-lab/widgets" className="ll-btn ll-btn-accent">8 Widget Tương tác</Link>
            <Link href="/tests" className="ll-btn">Kho đề (/tests)</Link>
            <Link href="/" className="ll-btn">Trang gốc (/)</Link>
            <Link href="/login" className="ll-btn ll-btn-primary">Đăng nhập</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-section" style={{ paddingTop: 32 }}>
          <div className="ll-section-head">
            <div>
              <span className="ll-pill ll-pill-yellow"><Layers size={14} aria-hidden="true" /> 10 Mẫu Mix &amp; Match + Bìa Sách ZLAB Teen</span>
              <h1 style={{ margin: '10px 0 8px', fontSize: 'clamp(1.8rem, 3.4vw, 2.7rem)', fontWeight: 900, letterSpacing: '-.03em' }}>
                Chọn từng phần từ 10 mẫu để ghép bản Final
              </h1>
              <p style={{ margin: 0, color: 'var(--ll-muted)', maxWidth: 760, lineHeight: 1.65 }}>
                Tất cả 10 mẫu đều dùng dữ liệu thật từ SQLite, kết hợp bộ ảnh demo thực tế (<code style={{ fontWeight: 700 }}>/assets/demo/</code>) và bộ bìa sách &amp; thumbnail bài tập thiết kế riêng cho học sinh cấp 2–3 (<code style={{ fontWeight: 700 }}>/assets/books/</code>).
              </p>
            </div>
          </div>

          <div className="ll-grid-3">
            {concepts.map((item) => (
              <article key={item.key} className="ll-card" style={{ padding: 18 }}>
                <div className="ll-ed-frame" style={{ aspectRatio: '16 / 10' }}>
                  <img src={item.photo} alt={item.title} />
                </div>
                <span className="ll-pill">{item.badge}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div style={{ display: 'grid', gap: 6, marginTop: 4, fontSize: '.86rem', color: 'var(--ll-ink)' }}>
                  {item.highlights.map((hl) => (
                    <div key={hl} style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                      <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 3, color: 'var(--ll-blue)' }} aria-hidden="true" />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>
                <Link href={item.href} className="ll-btn ll-btn-primary" style={{ marginTop: 'auto' }}>
                  <span>Xem trực tiếp</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="ll-section ll-section-soft">
          <div className="ll-wrap">
            <div style={{ marginBottom: 14 }}>
              <span className="ll-pill"><BookOpen size={14} aria-hidden="true" /> Thiết kế riêng cho ZLAB</span>
            </div>
            <ZlabBookShelf />
          </div>
        </section>

        <section className="ll-wrap ll-section">
          <div className="ll-section-head">
            <div>
              <span className="ll-pill"><Camera size={14} aria-hidden="true" /> Gợi ý bộ ảnh trung tâm cần chụp thật</span>
              <h2 style={{ marginTop: 10 }}>6 góc ảnh chuẩn để thay thế ảnh AI demo</h2>
              <p>Khi gửi yêu cầu cho trung tâm chụp ảnh thật, chỉ cần chụp đúng 6 bối cảnh và tỷ lệ khung hình dưới đây.</p>
            </div>
          </div>

          <div className="ll-grid-3">
            {photoBriefs.map((brief) => (
              <article key={brief.file} className="ll-card" style={{ padding: 14 }}>
                <div className="ll-ed-frame" style={{ aspectRatio: '4 / 3' }}>
                  <img src={`/assets/demo/${brief.file}`} alt={brief.title} />
                </div>
                <strong>{brief.title}</strong>
                <p style={{ fontSize: '.88rem' }}>{brief.desc}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <ConceptSwitcher current="index" />
    </>
  );
}
