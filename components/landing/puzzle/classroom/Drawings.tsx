import { Piece } from '../Collage';
import s from './classroom.module.css';

const stops = [
  [88, 311, -9, '#fffdf7'],
  [248, 332, 8, '#ffea85'],
  [460, 277, -12, '#d7c6ff'],
  [304, 196, 9, '#ffc9a7'],
  [136, 152, -10, '#99ebd8'],
  [392, 101, 6, '#ffea85'],
] as const;

function Daisy({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} strokeWidth="2.4">
    <path fill="white" d="M-6-8C-8-25 12-23 8-7C24-15 26 7 10 6C22 20 0 26 0 10C-9 25-23 9-9 4C-26 2-20-16-6-8Z" />
    <circle r="6" fill="#ffda17" />
  </g>;
}

export function Trail({ position }: { position: number }) {
  const [x, y] = stops[position];
  return (
    <div className={s.scenery} aria-hidden="true">
      <div className={s.map}>
        <svg viewBox="0 0 560 400" fill="none" stroke="#171b2a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {/* Two hills extend past the viewBox to fill taller tablet layouts. */}
          <path fill="#9de9df" stroke="none" d="M-180 238Q-46 76 170 229Q308 325 469 150Q608 8 730 165V600H-180Z" />
          <path fill="#c5efae" stroke="none" d="M-180 425Q24 272 201 262Q420 248 731 373V600H-180Z" />
          <path fill="#fff" stroke="none" d="M93 81C78 81 83 59 102 59C100 33 138 26 146 54C165 40 175 56 173 65C196 63 199 81 182 81ZM425 193C413 192 422 174 436 174C442 145 475 152 477 169C490 157 505 168 502 178C521 177 524 193 511 193Z" />
          <g transform="translate(63 69) rotate(-12)">
            {Array.from({ length: 10 }, (_, i) => <path key={i} d="M0-38V-46" transform={`rotate(${i * 36})`} />)}
            <circle r="29" fill="#ffdf34" />
            <path d="M-8-8v7M8-8v7M-10 6q10 13 20 0" strokeWidth="3.5" />
          </g>
          <path d="M90 311C156 291 185 341 248 332S400 355 460 277S362 209 304 196S101 223 136 152S289 78 392 101"
            stroke="#405784" strokeWidth="4.5" strokeDasharray="4 12" />
          <path d="M39 183l-6-10m12 10 5-14M511 335l-6-11m12 11 6-15M331 291l-4-8m10 9 4-11M156 369l-6-8m11 9 6-13" stroke="#42856e" />
          <Daisy x={39} y={362} scale={0.72} />
          <Daisy x={189} y={256} />
          <Daisy x={374} y={364} scale={0.62} />
          <Daisy x={503} y={226} scale={0.75} />
          <g transform="translate(247 131) rotate(9)">
            <path d="M-15 0Q-2-1 0-20Q3-1 15 0Q3 3 0 20Q-2 2-15 0Z" fill="#ffda17" strokeWidth="2.3" />
          </g>
          <text x="20" y="228" transform="rotate(-13 20 228)" className={s.start}>Start!</text>
          <path d="M33 249q-7 24 16 27m-12-10 13 10-14 7" strokeWidth="2.6" />
          {stops.map(([cx, cy, angle, fill], i) => (
            <g key={i} transform={`translate(${cx} ${cy}) rotate(${angle})`}>
              <rect x="-45" y="-21" width="90" height="64" rx="20" fill="#253456" opacity=".14" stroke="none" />
              <rect x="-45" y="-28" width="90" height="64" rx="20" fill={fill} />
              <rect x="-45" y="-28" width="90" height="64" rx="20" fill="black" opacity=".14" />
              <rect x="-45" y="-30" width="90" height="56" rx="19" fill={fill} />
              {i < position ? <path d="M-12 0l8 8L13-10" strokeWidth="5" /> :
                <text className={s.digit} y="8" textAnchor="middle">{i || ''}</text>}
            </g>
          ))}
          <g transform="translate(454 119) rotate(12)">
            <path d="M0 0V-88" strokeWidth="5" />
            <path d="M0-84C25-99 40-72 65-89V-47C39-30 25-58 0-42Z" fill="white" />
            <path fill="#171b2a" stroke="none" d="M0-84Q7-89 16-88V-67L0-63ZM16-67l16 4v21l-16-4ZM32-84l16 1v21l-16-1ZM48-62l17-6v21q-9 6-17 6Z" />
            <circle cy="-89" r="5" fill="#ffda17" />
          </g>
        </svg>
        <div className={s.token} style={{ left: x / 560 * 100 + '%', top: y / 400 * 100 + '%' }}>
          <Piece className={s.mascot} />
        </div>
      </div>
    </div>
  );
}

export function ChalkTray() {
  return <svg className={s.tray} viewBox="0 0 192 46" aria-hidden="true" stroke="#142322" strokeWidth="2.4" strokeLinejoin="round">
    <rect x="8" y="33" width="48" height="12" rx="3" fill="#fefdf5" />
    <rect x="31" y="21" width="54" height="12" rx="3" fill="#ffb6db" />
    <path d="M40 23l-1 8M16 35v8" strokeOpacity=".2" />
    <rect x="98" y="12" width="86" height="33" rx="5" fill="#7199fe" />
    <rect x="98" y="26" width="86" height="19" rx="3" fill="#51606e" />
    <path d="M111 19h52" stroke="#c2e6ff" strokeLinecap="round" />
  </svg>;
}

export function Clip() {
  return <svg className={s.clip} aria-hidden="true" viewBox="0 0 50 107" fill="none" strokeLinecap="round">
    {['#12192b', '#6e92ff', '#d1deff'].map((stroke, i) => (
      <path key={stroke} stroke={stroke} strokeWidth={[10, 6, 1.5][i]}
        d="M7 42V23C7 0 42 0 42 23V83C42 105 13 105 13 84V31C13 17 31 17 31 31V76" />
    ))}
  </svg>;
}

export function Pushpin({ className = s.pin }: { className?: string }) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 61 68" fill="#ff949d" stroke="#1b1c2b" strokeWidth="3" strokeLinejoin="round">
    <path d="M25 41L8 61" strokeWidth="5" />
    <ellipse cx="26" cy="39" rx="23" ry="10" transform="rotate(36 26 39)" fill="#f9697d" />
    <path d="M11 26Q25 30 34 11L53 26Q35 37 42 52Q20 49 11 26Z" />
    <ellipse cx="42" cy="18" rx="19" ry="10" transform="rotate(36 42 18)" fill="#ff7189" />
    <path d="M32 11Q35 9 44 15" fill="none" stroke="white" strokeLinecap="round" />
  </svg>;
}

export function Pencil() {
  return <svg className={s.pencil} aria-hidden="true" viewBox="0 0 77 200" stroke="#171b2a" strokeWidth="3.5" strokeLinejoin="round">
    <g transform="translate(56 4) rotate(13)">
      <path fill="#ffb6db" d="M-14 25V12Q-14 0-3 0H3Q14 0 14 12V25Z" />
      <path fill="#ffdf34" d="M-14 25H14V153H-14Z" />
      <path fill="#ffb739" d="M3 25H14V153H3Z" />
      <rect x="-16" y="21" width="32" height="16" rx="3" fill="#adcdff" />
      <path fill="#ffe1b1" d="M-14 153Q-10 146-6 153Q0 145 5 153Q10 147 14 153L0 187Z" />
      <path fill="#171b2a" d="M-5 175H5L0 187Z" />
      <path d="M-7 48V95" stroke="#fff69a" strokeLinecap="round" />
    </g>
  </svg>;
}
