// The paper and the white gutter follow the exact same curve.
const edge = 'M0 0 C0 18 12 10 23 10 C56 10 56 62 23 62 C12 62 0 54 0 72';

export default function PuzzleJoint({ className }: { className: string }) {
  return (
    <svg style={{ clipPath: 'inset(-50% -50% -50% -1px)' }} viewBox="0 0 50 72" className={className} aria-hidden="true">
      <path d={edge} fill="none" stroke="white" strokeWidth="var(--joint-stroke, 20px)" vectorEffect="non-scaling-stroke" />
      <path d={edge + ' H-5 V0 Z'} fill="currentColor" />
    </svg>
  );
}
