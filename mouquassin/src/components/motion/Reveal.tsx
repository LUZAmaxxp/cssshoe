"use client";

import { motion, useReducedMotion } from "framer-motion";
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
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={reduce ? { duration: 0 } : { duration: durations.reveal, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}
