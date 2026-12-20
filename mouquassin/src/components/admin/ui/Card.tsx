import type { CSSProperties, ReactNode } from "react";

interface CardProps {
  variant?: "default" | "ink";
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Card({
  variant = "default",
  className = "",
  style,
  children,
}: CardProps) {
  const variantClass =
    variant === "ink" ? "bg-charcoal text-cream" : "bg-admin-card text-charcoal";
  return (
    <div
      className={`rounded-admin-card shadow-admin ${variantClass} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
