"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type IconName =
  | "heart"
  | "star"
  | "chevron"
  | "close"
  | "minus"
  | "plus"
  | "check"
  | "shield";

type IconButtonVariant = "default" | "chip" | "inverse";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  icon: IconName;
  variant?: IconButtonVariant;
  pressed?: boolean;
  iconFill?: boolean;
  iconClassName?: string;
  children?: ReactNode;
}

function Icon({ name, fill, className }: { name: IconName; fill?: boolean; className?: string }) {
  const common = {
    className: className || "h-5 w-5",
    viewBox: "0 0 24 24",
    fill: fill ? "currentColor" : "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "heart":
      return (
        <svg {...common}>
          <path d="M12 21s-6.7-4.35-9.33-7.02A5.5 5.5 0 0 1 10.45 6.2L12 7.76l1.55-1.56a5.5 5.5 0 0 1 7.78 7.78C18.7 16.65 12 21 12 21Z" />
        </svg>
      );
    case "star":
      return (
        <svg {...common}>
          <path d="m12 3.75 2.56 5.19 5.72.83-4.14 4.04.98 5.69L12 16.81 6.88 19.5l.98-5.69-4.14-4.04 5.72-.83L12 3.75Z" />
        </svg>
      );
    case "chevron":
      return (
        <svg {...common} fill="none">
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "close":
      return (
        <svg {...common} fill="none">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );
    case "minus":
      return (
        <svg {...common} fill="none">
          <path d="M5 12h14" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common} fill="none">
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "check":
      return (
        <svg {...common} fill="none">
          <path d="m5 12 4.5 4.5L19 7" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common} fill="none">
          <path d="M12 3 20 6v5c0 5.25-3.4 8.44-8 10-4.6-1.56-8-4.75-8-10V6l8-3Z" />
          <path d="m9 12 2 2 4-5" />
        </svg>
      );
  }
}

export function IconButton({
  label,
  icon,
  variant = "default",
  pressed,
  disabled,
  iconFill,
  iconClassName,
  className,
  type = "button",
  children,
  ...props
}: IconButtonProps) {
  const variantClass = {
    default:
      "border-transparent bg-transparent text-charcoal hover:bg-charcoal/5",
    chip:
      "border-border bg-white/90 text-charcoal shadow-sm hover:bg-white",
    inverse:
      "border-white/25 bg-black/20 text-cream hover:bg-black/35",
  }[variant];

  return (
    <button
      type={type}
      aria-label={label}
      aria-pressed={typeof pressed === "boolean" ? pressed : undefined}
      disabled={disabled}
      className={[
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-40",
        variantClass,
        className || "",
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <Icon name={icon} fill={iconFill ?? pressed} className={iconClassName} />
      {children}
    </button>
  );
}
