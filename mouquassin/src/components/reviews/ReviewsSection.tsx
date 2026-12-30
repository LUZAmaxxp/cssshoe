"use client";

import { ShieldCheck, Star } from "lucide-react";
import { useLocale } from "@/i18n/context";
import type { ProductReviewsResult } from "@/lib/shop-data";
import type { PublicReview, ReviewStats } from "@/lib/review-utils";
import { REVIEW_FULL_LAYOUT_MIN } from "@/lib/store-config";
import { ReviewFiltersProvider } from "./ReviewFiltersContext";
import { ReviewSummary } from "./ReviewSummary";
import { FitMeter } from "./FitMeter";
import { TagChips } from "./TagChips";
import { ReviewList } from "./ReviewList";
import { ReviewCard } from "./ReviewCard";
import { TopReview } from "./TopReview";
import { Skeleton } from "@/components/ui/Skeleton";

interface ReviewsSectionProps {
  productId: string;
  productName: string;
  stats: ReviewStats;
  firstPage: ProductReviewsResult;
  topReview: PublicReview | null;
}

const SECTION_CLASS =
  "mt-16 border-t border-border pt-14 [content-visibility:auto] [contain-intrinsic-size:auto_900px]";
const SECTION_STYLE = { scrollMarginTop: "96px" };

export function ReviewsSection({
  productId,
  productName,
  stats,
  firstPage,
  topReview,
}: ReviewsSectionProps) {
  const { t } = useLocale();

  if (stats.count === 0) {
    return (
      <section
        id="reviews"
        style={SECTION_STYLE}
        className={`${SECTION_CLASS} mb-16`}
        aria-labelledby="reviews-heading"
      >
        <div className="border border-border bg-surface-raised px-6 py-12 text-center">
          <div className="flex justify-center gap-1 text-brass/50" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="h-5 w-5" strokeWidth={1.5} />
            ))}
          </div>
          <h2 id="reviews-heading" className="mt-4 font-heading text-2xl text-ink">
            {t("product.reviewsEmptyTitle")}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            {t("product.reviewsEmptyBody")}
          </p>
        </div>
      </section>
    );
  }

  if (stats.count < REVIEW_FULL_LAYOUT_MIN) {
    return (
      <section
        id="reviews"
        style={SECTION_STYLE}
        className={`${SECTION_CLASS} mb-16`}
        aria-labelledby="reviews-heading"
      >
        <p className="text-[11px] uppercase tracking-[0.24em] text-brass-ink">
          {t("product.reviewsEarlyEyebrow")}
        </p>
        <h2 id="reviews-heading" className="mt-3 font-heading text-3xl text-ink lg:text-4xl">
          {t("product.reviewsEarlyTitle")}
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {firstPage.reviews.map((review) => (
            <ReviewCard key={review._id} review={review} />
          ))}
        </div>
        <p className="mt-6 max-w-[400px] text-[13px] leading-5 text-muted-foreground">
          {t("product.reviewsEarlyMore")}
        </p>
      </section>
    );
  }

  const title = t("product.reviewsSectionTitle").replace("{product}", productName);

  return (
    <section
      id="reviews"
      style={SECTION_STYLE}
      className={`${SECTION_CLASS} mb-16`}
      aria-labelledby="reviews-heading"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-brass-ink">
            {t("product.customerReviews")}
          </p>
          <h2
            id="reviews-heading"
            className="mt-3 max-w-[640px] font-heading text-4xl leading-tight text-ink lg:text-5xl"
          >
            {title}
          </h2>
        </div>
        <div className="flex max-w-[400px] items-start gap-2 text-[13px] leading-5 text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brass-ink" aria-hidden="true" />
          <p>{t("product.reviewsTrustLine")}</p>
        </div>
      </div>

      <ReviewFiltersProvider>
        <div className="mt-8 grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-16">
          <aside className="min-w-0 border border-border bg-surface-raised p-5 lg:sticky lg:top-28 lg:self-start lg:border-0 lg:bg-transparent lg:p-0">
            <ReviewSummary stats={stats} />
            <FitMeter fit={stats.fit} />
            <TagChips tags={stats.tags} />
          </aside>

          <div className="min-w-0">
            <ReviewList
              productId={productId}
              initialReviews={firstPage.reviews}
              initialTotal={firstPage.total}
              initialPage={firstPage.page}
              initialHasMore={firstPage.hasMore}
              topReview={topReview ? <TopReview review={topReview} /> : undefined}
            />
          </div>
        </div>
      </ReviewFiltersProvider>
    </section>
  );
}

export function ReviewsSectionSkeleton() {
  const { t } = useLocale();
  return (
    <div className={`${SECTION_CLASS} mb-16`} aria-busy="true" aria-live="polite">
      <span className="sr-only">{t("product.reviewsLoading")}</span>
      <Skeleton className="h-3 w-32 bg-border/60" />
      <Skeleton className="mt-4 h-10 w-full max-w-[520px] bg-border/60" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-16">
        <div className="border border-border bg-surface-raised p-5 lg:border-0 lg:bg-transparent lg:p-0">
          <Skeleton className="h-16 w-32 bg-border/60" />
          <Skeleton className="mt-4 h-4 w-40 bg-border/60" />
          <div className="mt-6 space-y-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-4 w-full bg-border/60" />
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <Skeleton className="h-11 w-full bg-border/60 md:w-56" />
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-56 border border-border bg-surface-raised p-6">
                <Skeleton className="h-4 w-28 bg-border/60" />
                <Skeleton className="mt-4 h-4 w-full bg-border/60" />
                <Skeleton className="mt-2 h-4 w-5/6 bg-border/60" />
                <Skeleton className="mt-2 h-4 w-2/3 bg-border/60" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
