import type { ReactNode } from 'react';

export function PageHeader({ title, description, context, action }: {
  title: string;
  description?: string;
  context?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="portal-page-header">
      <div>
        {context && <div className="portal-page-context">{context}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="portal-header-action">{action}</div>}
    </header>
  );
}
