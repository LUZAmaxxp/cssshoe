import type { HTMLAttributes } from "react";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  shape?: "text" | "media";
  width?: string;
  label?: string;
}

export function Skeleton({
  shape = "text",
  width,
  label,
  className,
  style,
  ...props
}: SkeletonProps) {
  const shapeClass =
    shape === "media"
      ? "aspect-[4/5] w-full rounded-none"
      : "h-3 w-full rounded-sm";
  return (
    <div
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "status" : undefined}
      className={[
        "bg-muted motion-safe:animate-pulse motion-reduce:animate-none",
        shapeClass,
        className || "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ width, ...style }}
      {...props}
    />
  );
}
