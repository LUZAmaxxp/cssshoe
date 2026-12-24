"use client";

import { useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { useLocale } from "@/i18n/context";
import { formatNumber, formatOneDecimal, type ReviewStats } from "@/lib/review-utils";
import { Stars } from "./Stars";
import { useReviewFilters } from "./ReviewFiltersContext";

export function ReviewSummary({ stats }: { stats: ReviewStats }) {
  const { t, locale } = useLocale();
  const { rating, setRating } = useReviewFilters();
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const visible = inView || reduce;

  if (stats.count < 1) return null;

  const averageLabel = formatOneDecimal(stats.average, locale);
  const countLabel = formatNumber(stats.count, locale);
  const starsAria = t("product.reviewsStarsAria").replace("{rating}", averageLabel);

  return (
    <div ref={ref}>
      <div className="flex items-center gap-5 lg:block">
        <div className="shrink-0">
          <p
            className="font-heading text-6xl leading-none text-charcoal lg:text-7xl"
            aria-hidden="true"
          >
            {averageLabel}
          </p>
          <span className="sr-only">{starsAria}</span>
          <Stars rating={stats.average} size={18} className="mt-3" />
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            {t("product.reviewsBasedOn").replace("{count}", countLabel)}
          </p>
        </div>

        <div className="min-w-0 flex-1 space-y-1 lg:mt-5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = stats.distribution[String(star) as "1" | "2" | "3" | "4" | "5"] ?? 0;
            const pct = stats.count > 0 ? (count / stats.count) * 100 : 0;
            const active = rating === star;
            const ariaLabel = t("product.reviewsBarAria")
              .replace("{rating}", formatNumber(star, locale))
              .replace("{count}", formatNumber(count, locale));
            return (
              <button
                key={star}
                type="button"
                aria-pressed={active}
                aria-label={ariaLabel}
                onClick={() => setRating(active ? undefined : star)}
                className={`grid min-h-11 w-full grid-cols-[1.25rem_1fr_2rem] items-center gap-2 rounded-sm px-1 text-start transition-colors focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 ${
                  active ? "bg-brass/15" : "hover:bg-charcoal/[0.035]"
                }`}
              >
                <span className="text-xs tabular-nums text-charcoal" aria-hidden="true">
                  {formatNumber(star, locale)}
                </span>
                <span
                  className="relative block h-1.5 overflow-hidden bg-border/70"
                  aria-hidden="true"
                >
                  <span
                    className={`absolute inset-y-0 start-0 block bg-brass ${
                      reduce
                        ? ""
                        : "transition-[width] duration-[750ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]"
                    }`}
                    style={{ width: visible ? `${pct}%` : "0%" }}
                  />
                </span>
                <span
                  className="text-end text-xs tabular-nums text-muted-foreground"
                  aria-hidden="true"
                >
                  {formatNumber(count, locale)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
