"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface ChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onToggle"> {
  variant?: "default" | "tag";
  pressed?: boolean;
  removable?: boolean;
  count?: number;
  children: ReactNode;
  onToggle?: (next: boolean) => void;
}

export function Chip({
  variant = "default",
  pressed = false,
  removable = false,
  count,
  children,
  onToggle,
  className,
  disabled,
  onClick,
  type = "button",
  ...props
}: ChipProps) {
  const base =
    "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-xs transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-40";
  const styles = pressed
    ? variant === "tag"
      ? "border-brass bg-brass/15 text-brass-dark"
      : "border-charcoal bg-charcoal text-cream"
    : "border-border bg-transparent text-charcoal hover:border-charcoal/40 hover:bg-white/50";

  const label =
    typeof children === "string" && removable
      ? `Remove ${children}`
      : props["aria-label"];

  return (
    <button
      type={type}
      aria-pressed={removable ? undefined : pressed}
      aria-label={label}
      disabled={disabled}
      className={[base, styles, className || ""].filter(Boolean).join(" ")}
      onClick={(e) => {
        onToggle?.(!pressed);
        onClick?.(e);
      }}
      {...props}
    >
      <span>{children}</span>
      {typeof count === "number" && (
        <span className={pressed && variant !== "tag" ? "text-cream/70" : "text-muted-foreground"}>
          {count}
        </span>
      )}
      {removable && (
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
