import { ArrowRight, Camera, CheckCircle2, Layers } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ConceptSwitcher } from '@/components/landing/LandingLabShared';

export const metadata: Metadata = {
  title: 'ZLAB Landing Lab — Chọn & Phối hợp 6 Mẫu Giao Diện',
};

const concepts = [
  {
    key: 'zim',
    href: '/landing-lab/zim',
    badge: 'Mẫu 1 · Tham khảo ZIM.vn',
    title: 'ZIM Interactive Explorer',
    photo: '/assets/demo/hero-classroom.jpg',
    summary: 'Hero 2 cột + Collage 6 ảnh + Chương trình học 3 cột chọn tương tác + Nút Chat tư vấn nổi.',
    highlights: [
      'Collage 6 khung ảnh đồng bộ ở Hero',
      'Khối Chương trình học 3 cột (chọn khóa xem chi tiết & số lớp mở)',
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
    summary: 'Kéo học viên vào làm đề thi thử miễn phí ngay từ màn hình đầu tiên, lọc khóa học theo danh mục.',
    highlights: [
      'Khối mở kho đề Reading/Listening ngay tại Hero',
      'Bộ lọc danh mục khóa học (IELTS / Cambridge / Giao tiếp / Mất gốc)',
      'Tối ưu phễu chuyển đổi từ thi thử sang đăng ký lớp',
    ],
  },
  {
    key: 'bento',
    href: '/landing-lab/bento',
    badge: 'Mẫu 4 · Sáng tạo mới',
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
    badge: 'Mẫu 5 · Sáng tạo mới',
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
    badge: 'Mẫu 6 · Sáng tạo mới',
    title: 'Campus Magazine & Quick Trial',
    photo: '/assets/demo/cambridge-class.jpg',
    summary: 'Hero tạp chí toàn khung + Thanh đặt lịch học thử nổi + 3 gói mô hình lớp & 4 thẻ công cụ số.',
    highlights: [
      'Quick Trial Booking Bar nổi ngay dưới ảnh Hero',
      'Tour 4 khu vực học tập thực tế + 3 mô hình lớp (Nền tảng / Nhóm nhỏ / 1:1)',
      'Dải 4 công cụ nền tảng số ZLAB (Highlight, Chấm Band, Lịch, Mobile)',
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
          <Link href="/landing-lab" className="ll-brand">
            <img src="/assets/logo.avif" alt="" />
            <span>ZLAB Landing Lab</span>
          </Link>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/" className="ll-btn">Trang chủ gốc (/)</Link>
            <Link href="/login" className="ll-btn ll-btn-primary">Đăng nhập hệ thống</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="ll-wrap ll-section" style={{ paddingTop: 32 }}>
          <div className="ll-section-head">
            <div>
              <span className="ll-pill ll-pill-yellow"><Layers size={14} aria-hidden="true" /> 6 Mẫu Mix &amp; Match + Ảnh Demo AI</span>
              <h1 style={{ margin: '10px 0 8px', fontSize: 'clamp(1.8rem, 3.4vw, 2.7rem)', fontWeight: 900, letterSpacing: '-.03em' }}>
                Chọn từng phần từ 6 mẫu để ghép bản Final
              </h1>
              <p style={{ margin: 0, color: 'var(--ll-muted)', maxWidth: 760, lineHeight: 1.65 }}>
                Tất cả 6 mẫu đều dùng chung dữ liệu thật từ SQLite (khóa học, lịch lớp đang mở, đề thi thử, bài viết) và form gửi lead thật về hệ thống. Bộ ảnh demo mới được đặt riêng trong <code style={{ fontWeight: 700 }}>/assets/demo/</code>, giữ nguyên toàn bộ ảnh gốc của trung tâm.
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
          </div>
        </section>
      </main>

      <ConceptSwitcher current="index" />
    </>
  );
}
