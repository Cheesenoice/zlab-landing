import type { ReactNode } from 'react';

export function StatStrip({ stats }: { stats: { label: string; value: ReactNode; detail?: string }[] }) {
  return (
    <dl className="portal-stat-strip">
      {stats.map(({ label, value, detail }) => (
        <div key={label}>
          <dt>{label}</dt><dd>{value}</dd>{detail && <dd className="portal-stat-detail">{detail}</dd>}
        </div>
      ))}
    </dl>
  );
}
