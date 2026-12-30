"use client";

import { useLocale } from "@/i18n/context";
import { formatNumber } from "@/lib/review-utils";
import { useReviewFilters } from "./ReviewFiltersContext";

export function TagChips({ tags }: { tags: Record<string, number> }) {
  const { t, locale } = useLocale();
  const { tag: activeTag, setTag } = useReviewFilters();
  const entries = Object.entries(tags).filter(([, count]) => count >= 2);
  if (entries.length === 0) return null;

  return (
    <div className="mt-6 min-w-0">
      <p className="text-[11px] uppercase tracking-[0.16em] text-brass-ink">
        {t("product.reviewsCustomersMention")}
      </p>
      <div
        role="group"
        aria-label={t("product.reviewsCustomersMention")}
        className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] lg:flex-wrap lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {entries.map(([key, count]) => {
          const active = activeTag === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setTag(active ? undefined : key)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 border px-4 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 ${
                active
                  ? "border-ink bg-ink text-surface"
                  : "border-border bg-surface-raised text-ink hover:border-ink"
              }`}
            >
              <span>{t(`review.tags.${key}`)}</span>
              <span
                className={`tabular-nums ${active ? "text-surface/70" : "text-muted-foreground"}`}
              >
                {formatNumber(count, locale)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
