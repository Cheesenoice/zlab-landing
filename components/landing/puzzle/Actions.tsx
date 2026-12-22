'use client';


import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, CheckCircle, ChevronDown, Menu, X } from 'lucide-react';
import { consultationCourse } from '@/lib/public/consultation';
import {
  type LandingContent, type PublicClass,
} from '@/lib/public/shared';
import Brand from './Brand';
import s from './puzzle.module.css';


const links = [
  ['chuong-trinh', 'Chương trình học'],
  ['ve-zlab', 'Về ZLAB'],
  ['hoc-vien', 'Học viên'],
  ['kho-de', 'Kho đề'],
  ['goc-tu-hoc', 'Góc tự học'],
  ['giai-dap', 'Hỏi đáp'],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() { setOpen(false); }

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!header.current?.contains(event.target as Node)) close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  return (
    <header
      className={s.header}
      ref={header}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') { close(); toggle.current?.focus(); }
      }}
    >
      <a href="#dau-trang" onClick={close} aria-label="ZLAB – Anh Ngữ GenZ – Trang chủ">
        <Brand />
      </a>
      <button
        type="button"
        className={s.toggle}
        ref={toggle}
        aria-controls="puzzle-menu"
        aria-label={open ? 'Đóng menu' : 'Mở menu'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id="puzzle-menu" className={open ? s.open : ''} aria-label="Điều hướng chính">
        {links.map(([hash, label]) => (
          <a key={hash} onClick={close} href={'#' + hash}>{label}</a>
        ))}
        <a href="/landing-lab/widgets" onClick={close}>Widgets</a>
      </nav>
    </header>
  );
}

type Contact = { contact: LandingContent };

const pet = 'Cambridge PET';

function mapCourseTitleToOption(title?: string): string {
  if (!title) return '';
  if (/PET/i.test(title)) return pet;
  if (/KET/i.test(title)) return 'Cambridge KET';
  if (/Pre-?IELTS/i.test(title)) return 'Pre-IELTS';
  if (/IELTS/i.test(title)) return 'IELTS';
  if (/Toán/i.test(title)) return 'Toán & Ngữ văn';
  if (/THCS|THPT/i.test(title)) return 'Tiếng Anh phổ thông';
  return '';
}

export function Signup({
  contact,
  lesson,
  defaultCourseTitle,
  onSuccess,
  compact = false,
}: Contact & { lesson?: PublicClass; defaultCourseTitle?: string; onSuccess?: () => void; compact?: boolean }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === 'sending') return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const form = new FormData(e.currentTarget, submitter);
    const course = lesson
      ? (/\bPET\b/i.test(lesson.course_title) ? pet : consultationCourse(lesson.category, lesson.course_title))
      : form.get('course');
    const notes = [
      lesson && ['Học thử', lesson.course_title, lesson.name, lesson.code, lesson.schedule_text].join(' · '),
      !lesson && course === pet && pet,
      form.get('notes'),
    ].filter(Boolean).join('\n');
    setState('sending');
    try {
      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: compact ? String(form.get('name') ?? '').trim() || 'Chưa cung cấp tên' : form.get('name'),
          phone: form.get('phone'),
          notes,
          consent: form.has('consent'),
          preferred_schedule: form.get('schedule'),
          source_page: window.location.pathname === '/' ? '/landing-lab/puzzle' : window.location.pathname,
          target_course: course === pet ? null : course,
        }),
      });
      setState(response.status === 201 ? 'done' : 'failed');
      if (response.status === 201) onSuccess?.();
    } catch {
      setState('failed');
    }
  }
  if (state === 'done') {
    return (
      <div className={s.sent} role="status">
        <CheckCircle size={38} />
        <h3>ZLAB đã nhận yêu cầu của bạn</h3>
        <p>Thầy cô sẽ liên hệ qua số điện thoại bạn đã cung cấp.</p>
      </div>
    );
  }
  const nameField = (
      <label>
        Họ và tên
        <input name="name" autoComplete="name" required={!compact} maxLength={120} pattern={compact ? undefined : '.*\\S.*'} placeholder="Tên của bạn" />
      </label>
  );
  const additionalFields = (
    <>
      {!lesson && (
        <>
          <label>
            Khóa học quan tâm
            <select name="course" defaultValue={mapCourseTitleToOption(defaultCourseTitle)}>
              <option value="">Cần tư vấn thêm</option>
              {['Tiếng Anh phổ thông', 'Cambridge KET', pet, 'Pre-IELTS', 'IELTS', 'Toán & Ngữ văn'].map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Thời gian học
            <input name="schedule" maxLength={40} placeholder="Ví dụ: Tối 3-5 18h-20h" />
          </label>
        </>
      )}
      <label className={s.wide}>
        {compact ? 'Lời nhắn' : 'Lời nhắn (không bắt buộc)'}
        <textarea rows={2} name="notes" maxLength={600} placeholder={compact ? 'Mục tiêu học tập của bạn' : 'Bạn muốn cải thiện kỹ năng nào?'} />
      </label>
    </>
  );
  return (
    <form className={s.signup} onSubmit={submit} aria-busy={state === 'sending'}>
      {!compact && nameField}
      <label>
        Số điện thoại
        <input name="phone" type="tel" autoComplete="tel" required maxLength={30} pattern="\+?[0-9](?:[ .\-]*[0-9]){7,14}" title="Nhập từ 8 đến 15 chữ số" placeholder={compact ? 'Nhập số điện thoại của bạn' : 'Số liên hệ'} />
      </label>
      {compact ? (
        <details>
          <summary>Thêm thông tin (tùy chọn) <ChevronDown size={17} /></summary>
          {nameField}
          {additionalFields}
        </details>
      ) : additionalFields}
      {!compact && <label className={s.consent}>
        <input required type="checkbox" name="consent" />
        Tôi đồng ý để ZLAB sử dụng thông tin trên để liên hệ tư vấn khóa học.
      </label>}
      {state === 'failed' && (
        <p role="alert">Chưa gửi được. Vui lòng thử lại hoặc <a href={'tel:' + contact.phoneHref}>gọi {contact.phone}</a>.</p>
      )}
      <button type="submit" name={compact ? 'consent' : undefined} value="yes" className={s.cta} disabled={state === 'sending'}>
        {state === 'sending' ? 'Đang gửi…' : compact ? 'Đồng ý nhận cuộc gọi' : lesson ? 'Gửi đăng ký học thử' : 'Gửi yêu cầu tư vấn'} <ArrowUpRight size={20} />
      </button>
    </form>
  );
}
