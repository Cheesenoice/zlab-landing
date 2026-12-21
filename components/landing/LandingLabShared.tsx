'use client';

import { CheckCircle2, MessageCircle, Send, X } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { PublicCourse } from '@/lib/public/shared';

export type LandingConceptKey =
  | 'index'
  | 'zim'
  | 'editorial'
  | 'prep'
  | 'bento'
  | 'journey'
  | 'campus'
  | 'dol-hub'
  | 'teen-studio'
  | 'aeon'
  | 'puzzle'
  | 'widgets';

export function ConceptSwitcher({ current }: { current: LandingConceptKey }) {
  const links: { key: LandingConceptKey; href: string; label: string }[] = [
    { key: 'index', href: '/landing-lab', label: 'So sánh (10)' },
    { key: 'zim', href: '/landing-lab/zim', label: '1. ZIM' },
    { key: 'editorial', href: '/landing-lab/editorial', label: '2. Editorial' },
    { key: 'prep', href: '/landing-lab/prep', label: '3. Prep' },
    { key: 'bento', href: '/landing-lab/bento', label: '4. Bento' },
    { key: 'journey', href: '/landing-lab/journey', label: '5. Lộ trình' },
    { key: 'campus', href: '/landing-lab/campus', label: '6. Campus' },
    { key: 'dol-hub', href: '/landing-lab/dol-hub', label: '7. DOL Hub' },
    { key: 'teen-studio', href: '/landing-lab/teen-studio', label: '8. Teen' },
    { key: 'aeon', href: '/landing-lab/aeon', label: '9. AEON' },
    { key: 'puzzle', href: '/landing-lab/puzzle', label: '10. Puzzle' },
    { key: 'widgets', href: '/landing-lab/widgets', label: 'Widgets (8)' },
  ];
  return (
    <nav className="ll-switcher" aria-label="Chọn mẫu giao diện landing">
      {links.map((item) => (
        <Link key={item.key} href={item.href} aria-current={current === item.key ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
      <Link href="/">Trang gốc /</Link>
    </nav>
  );
}

export function ConsultFormFields({
  courses,
  preselectedCourse,
  preselectedNotes,
  submitLabel = 'Gửi thông tin tư vấn',
  onSuccess,
}: {
  courses: PublicCourse[];
  preselectedCourse?: string;
  preselectedNotes?: string;
  submitLabel?: string;
  onSuccess?: () => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [courseInterest, setCourseInterest] = useState(preselectedCourse || courses[0]?.title || 'IELTS');
  const [notes, setNotes] = useState(preselectedNotes || '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError('Vui lòng nhập đầy đủ họ tên và số điện thoại.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: name.trim(),
          phone: phone.trim(),
          course_interest: courseInterest,
          notes: notes.trim() || undefined,
          source_page: typeof window !== 'undefined' ? window.location.pathname : '/landing-lab',
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || 'Chưa gửi được yêu cầu. Vui lòng thử lại.');
      }
      setDone(true);
      setName('');
      setPhone('');
      setNotes('');
      onSuccess?.();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được yêu cầu. Vui lòng thử lại.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="ll-form" onSubmit={(e) => void handleSubmit(e)}>
      {done && (
        <div className="ll-status-ok" role="status">
          <CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
          Đã nhận thông tin! Tư vấn viên ZLAB sẽ liên hệ bạn trong thời gian sớm nhất.
        </div>
      )}
      {error && <div className="ll-status-err" role="alert">{error}</div>}
      <div className="ll-field">
        <label htmlFor="ll-lead-name">Họ và tên</label>
        <input id="ll-lead-name" placeholder="Nhập họ và tên" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="ll-field">
        <label htmlFor="ll-lead-phone">Số điện thoại</label>
        <input id="ll-lead-phone" type="tel" placeholder="Nhập số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} required />
      </div>
      <div className="ll-field">
        <label htmlFor="ll-lead-course">Khóa học quan tâm</label>
        <select id="ll-lead-course" value={courseInterest} onChange={(e) => setCourseInterest(e.target.value)}>
          {courses.map((course) => (
            <option key={course.id} value={course.title}>{course.title}</option>
          ))}
          {!courses.length && <option value="IELTS">Luyện thi IELTS</option>}
        </select>
      </div>
      <div className="ll-field">
        <label htmlFor="ll-lead-notes">Mục tiêu / Ghi chú (tuỳ chọn)</label>
        <input id="ll-lead-notes" placeholder="Ví dụ: Mục tiêu IELTS 6.5, học buổi tối" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <button type="submit" className="ll-btn ll-btn-primary" disabled={pending}>
        <Send size={16} aria-hidden="true" />
        <span>{pending ? 'Đang gửi…' : submitLabel}</span>
      </button>
    </form>
  );
}

export function ConsultPopup({
  courses,
  open,
  onOpenChange,
  preselectedCourse,
  preselectedNotes,
}: {
  courses: PublicCourse[];
  open: boolean;
  onOpenChange: (next: boolean) => void;
  preselectedCourse?: string;
  preselectedNotes?: string;
}) {
  return (
    <>
      <button type="button" className="ll-chat-trigger" onClick={() => onOpenChange(true)} aria-label="Chat tư vấn">
        <MessageCircle size={18} aria-hidden="true" />
        <span>Chat tư vấn</span>
      </button>
      {open && (
        <div className="ll-chat-backdrop" onClick={() => onOpenChange(false)}>
          <div className="ll-chat-dialog" role="dialog" aria-modal="true" aria-label="Tư vấn lộ trình ZLAB" onClick={(e) => e.stopPropagation()}>
            <div className="ll-chat-head">
              <div className="ll-chat-head-brand">
                <img src="/assets/logo-zlab.png" alt="ZLAB" />
                <span>Tư vấn 1:1</span>
              </div>
              <button type="button" className="ll-chat-close" aria-label="Đóng hộp thoại tư vấn" onClick={() => onOpenChange(false)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <ConsultFormFields
              key={`${preselectedCourse || 'default'}-${preselectedNotes || ''}`}
              courses={courses}
              preselectedCourse={preselectedCourse}
              preselectedNotes={preselectedNotes}
              submitLabel="Bắt đầu tư vấn"
            />
          </div>
        </div>
      )}
    </>
  );
}
