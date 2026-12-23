"use client";

import { m, useReducedMotion } from "motion/react";
import { durations, EASE } from "@/lib/motion";

export function DrawCheck({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion() ?? false;

  return (
    <svg viewBox="0 0 72 72" className={className} aria-hidden="true" fill="none">
      <m.circle
        cx="36"
        cy="36"
        r="28"
        stroke="#d8d0c4"
        strokeWidth="1.5"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: durations.draw, ease: EASE }}
      />
      <m.path
        d="M22 36.5 32 46l18-20"
        stroke="#c9a876"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: EASE, delay: reduce ? 0 : 0.45 }}
      />
    </svg>
  );
}
