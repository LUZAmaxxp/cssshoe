import { Star } from "lucide-react";

interface StarsProps {
  rating: number;
  size?: number;
  className?: string;
  ariaLabel?: string;
}

/** Brass stars, optionally filled fractionally for an average. */
export function Stars({ rating, size = 16, className = "", ariaLabel }: StarsProps) {
  const safe = Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0;
  const fillPercent = (safe / 5) * 100;

  return (
    <span
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={`relative inline-flex w-fit shrink-0 ${className}`}
      dir="ltr"
    >
      <span className="flex gap-0.5 text-brass/35">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} size={size} strokeWidth={1.5} aria-hidden="true" />
        ))}
      </span>
      <span
        className="pointer-events-none absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden text-brass"
        style={{ width: `${fillPercent}%` }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <Star
            key={i}
            size={size}
            strokeWidth={1.5}
            fill="currentColor"
            aria-hidden="true"
            className="shrink-0"
          />
        ))}
      </span>
    </span>
  );
}
