"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";

interface HeartButtonProps {
  liked: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
  size?: "md" | "lg";
}

export function HeartButton({ liked, onToggle, label, className = "", size = "lg" }: HeartButtonProps) {
  const reduce = useReducedMotion() ?? false;
  const box = size === "lg" ? "h-[52px] w-[52px]" : "h-11 w-11";

  return (
    <motion.button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={liked}
      className={`relative inline-flex ${box} shrink-0 items-center justify-center border transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 ${
        liked
          ? "border-burgundy/40 bg-burgundy/[0.05] text-burgundy"
          : "border-charcoal text-charcoal hover:bg-charcoal hover:text-cream"
      } ${className}`}
      whileTap={reduce ? undefined : { scale: 0.96 }}
    >
      <motion.span
        animate={reduce ? undefined : liked ? { scale: [1, 1.25, 1] } : { scale: 1 }}
        transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        className="relative inline-flex"
      >
        <Heart className={`h-5 w-5 ${liked ? "fill-current" : ""}`} />
      </motion.span>
      {liked && !reduce && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border border-burgundy/30"
          initial={{ opacity: 0.6, scale: 1 }}
          animate={{ opacity: 0, scale: 1.35 }}
          transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
        />
      )}
    </motion.button>
  );
}
