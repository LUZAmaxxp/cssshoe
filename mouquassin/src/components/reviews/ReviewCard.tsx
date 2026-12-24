"use client";

import { useState } from "react";
import { useLocale } from "@/i18n/context";
import { formatNumber, formatRelativeDate, type PublicReview } from "@/lib/review-utils";
import { Stars } from "./Stars";
import { VerifiedChip } from "./VerifiedChip";

export function ReviewCard({ review }: { review: PublicReview }) {
  const { t, locale } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const canCollapse = review.text.length > 150;
  const starsAria = t("product.reviewsStarsAria").replace(
    "{rating}",
    formatNumber(review.rating, locale)
  );
  const meta = [review.city, review.size ? `${t("review.sizeLabel")} ${review.size}` : ""].filter(
    Boolean
  );

  return (
    <article
      id={`review-${review._id}`}
      tabIndex={-1}
      className="flex min-w-0 flex-col border border-border bg-[#faf7f2] p-6 focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
    >
      <div className="flex items-center justify-between gap-3">
        <Stars rating={review.rating} size={15} ariaLabel={starsAria} />
        <time dateTime={review.createdAt} className="text-xs text-muted-foreground">
          {formatRelativeDate(review.createdAt, locale)}
        </time>
      </div>

      <p
        className={`mt-4 text-[15px] leading-7 text-charcoal ${
          !expanded && canCollapse ? "line-clamp-4 md:line-clamp-none" : ""
        }`}
      >
        {review.text}
      </p>
      {canCollapse && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="-ms-1 mt-1 inline-flex min-h-11 items-center px-1 text-xs text-brass-dark underline decoration-brass/50 underline-offset-4 transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 md:hidden"
        >
          {expanded ? t("product.reviewsShowLess") : t("product.reviewsReadMore")}
        </button>
      )}

      {review.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {review.tags.map((tag) => (
            <span
              key={tag}
              className="border border-border bg-white/60 px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
            >
              {t(`review.tags.${tag}`)}
            </span>
          ))}
        </div>
      )}

      {review.reply?.text && (
        <div className="mt-4 border-s-2 border-brass bg-cream px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.16em] text-brass-dark">
            {t("product.reviewsReplyFrom")}
          </p>
          <p className="mt-1.5 text-sm leading-6 text-charcoal">{review.reply.text}</p>
        </div>
      )}

      <footer className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
        <div className="min-w-0">
          <p className="break-words text-sm text-charcoal">{review.customerName}</p>
          {meta.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">{meta.join(" · ")}</p>
          )}
        </div>
        {review.verifiedPurchase && (
          <VerifiedChip label={t("product.verifiedPurchase")} className="ms-auto" />
        )}
      </footer>
    </article>
  );
}
