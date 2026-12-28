"use client";

import { m, useReducedMotion } from "motion/react";
import { durations, EASE } from "@/lib/motion";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/store-config";

interface FreeDeliveryProgressProps {
  subtotal: number;
  threshold?: number;
  className?: string;
  labels: {
    remaining: (amount: number) => string;
    unlocked: string;
  };
}

export function getFreeDeliveryState(subtotal: number, threshold = FREE_DELIVERY_THRESHOLD) {
  const remaining = Math.max(0, threshold - subtotal);
  const progress = threshold <= 0 ? 1 : Math.min(1, Math.max(0, subtotal / threshold));
  return { remaining, progress, unlocked: remaining === 0 };
}

export function FreeDeliveryProgress({
  subtotal,
  threshold = FREE_DELIVERY_THRESHOLD,
  className = "",
  labels,
}: FreeDeliveryProgressProps) {
  const reduce = useReducedMotion() ?? false;
  const { remaining, progress, unlocked } = getFreeDeliveryState(subtotal, threshold);

  if (threshold <= 0) return null;

  return (
    <div className={className}>
      <p
        className={`text-[11px] ${unlocked ? "text-charcoal" : "text-muted-foreground"}`}
        aria-live="polite"
      >
        {unlocked ? labels.unlocked : labels.remaining(remaining)}
      </p>
      <div className="mt-2 h-[3px] w-full bg-[#e6dfd3]" aria-hidden="true">
        <m.div
          className={`h-full ${unlocked ? "bg-charcoal" : "bg-brass"}`}
          initial={false}
          animate={{ width: `${progress * 100}%` }}
          transition={reduce ? { duration: 0 } : { duration: durations.progress, ease: EASE }}
        />
      </div>
    </div>
  );
}
