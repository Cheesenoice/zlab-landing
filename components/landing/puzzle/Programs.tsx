import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import s from './puzzle.module.css';

const tracks = [
  ['THCS_THPT', 'THCS – THPT', 'Tiếng Anh lớp 6 – 12'],
  ['CAMBRIDGE', 'Cambridge', 'A2 Key & B1 Preliminary'],
  ['IELTS', 'IELTS', 'Từ nền tảng đến 6.5+'],
] as const;

function Sticker({ index }: { index: number }) {
  return <svg viewBox="0 0 120 120" stroke="#171821" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" className={s.sticker}>
    {index === 0 && <g transform="rotate(-14 60 60)">
      <path fill="#2160e8" d="M7 25Q39 17 59 35Q78 18 113 25V94Q77 87 63 103H55Q42 89 7 94Z"/>
      <path fill="white" d="M13 18Q40 14 59 29Q80 13 107 18V85Q81 81 59 97Q40 81 13 85Z"/>
      <path d="M59 29V96M23 35Q38 34 49 42M23 48Q38 47 49 55M23 61Q31 61 39 64M71 71Q82 65 96 65" fill="none"/>
      <path d="M85 28Q87 42 99 44Q88 47 85 59Q81 48 71 44Q82 41 85 28Z" fill="#ffabce"/>
    </g>}
    {index === 1 && <g transform="rotate(14 60 60)">
      <path d="M59 91V106M39 108H82M59 7V16M59 80V92 M60 10C116 10 116 89 60 89" fill="none" strokeWidth="5"/>
      <circle cx="58" cy="49" r="33" fill="#73e3fa"/>
      <path d="M27 38Q34 17 57 16L52 26L41 27L42 35L54 48L55 56L69 58L59 71L58 81L50 77L46 63L38 53V46ZM82 27L71 36L76 42L68 50L76 56L81 70Q98 49 82 27Z" fill="#7ee29b"/>
      <path d="M34 106H84L90 113H27Z" fill="#ffcc27"/>
    </g>}
    {index === 2 && <g transform="rotate(12 60 60)">
      <path d="M16 76V54C16 -2 104 -2 104 54V76H94V54C94 10 26 10 26 54V76Z" fill="#2554da"/>
      <path d="M21 57H32V95H21Q5 95 5 76Q5 57 21 57ZM99 57H88V95H99Q115 95 115 76Q115 57 99 57Z" fill="#ffd725"/>
      <rect x="22" y="51" width="19" height="50" rx="8" fill="#ff996c"/>
      <rect x="79" y="51" width="19" height="50" rx="8" fill="#ff996c"/>
      <path d="M52 96H69Q98 96 101 79" fill="none"/>
      <rect x="48" y="90" width="20" height="12" rx="6" fill="#fff"/>
    </g>}
  </svg>;
}

export default function Programs() {
  return <section id="khoa-hoc" className={s.programs} aria-label="Các chương trình tại ZLAB">
    {tracks.map(([key, title, subtitle], index) =>
      <Link href={`/schedule/puzzle?category=${key}`} key={key}>
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
          <span>Xem lịch học <ArrowUpRight size={17}/></span>
        </div>
        <Sticker index={index}/>
        {index !== 2 && <svg viewBox="0 0 72 130" className={s.tab} aria-hidden="true">
          <path d="M5 0V21C5 42 19 29 33 29C75 29 75 101 33 101C19 101 5 88 5 109V130" stroke="white" strokeWidth="9" fill="currentColor"/>
          <path d="M-3 0H1V26L8 36V93L1 104V130H-3Z" fill="currentColor"/>
        </svg>}
      </Link>)}
  </section>;
}
