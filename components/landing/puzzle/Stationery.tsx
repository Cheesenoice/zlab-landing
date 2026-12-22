import type { ReactNode } from 'react';

function Sticker({ className, outline, color, children }: {
  className: string; outline: string; color: string; children: ReactNode;
}) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 100 100"
      fill={color} stroke="#171723" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
      <path d={outline} stroke="white" strokeWidth="11" />
      <path d={outline} />
      {children}
    </svg>
  );
}

export function ChatSticker({ className }: { className: string }) {
  return <Sticker className={className} color="#87ead3"
    outline="M29 73C-7 57 5 11 51 11C107 11 107 78 52 78L23 91Z">
    <path d="M37 36v8m19-3 8-4m-8 4 8 3" strokeWidth="5" />
    <path d="M36 53Q50 70 64 53" fill="none" />
    <path d="M24 49h6m39 0h6" stroke="#ff89ac" strokeWidth="5" />
  </Sticker>;
}

export function Medal({ className }: { className: string }) {
  return <Sticker className={className} color="#ffdb45"
    outline="M22 56A32 32 0 1 1 78 56L91 85L73 81L64 94L50 69L36 94L27 81L9 85Z">
    <path fill="#ff879e" d="M22 56L9 85L27 81L36 94L50 69L64 94L73 81L91 85L78 56Z" />
    <circle cx="50" cy="40" r="32" />
    <path fill="#fff6bd" d="M50 18L57 32L72 34L61 45L64 60L50 53L36 60L39 45L28 34L43 32Z" />
  </Sticker>;
}

export function Heart({ className }: { className: string }) {
  return <Sticker className={className} color="#ff95ae"
    outline="M50 89C-27 43 20-14 50 29C82-14 125 44 50 89Z">
    <path d="M40 43v6m20-6v6" strokeWidth="5" />
    <path d="M41 57q9 12 18 0" fill="none" />
    <path d="M19 39q0-10 10-13" stroke="white" strokeWidth="5" fill="none"/>
  </Sticker>;
}

export function TimerSticker({ className }: { className: string }) {
  return <Sticker className={className} color="#ffb780"
    outline="M43 22V17H36V7H64V17H57V22L70 27L77 18L87 27L80 35A36 36 0 1 1 43 22Z">
    <circle cx="50" cy="57" r="27" fill="#fffef8" />
    <path d="M50 37V57L64 49" fill="none" strokeWidth="4" />
    <circle cx="50" cy="57" r="4" fill="#ff748e" />
    <path d="M30 57h3m34 0h3M50 74v3" />
  </Sticker>;
}

