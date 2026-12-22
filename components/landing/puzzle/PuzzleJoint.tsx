import { useId } from 'react';

// The paper and the white gutter follow the exact same curve.
const edge = 'M0 0 C0 18 12 10 23 10 C56 10 56 62 23 62 C12 62 0 54 0 72';

export default function PuzzleJoint({ className }: { className: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 50 72" className={className} aria-hidden="true">
      {/* Clip only the gutter so the solid fill overlaps the panel without a shared antialiased edge. */}
      <clipPath id={clip}><rect x="-1" y="-40" width="100" height="160" /></clipPath>
      <path clipPath={`url(#${clip})`} d={edge} fill="none" stroke="white" strokeWidth="var(--joint-stroke, 20px)" vectorEffect="non-scaling-stroke" />
      <path d={edge + ' H-5 V0 Z'} fill="currentColor" />
    </svg>
  );
}
