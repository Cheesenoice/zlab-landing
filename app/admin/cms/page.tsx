'use client';

import { ArrowUpRight, Save } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { Toast } from '@/components/portal/Toast';
import type { SessionUser } from '@/lib/types/zlab';

type Settings = Record<string, unknown>;
type FormState = Record<'note' | 'title' | 'lead' | 'announcement' | 'phone' | 'zalo' | 'address' | 'facebook' | 'seoTitle' | 'seoDescription', string>;
const endpoint = '/api/admin/site-settings';

function record(value: unknown): Settings {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Settings : {};
}
function text(value: unknown) { return typeof value === 'string' ? value : ''; }

function formValue(settings: Settings): FormState {
  const hero = record(settings['landing.hero']);
  const contact = record(settings['landing.contact']);
  const seo = record(settings['landing.seo']);
  const banner = settings['landing.announcement'];
  const facebook = contact.facebook_url ?? contact.facebook;
  return {
    note: text(hero.note ?? hero.eyebrow), title: text(hero.title), lead: text(hero.lead ?? hero.subtitle),
    announcement: text(hero.announcement) || text(banner) || text(record(banner).text),
    phone: text(contact.phone) === '0900 000 000' ? '0768 939 169' : text(contact.phone),
    zalo: text(contact.zalo_url ?? contact.zalo ?? contact.zalo_phone), address: text(contact.address),
    facebook: typeof facebook === 'string' ? facebook : 'https://www.facebook.com/profile.php?id=61586687183939',
    seoTitle: text(seo.title), seoDescription: text(seo.description),
  };
}

function isWebUrl(value: string) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

export default function CmsPage() {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const dismiss = useCallback(() => setNotice(''), []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetch('/api/auth/me', { signal: controller.signal }),
      fetch(endpoint, { cache: 'no-store', signal: controller.signal }),
    ]).then(async ([auth, response]) => {
      if (!auth.ok || !response.ok) throw new Error();
      const [identity, result] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, { site_settings: Settings }];
      setSession(identity.user); setSettings(result.site_settings); setForm(formValue(result.site_settings));
    }).catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [reload]);

  function update(key: keyof FormState, value: string) {
    setForm((previous) => previous ? { ...previous, [key]: value } : previous);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !settings || pending) return;
    setError('');
    const phone = form.phone.trim();
    const zalo = form.zalo.trim();
    const facebook = form.facebook.trim();
    if (phone && !/^\+?[0-9 .()\-]{8,25}$/.test(phone)) { setError('Số điện thoại chưa hợp lệ.'); return; }
    if (zalo && !isWebUrl(zalo) && !/^\+?[0-9 .()\-]{8,25}$/.test(zalo)) { setError('Nhập liên kết HTTP(S) hoặc số điện thoại Zalo hợp lệ.'); return; }
    if (facebook && !isWebUrl(facebook)) { setError('Liên kết Facebook cần bắt đầu bằng http:// hoặc https://.'); return; }
    const payload = {
      'landing.hero': { ...record(settings['landing.hero']), note: form.note.trim(), title: form.title.trim(), lead: form.lead.trim(), announcement: form.announcement.trim() },
      'landing.announcement': { ...record(settings['landing.announcement']), text: form.announcement.trim() },
      'landing.contact': { ...record(settings['landing.contact']), phone, zalo_url: zalo, address: form.address.trim(), facebook_url: facebook },
      'landing.seo': { ...record(settings['landing.seo']), title: form.seoTitle.trim(), description: form.seoDescription.trim() },
    };
    setPending(true);
    try {
      const response = await fetch(endpoint, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ settings: payload }) });
      if (!response.ok) throw new Error();
      const result = await response.json() as { site_settings: Settings };
      setSettings(result.site_settings); setForm(formValue(result.site_settings)); setNotice('Đã lưu cài đặt trang chủ.');
    } catch { setError('Chưa thể lưu cài đặt. Vui lòng thử lại.'); }
    finally { setPending(false); }
  }

  const content = <>
    <PageHeader title="Cài đặt trang chủ" description="Cập nhật nội dung mở đầu, thông tin liên hệ và SEO mặc định."
      action={<Link className="portal-btn portal-btn-ghost" href="/" target="_blank" rel="noopener noreferrer">Xem trang chủ <ArrowUpRight size={17} /></Link>} />
    {loadError ? <EmptyState title="Chưa tải được cài đặt" action={<button className="portal-btn portal-btn-secondary" type="button" onClick={() => { setLoadError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !form ? <p role="status" className="portal-muted">Đang tải cài đặt…</p>
      : <form className="portal-form" onSubmit={save}>
        <section className="portal-card portal-cms-card" aria-labelledby="cms-hero-heading"><h2 id="cms-hero-heading">Nội dung mở đầu</h2><div className="portal-form-grid">
          <div className="portal-field portal-field-wide"><label htmlFor="cms-note">Dòng giới thiệu</label><input id="cms-note" maxLength={160} value={form.note} onChange={(event) => update('note', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="cms-title">Tiêu đề chính</label><textarea id="cms-title" rows={3} maxLength={250} value={form.title} onChange={(event) => update('title', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="cms-lead">Mô tả mở đầu</label><textarea id="cms-lead" rows={3} maxLength={1000} value={form.lead} onChange={(event) => update('lead', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="cms-announcement">Dòng thông báo</label><input id="cms-announcement" maxLength={250} value={form.announcement} onChange={(event) => update('announcement', event.target.value)} /></div>
        </div></section>
        <section className="portal-card portal-cms-card" aria-labelledby="cms-contact-heading"><h2 id="cms-contact-heading">Thông tin liên hệ</h2><div className="portal-form-grid">
          <div className="portal-field"><label htmlFor="cms-phone">Điện thoại</label><input id="cms-phone" type="tel" maxLength={25} value={form.phone} onChange={(event) => update('phone', event.target.value)} /></div>
          <div className="portal-field"><label htmlFor="cms-zalo">Liên kết hoặc số Zalo</label><input id="cms-zalo" maxLength={2048} value={form.zalo} onChange={(event) => update('zalo', event.target.value)} placeholder="https://zalo.me/…" /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="cms-address">Địa chỉ</label><input id="cms-address" maxLength={500} value={form.address} onChange={(event) => update('address', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="cms-facebook">Liên kết Facebook</label><input id="cms-facebook" type="url" maxLength={2048} value={form.facebook} onChange={(event) => update('facebook', event.target.value)} /></div>
        </div></section>
        <section className="portal-card portal-cms-card" aria-labelledby="cms-seo-heading"><h2 id="cms-seo-heading">SEO mặc định</h2><div className="portal-form-grid">
          <div className="portal-field portal-field-wide"><label htmlFor="cms-seo-title">Tiêu đề SEO</label><input id="cms-seo-title" maxLength={500} value={form.seoTitle} onChange={(event) => update('seoTitle', event.target.value)} /></div>
          <div className="portal-field portal-field-wide"><label htmlFor="cms-seo-description">Mô tả SEO</label><textarea id="cms-seo-description" rows={3} maxLength={1000} value={form.seoDescription} onChange={(event) => update('seoDescription', event.target.value)} /></div>
        </div></section>
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        <div className="portal-form-actions"><button className="portal-btn portal-btn-primary" type="submit" disabled={pending}><Save size={17} /> {pending ? 'Đang lưu…' : 'Lưu cài đặt'}</button></div>
      </form>}
    <Toast message={notice} onDismiss={dismiss} />
  </>;
  return session ? <PortalShell section="ADMIN" user={session}>{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
