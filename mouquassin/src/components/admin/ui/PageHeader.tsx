import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
  delay?: number;
}

export function PageHeader({ title, subtitle, eyebrow, action, delay = 0 }: PageHeaderProps) {
  return (
    <div
      className="admin-arc mb-8 flex flex-wrap items-end justify-between gap-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-sm text-admin-muted">{eyebrow}</p>}
        <h1 className="font-heading text-4xl text-charcoal md:text-5xl">{title}</h1>
        {subtitle && <p className="admin-late mt-2 text-sm text-admin-muted">{subtitle}</p>}
      </div>
      {action && <div className="admin-late shrink-0">{action}</div>}
    </div>
  );
}
