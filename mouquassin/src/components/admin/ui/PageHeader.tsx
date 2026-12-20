import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Stagger delay in ms for the `.admin-arc` entrance. */
  delay?: number;
}

export function PageHeader({ title, subtitle, action, delay = 0 }: PageHeaderProps) {
  return (
    <div
      className="admin-arc flex flex-wrap items-end justify-between gap-4 mb-8"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="min-w-0">
        <h1 className="font-heading text-4xl md:text-5xl text-charcoal">{title}</h1>
        {subtitle && <p className="admin-late text-sm text-admin-muted mt-2">{subtitle}</p>}
      </div>
      {action && <div className="admin-late shrink-0">{action}</div>}
    </div>
  );
}
