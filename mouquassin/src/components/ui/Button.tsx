"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "default" | "commit" | "outline" | "quiet";
export type ButtonSize = "lg" | "md";

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  loading?: boolean;
  className?: string;
  children: ReactNode;
};

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps | "children"> & {
    href?: undefined;
  };

type ButtonAsLink = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps | "children"> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

function classes({
  variant = "default",
  size = "lg",
  block,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 border text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40";
  const sizes = {
    lg: "min-h-[52px] px-6 py-3",
    md: "min-h-12 px-5 py-2.5",
  }[size];
  const variants = {
    default:
      "border-transparent bg-ink text-surface hover:bg-brass-dark hover:text-cream disabled:hover:bg-ink disabled:hover:text-surface",
    commit:
      "border-transparent bg-burgundy text-cream hover:bg-ink hover:text-surface disabled:hover:bg-burgundy disabled:hover:text-cream",
    outline:
      "border-ink/30 bg-transparent text-ink hover:border-ink hover:bg-ink/10 disabled:hover:bg-transparent",
    quiet:
      "min-h-11 border-transparent bg-transparent px-0 py-2 text-ink underline decoration-border underline-offset-4 tracking-[0.12em] hover:text-brass-ink hover:decoration-brass disabled:hover:text-ink",
  }[variant];
  return [base, sizes, variants, block ? "w-full" : "", className || ""]
    .filter(Boolean)
    .join(" ");
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-3.5 w-3.5 animate-spin rounded-full border border-current border-t-transparent"
    />
  );
}

export function Button(props: ButtonProps) {
  const {
    variant = "default",
    size = "lg",
    block,
    loading,
    className,
    children,
    ...rest
  } = props as ButtonProps & { href?: string; loading?: boolean };

  const content = (
    <>
      {loading && <Spinner />}
      <span>{children}</span>
    </>
  );

  if ("href" in props && typeof props.href === "string") {
    const { href, ...anchorProps } = rest as AnchorHTMLAttributes<HTMLAnchorElement> & {
      href: string;
    };
    const isDisabled =
      Boolean((anchorProps as { "aria-disabled"?: boolean | "true" | "false" })["aria-disabled"]) ||
      loading;
    return (
      <Link
        href={href}
        className={classes({ variant, size, block, className })}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        tabIndex={isDisabled ? -1 : anchorProps.tabIndex}
        {...anchorProps}
        onClick={(e) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          anchorProps.onClick?.(e);
        }}
      >
        {content}
      </Link>
    );
  }

  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  const isDisabled = Boolean(buttonProps.disabled) || Boolean(loading);
  return (
    <button
      type={buttonProps.type ?? "button"}
      className={classes({
        variant,
        size,
        block,
        className,
      })}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...buttonProps}
    >
      {content}
    </button>
  );
}
