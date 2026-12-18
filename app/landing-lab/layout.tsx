import type { ReactNode } from 'react';
import './landing-lab.css';

export default function LandingLabLayout({ children }: { children: ReactNode }) {
  return <div className="ll-root">{children}</div>;
}
