"use client";

import { motion, useReducedMotion } from "framer-motion";
import { EASE, durations } from "@/lib/motion";

interface AddToBagButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isAdded: boolean;
  idleLabel: string;
  addedLabel: string;
  className?: string;
}

export function AddToBagButton({
  onClick,
  disabled,
  isAdded,
  idleLabel,
  addedLabel,
  className = "",
}: AddToBagButtonProps) {
  const reduce = useReducedMotion() ?? false;
  const label = isAdded ? addedLabel : idleLabel;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-live="polite"
      className={`relative overflow-hidden bg-charcoal text-cream text-[11px] tracking-[0.2em] uppercase h-[52px] px-6 transition-colors duration-300 hover:bg-brass-dark disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-charcoal ${className}`}
    >
      <span className="sr-only" aria-live="polite">{isAdded ? addedLabel : ""}</span>
      <motion.span
        key={label}
        initial={reduce ? false : { y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reduce ? undefined : { y: -10, opacity: 0 }}
        transition={{ duration: durations.feedback, ease: EASE }}
        className="flex items-center justify-center gap-2"
      >
        {label}
      </motion.span>
    </button>
  );
}
