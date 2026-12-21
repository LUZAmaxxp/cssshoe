import type { CSSProperties, ReactNode } from "react";

interface CardProps {
  variant?: "default" | "ink" | "glass";
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Card({ variant = "default", className = "", style, children }: CardProps) {
  const variantClass =
    variant === "ink"
      ? "bg-charcoal text-cream shadow-admin"
      : variant === "glass"
        ? "glass text-charcoal"
        : "bg-admin-card text-charcoal shadow-admin";
  return (
    <div className={`rounded-admin-card ${variantClass} ${className}`} style={style}>
      {children}
    </div>
  );
}
