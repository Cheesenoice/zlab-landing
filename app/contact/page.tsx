import type { Metadata } from 'next';
import { Clock3, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { ConsultationForm } from '@/components/portal/ConsultationModal';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { landingSettings } from '@/lib/public/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Liên hệ và đăng ký tư vấn học tại Nhà Bè | ZLAB',
  description: 'Liên hệ ZLAB Nhà Bè để được tư vấn trình độ, khóa học, học phí và lịch khai giảng phù hợp.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  const { content } = landingSettings();
  const directionsUrl = content.mapUrl && /^https?:\/\//i.test(content.mapUrl) ? content.mapUrl
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(content.address)}`;

  return (
    <PublicFrame current="/contact">
      <PageHeader title="Liên hệ ZLAB" description="Trao đổi với trung tâm về trình độ, mục tiêu học và lịch phù hợp với bạn." />
      <div className="portal-contact-layout">
        <section className="portal-contact-campus" aria-labelledby="campus-heading">
          <h2 id="campus-heading">Cơ sở Nhà Bè</h2>
          <address>
            <p><MapPin size={21} aria-hidden="true" /> <span>{content.address}</span></p>
            <p><Clock3 size={21} aria-hidden="true" /> <span><strong>Giờ tư vấn</strong><br />
              {content.hours || 'Gọi hoặc nhắn Zalo để hẹn giờ trước khi đến.'}</span></p>
          </address>
          <div className="portal-consultation-channels">
            <a className="portal-text-link" href={`tel:${content.phoneHref}`}><Phone size={17} aria-hidden="true" /> {content.phone}</a>
            <a className="portal-text-link" href={content.zaloUrl} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> Nhắn Zalo</a>
          </div>
          <a className="portal-btn portal-button-quiet" href={directionsUrl} target="_blank" rel="noreferrer">
            <Navigation size={17} aria-hidden="true" /> Chỉ đường
          </a>
        </section>
        <section className="portal-card portal-contact-form" aria-labelledby="consultation-heading">
          <h2 id="consultation-heading">Đăng ký tư vấn</h2>
          <p className="portal-muted">Để lại họ tên và số điện thoại để ZLAB liên hệ với bạn.</p>
          <ConsultationForm contact={content} sourcePage="/contact" />
        </section>
      </div>
    </PublicFrame>
  );
}
