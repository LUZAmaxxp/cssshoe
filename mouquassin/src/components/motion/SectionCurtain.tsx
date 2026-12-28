"use client";

import type { ReactNode } from "react";

export function SectionCurtainPinned({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className ? `lz-pin ${className}` : "lz-pin"}>{children}</div>;
}

export function SectionCurtainOver({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className ? `lz-over ${className}` : "lz-over"}>{children}</div>;
}

export const SectionCurtain = {
  Pinned: SectionCurtainPinned,
  Over: SectionCurtainOver,
};
