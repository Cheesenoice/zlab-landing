'use client';

import { CircleCheck, MessageCircle, Phone } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { consultationCourses, consultationSchedules, type ConsultationCourse } from '@/lib/public/consultation';
import type { LandingContent } from '@/lib/public/shared';
import { Modal } from './Modal';

type ConsultationProps = {
  contact: Pick<LandingContent, 'phone' | 'phoneHref' | 'zaloUrl'>;
  sourcePage: string;
  initialCourse?: ConsultationCourse;
  interest?: string;
};

export function ConsultationForm({ contact, sourcePage, initialCourse, interest }: ConsultationProps) {
  const id = useId();
  const [state, setState] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'pending') return;
    const fields = new FormData(event.currentTarget);
    setState('pending');
    try {
      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(fields), consent: fields.has('consent') }),
      });
      setState(response.status === 201 ? 'success' : 'error');
    } catch {
      setState('error');
    }
  }

  const directContact = (
    <div className="portal-consultation-channels">
      <a className="portal-text-link" href={contact.zaloUrl} target="_blank" rel="noreferrer">
        <MessageCircle size={17} aria-hidden="true" /> Nhắn Zalo
      </a>
      <a className="portal-text-link" href={`tel:${contact.phoneHref}`}>
        <Phone size={17} aria-hidden="true" /> Gọi {contact.phone}
      </a>
    </div>
  );

  if (state === 'success') {
    return (
      <div className="portal-consultation-feedback" role="status">
        <strong><CircleCheck size={21} aria-hidden="true" /> ZLAB đã nhận yêu cầu của bạn</strong>
        <p>Trung tâm sẽ liên hệ theo số điện thoại bạn đã gửi. Nếu cần trao đổi ngay, bạn có thể nhắn Zalo hoặc gọi cho ZLAB.</p>
        {directContact}
      </div>
    );
  }

  return (
    <form className="portal-form portal-consultation-form" method="post" action="/api/public/leads"
      onSubmit={submit} aria-busy={state === 'pending'}>
      <input type="hidden" name="source_page" value={sourcePage} />
      <fieldset className="portal-form-grid" disabled={state === 'pending'}>
        <legend className="sr-only">Thông tin tư vấn</legend>
        <div className="portal-field">
          <label htmlFor={`${id}-name`}>Họ và tên</label>
          <input id={`${id}-name`} name="full_name" autoComplete="name" maxLength={120} required />
        </div>
        <div className="portal-field">
          <label htmlFor={`${id}-phone`}>Số điện thoại</label>
          <input id={`${id}-phone`} name="phone" type="tel" autoComplete="tel" maxLength={30}
            pattern={String.raw`\+?[0-9][0-9 \-\.\(\)]{6,28}[0-9]`} title="Nhập số điện thoại có từ 8 đến 15 chữ số" required />
        </div>
        <div className="portal-field portal-field-wide">
          <label htmlFor={`${id}-email`}>Email <span className="portal-muted">(không bắt buộc)</span></label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" maxLength={254} />
        </div>
        <div className="portal-field">
          <label htmlFor={`${id}-course`}>Khóa học quan tâm</label>
          <select id={`${id}-course`} name="target_course" defaultValue={initialCourse ?? ''}>
            <option value="">Chưa xác định</option>
            {consultationCourses.map((course) => <option key={course}>{course}</option>)}
          </select>
        </div>
        <div className="portal-field">
          <label htmlFor={`${id}-schedule`}>Lịch học mong muốn</label>
          <select id={`${id}-schedule`} name="preferred_schedule" defaultValue="">
            <option value="">Chưa xác định</option>
            {consultationSchedules.map((schedule) => <option key={schedule}>{schedule}</option>)}
          </select>
        </div>
        <div className="portal-field portal-field-wide">
          <label htmlFor={`${id}-notes`}>Ghi chú</label>
          <textarea id={`${id}-notes`} name="notes" rows={3} maxLength={1000}
            defaultValue={interest && interest !== initialCourse ? `Tôi quan tâm: ${interest.slice(0, 900)}.` : ''} />
        </div>
        <label className="portal-check portal-field-wide">
          <input name="consent" type="checkbox" required />
          <span>Tôi đồng ý để ZLAB sử dụng thông tin trên để liên hệ tư vấn khóa học.</span>
        </label>
      </fieldset>
      {state === 'error' && (
        <div className="portal-form-error" role="alert">
          <p>Chưa gửi được yêu cầu. Kiểm tra số điện thoại và thử lại, hoặc liên hệ trực tiếp với ZLAB.</p>
          {directContact}
        </div>
      )}
      <div className="portal-form-actions">
        <button className="portal-btn portal-btn-primary" type="submit" disabled={state === 'pending'}>
          {state === 'pending' ? 'Đang gửi…' : 'Gửi yêu cầu tư vấn'}
        </button>
      </div>
    </form>
  );
}

export function ConsultationModal({ label = 'Nhận tư vấn', className = 'portal-btn portal-btn-primary', ...props }:
  ConsultationProps & { label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Modal open={open} onOpenChange={setOpen} title="Nhận tư vấn học tại ZLAB"
      description="Chia sẻ mục tiêu và khung giờ bạn có thể học."
      trigger={<button className={className} type="button">{label}</button>}>
      <ConsultationForm {...props} />
    </Modal>
  );
}
