import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = {
  title: 'Đăng nhập | ZLAB',
  description: 'Đăng nhập vào cổng học tập ZLAB.',
  robots: { index: false, follow: true },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const demo = process.env.ZLAB_DISABLE_DEMO_LOGIN !== '1';

  return (
    <main className="portal-login">
      <section className="portal-login-story" aria-label="Giới thiệu ZLAB">
        <Link className="portal-brand" href="/" aria-label="ZLAB, trang chủ" style={{ background: '#fffef9', padding: '8px 14px', borderRadius: 12 }}>
          <img className="portal-logo-wordmark" src="/assets/logo-wordmark.png" alt="ZLAB" style={{ width: 'auto', height: 40 }} />
        </Link>
        <div className="portal-login-story-copy">
          <p>Anh ngữ tại Nhà Bè</p>
          <h2>Học hết mình.<br />Bật chất riêng bạn.</h2>
          <p>Mỗi buổi học là một bước gần hơn đến mục tiêu của bạn.</p>
        </div>
        <img className="portal-login-photo" src="/assets/study-campaign.webp" alt="Các bạn học viên cùng học tiếng Anh" />
      </section>
      <section className="portal-login-panel">
        <div>
          <Link className="portal-text-link" href="/"><ArrowLeft size={17} /> Về trang chủ</Link>
          <h1>Đăng nhập</h1>
          <p className="portal-muted">Vào cổng học tập ZLAB bằng tài khoản của bạn.</p>
          <LoginForm next={typeof next === 'string' ? next : undefined} demo={demo} />
        </div>
      </section>
    </main>
  );
}
