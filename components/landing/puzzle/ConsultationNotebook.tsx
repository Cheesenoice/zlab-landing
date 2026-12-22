'use client';

import Image from 'next/image';
import { consultationMark } from './consultation-mark';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, PhoneCall, X } from 'lucide-react';
import type { LandingContent } from '@/lib/public/shared';
import { Signup } from './Actions';
import { messengerIcon, messengerUrl, zaloIcon } from './contact-icons';
import s from './consultation-notebook.module.css';

export function ConsultationButton({ className }: { className: string }) {
  function show() {
    const book = document.querySelector<HTMLDialogElement>('#tu-van');
    if (!book || book.open) return;
    book.showModal();
    book.scrollTo(0, 0);
  }
  return <button type="button" aria-haspopup="dialog" aria-controls="tu-van" className={className} onClick={show}>
    Đăng ký tư vấn <ArrowUpRight size={21} />
  </button>;
}

function ContactPieces({ contact }: { contact: LandingContent }) {
  return (
    <nav className={s.channels} aria-label="Liên hệ trực tiếp">
      <svg className={s.tiles} viewBox="14 0 300 78" preserveAspectRatio="none" aria-hidden="true">
        <rect x="14" width="300" height="78" fill="#99ebd8"/>
        <path fill="#bce4ff" d="M0 0H214V24C214 32 219 26 225 26C239 26 239 46 225 46C219 46 214 40 214 48V78H0Z"/>
        <path fill="#ded3ff" d="M0 0H114V24C114 32 119 26 125 26C139 26 139 46 125 46C119 46 114 40 114 48V78H0Z"/>
        <path stroke="white" strokeWidth="3.5" fill="none" vectorEffect="non-scaling-stroke"
          d="M114 0V24C114 32 119 26 125 26C139 26 139 46 125 46C119 46 114 40 114 48V78
             M214 0V24C214 32 219 26 225 26C239 26 239 46 225 46C219 46 214 40 214 48V78"/>
      </svg>
      <a href={messengerUrl(contact.facebookUrl)} target="_blank" rel="noreferrer" aria-label="Chat Messenger">
        <Image src={messengerIcon} unoptimized loading="eager" width={29} height={29} alt="" />
        Messenger
      </a>
      <a href={contact.zaloUrl} target="_blank" rel="noreferrer" aria-label="Chat Zalo">
        <Image src={zaloIcon} unoptimized loading="eager" width={29} height={29} alt="" />
        Zalo
      </a>
      <a href={'tel:' + contact.phoneHref} aria-label={'Gọi ' + contact.phone} title={contact.phone}>
        <PhoneCall fill="#fffef9" strokeWidth={2} />
        Gọi ngay
      </a>
    </nav>
  );
}

export default function ConsultationNotebook({ contact }: { contact: LandingContent }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [received, setReceived] = useState(false);

  const trigger = useRef<HTMLButtonElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  function keepOpen() {
    window.clearTimeout(hideTimer.current);
    dialog.current?.classList.remove(s.closing);
  }

  function leave(event: React.PointerEvent) {
    const book = dialog.current!;
    if (event.pointerType !== 'mouse' || !book.matches('[open]:not(:modal)')) return;
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (book.matches(':hover, :has(form :focus), :has(form[aria-busy=true])') || trigger.current?.matches(':hover')) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) book.close();
      else book.classList.add(s.closing);
    }, 280);
  }
  useEffect(() => {
    const book = dialog.current!;
    function outside(event: PointerEvent) {
      if (book.matches('[open]:not(:modal)') && !book.contains(event.target as Node)
        && !trigger.current?.contains(event.target as Node)) book.close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && book.matches('[open]:not(:modal)')) book.close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      window.clearTimeout(hideTimer.current);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  function open(hover = false) {
    keepOpen();
    const book = dialog.current!;
    if (book.open) return;
    if (window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)').matches) {
      book.show();
    } else if (!hover) book.showModal();
    book.scrollTo(0, 0);
  }

  return (
    <>
      <button type="button" className={s.launch} ref={trigger} onClick={() => open()}
        onPointerEnter={event => { if (event.pointerType === 'mouse') open(true); }}
        onPointerLeave={leave}
        aria-label="Đăng ký tư vấn" aria-haspopup="dialog" aria-controls="tu-van">
        <svg viewBox="0 0 160 88" aria-hidden="true">
          <g transform="rotate(-2 80 40)">
            <path d="M13 9H147Q155 9 155 17V61L134 81H13Q5 81 5 73V17Q5 9 13 9Z"
              fill="#CBEAFF" stroke="white" strokeWidth="3" />
            <path fill="#89C5F4" d="M134 80V69Q134 61 142 61H154Z"/>
            <path fill="#ffad91" d="M57 1h47l-2 4 2 3-2 3 2 5H57l2-4-2-4 2-3Z" transform="rotate(6 80 8)"/>
            <image href={consultationMark} x="24" y="17.5" width="110" height="55" className={s.sticker}/>
            <path d="M68 56Q91 52 133 55M87 60Q111 57 124 59" stroke="#f78358" strokeWidth="2.6"
              transform="translate(17 10) scale(.85 1)" strokeLinecap="round" fill="none"/>
          </g>
        </svg>
      </button>
      <dialog id="tu-van" ref={dialog} className={s.dialog} aria-labelledby="tu-van-title"
        onPointerEnter={keepOpen} onPointerLeave={leave}
        onTransitionEnd={event => {
          const book = event.currentTarget;
          if (event.target === book && event.propertyName === 'opacity' && book.classList.contains(s.closing)
            && getComputedStyle(book).opacity === '0') book.close();
        }}
        onClose={() => { keepOpen(); setReceived(false); }}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className={s.paper}>
          <svg className={s.clip} viewBox="0 0 40 85" aria-hidden="true" fill="none" strokeLinecap="round">
            {['#172246','#ffda49'].map((color,i) => (
              <path key={color} stroke={color} strokeWidth={i ? 4 : 7}
                d="M6 29V19C6 0 34 0 34 19V67C34 85 11 85 11 68V24C11 14 25 14 25 24V61"/>
            ))}
          </svg>
          <div className={s.titleBar}>
            <h2 id="tu-van-title">
              {received ? <>Đã <em>ghi nhận!</em></> : <>Đăng ký <em className={s.highlight}>tư vấn</em></>}
            </h2>
            <button className={s.close} type="button" aria-label="Đóng sổ tư vấn"
              onClick={() => dialog.current?.close()}><X size={21} /></button>
          </div>
          {received ? <>
            <p role="status">Cảm ơn bạn! Thầy cô ZLAB sẽ gọi lại theo số điện thoại bạn đã cung cấp.</p>
            <button type="button" className={s.finish} onClick={() => dialog.current?.close()}>Đóng sổ</button>
          </> : <>
            <p>Thầy cô ZLAB sẽ gọi lại để tư vấn chọn lớp.</p>
            <Signup compact contact={contact} onSuccess={() => {
              setReceived(true);
              dialog.current?.scrollTo(0, 0);
            }} />
          </>}
          <div className={s.divider}>Liên hệ trực tiếp</div>
          <ContactPieces contact={contact} />
        </div>
      </dialog>
    </>
  );
}
