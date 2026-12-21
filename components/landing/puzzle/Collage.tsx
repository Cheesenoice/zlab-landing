import s from './puzzle.module.css';

export function Piece({ className }: { className?: string }) {
  const outline = 'M21 22 Q21 17 26 17H47C52 17 51 14 49 11C38 -12 85 -12 75 11C73 15 72 17 77 17H99Q104 17 104 22V45C104 49 102 50 97 47C75 34 74 82 97 70Q104 66 104 72V95Q104 100 99 100H77Q71 100 75 107C85 130 39 129 49 107Q53 100 47 100H26Q21 100 21 95V73Q21 66 14 70C-8 82 -8 36 14 47Q21 51 21 45Z';
  return <svg aria-hidden="true" className={className} viewBox="-7 -12 123 147" strokeLinejoin="round" fill="#ffaacc">
    <path d={outline} stroke="white" strokeWidth="12"/>
    <path d={outline} stroke="#171723" strokeWidth="2.6"/>
    <g fill="#171723"><ellipse cx="49" cy="51" rx="3.4" ry="7"/><ellipse cx="68" cy="51" rx="3.4" ry="7"/></g>
    <path d="M42 64 Q58 85 76 64 M39 65 l5 -4 M74 61 l5 4" fill="none" stroke="#171723" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}

export function Spark({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 100 100" fill="#ffdb16" strokeLinejoin="round" aria-hidden="true">
    <path d="M50 6Q55 45 94 50Q55 55 50 94Q45 55 6 50Q45 45 50 6Z" stroke="white" strokeWidth="11"/>
    <path d="M50 6Q55 45 94 50Q55 55 50 94Q45 55 6 50Q45 45 50 6Z" stroke="#191921" strokeWidth="3.5"/>
  </svg>;
}

export default function Collage() {
  return <div className={s.collage} aria-hidden="true">
    <div className={s.left}>
      <svg className={s.trailLeft} viewBox="0 0 315 245" fill="none" stroke="#161b2d" strokeWidth="2.5" strokeLinecap="round">
        <path d="M109 -40C-47 108 38 184 82 136C129 81 23 108 32 182C38 231 121 228 182 205"/>
      </svg>
      <svg viewBox="0 0 320 340" className={s.portrait}>
        <defs>
          <path id="puzzle-mint" d="M151 70C210 16 311 69 286 151C373 212 290 309 225 294C183 372 58 338 64 265C-28 248 -4 124 60 130C57 78 107 46 151 70Z"/>
          <clipPath id="puzzle-leftCut">
            <use href="#puzzle-mint"/>
            <path d="M12 0H280V179H12Z"/>
          </clipPath>
        </defs>
        <use href="#puzzle-mint" fill="#8be1b3"/>
        <image href="/assets/puzzle/friends.webp" x="24" y="0" width="560" height="373.33" clipPath="url(#puzzle-leftCut)"/>
        <path d="M57 53L37 34M75 37L62 12M46 76L21 70" fill="none" stroke="#171822" strokeWidth="4.5" strokeLinecap="round"/>
      </svg>
      <div className={s.bubble}>
        <svg viewBox="0 0 146 92"><path d="M55 70L29 87L31 66C-17 45 8 4 72 4C157 4 166 75 55 70Z" stroke="#151725" fill="#fff" strokeWidth="2.6" strokeLinejoin="round"/></svg>
        Hello!
      </div>
      <div className={s.note}>
        <span>You got<br/>this!</span>
        <svg viewBox="0 0 82 15"><path d="M3 12Q37 1 78 6" stroke="currentColor" fill="none" strokeWidth="3" strokeLinecap="round"/></svg>
      </div>
    </div>
    <div className={s.right}>
      <svg className={s.trailRight} viewBox="0 0 324 236" fill="none" stroke="#161b2d" strokeWidth="2.5" strokeLinecap="round">
        <path d="M62 62C120 -12 242 -12 235 58C231 104 171 103 190 57C220 -19 377 98 278 220L254 250"/>
      </svg>
      <Piece className={s.piece}/>
      <svg viewBox="0 0 320 352" className={s.portrait}>
        <defs>
          <path id="puzzle-peach" d="M89 100C81 34 164 35 180 72C218 24 288 76 269 123C334 116 339 207 295 217C340 261 281 324 239 301C221 364 150 363 130 322C78 367 26 308 44 266C-13 253 -13 179 31 166C4 119 52 75 89 100Z"/>
          <clipPath id="puzzle-rightCut">
            <use href="#puzzle-peach"/>
            <path d="M45 0H300V166H45Z"/>
          </clipPath>
        </defs>
        <use href="#puzzle-peach" fill="#ffb884"/>
        <image href="/assets/puzzle/friends.webp" x="-285" y="3" width="605" height="403.33" clipPath="url(#puzzle-rightCut)"/>
        <path d="M165 54l-17-19M155 69l-27-7M154 86l-21 4" fill="none" stroke="#171822" strokeWidth="4.5" strokeLinecap="round"/>
      </svg>
      <Spark className={s.star}/>
    </div>
  </div>;
}
