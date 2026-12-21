import Link from 'next/link';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { landingSettings } from '@/lib/public/data';
import { PublicMenu } from './PublicMenu';

const links = [
  ['/courses', 'Khóa học'], ['/schedule', 'Lịch học'], ['/tests', 'Luyện đề'],
  ['/blog', 'Bài viết'], ['/contact', 'Liên hệ'], ['/login', 'Đăng nhập'],
] as const;

export function PublicFrame({ children, current }: { children: ReactNode; current?: string }) {
  const { content } = landingSettings();
  const address = content.address.replace(
    /^1914 Huỳnh Tấn Phát, (?:xã )?Nhà Bè, (?:TP\.|Thành phố) Hồ Chí Minh\.?$/i,
    '1914 Huỳnh Tấn Phát, xã Nhà Bè, TP. Hồ Chí Minh',
  );
  const navigation = links.map(([href, label]) => (
    <Link key={href} href={href} aria-current={current === href ? 'page' : undefined}>{label}</Link>
  ));

  return (
    <div className="portal-public">
      <a className="skip" href="#public-main">Đến nội dung</a>
      <header className="portal-public-header">
        <div className="portal-width">
          <Link className="portal-brand" href="/" aria-label="ZLAB, trang chủ"><img src="/assets/logo-mark.png" alt="" /><span>ZLAB</span></Link>
          <nav className="portal-public-desktop-nav" aria-label="Menu chính">{navigation}</nav>
          <PublicMenu links={links} current={current} />
        </div>
      </header>
      <main className="portal-width portal-public-main" id="public-main" tabIndex={-1}>{children}</main>
      <footer className="portal-public-footer">
        <div className="portal-width">
          <div>
            <img className="portal-logo-wordmark" src="/assets/logo-wordmark.png" alt="ZLAB" style={{ marginBottom: 8 }} />
            <strong>ZLAB Anh ngữ tại Nhà Bè</strong>
            <address className="portal-footer-contact">
              <p><MapPin size={16} aria-hidden="true" /> {address}</p>
              <div>
                <a href={`tel:${content.phoneHref}`}><Phone size={16} aria-hidden="true" /> {content.phone}</a>
                <a href={content.zaloUrl} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden="true" /> Nhắn Zalo</a>
              </div>
            </address>
          </div>
          <nav aria-label="Liên kết nhanh">{links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</nav>
        </div>
      </footer>
    </div>
  );
}
