"use client";

import { m, useReducedMotion } from "motion/react";
import { durations, EASE } from "@/lib/motion";
import type { ReactNode } from "react";

export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <m.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={reduce ? { duration: 0 } : { duration: durations.reveal, ease: EASE, delay }}
    >
      {children}
    </m.div>
  );
}
