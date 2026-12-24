import Link from "next/link";
import { getServerLocale, getServerT } from "@/i18n/server";
import { formatNumber, truncateQuote, type PublicReview } from "@/lib/review-utils";
import { REVIEW_FULL_LAYOUT_MIN } from "@/lib/store-config";
import { Stars } from "./Stars";
import { VerifiedChip } from "./VerifiedChip";

export async function FeaturedQuote({ review, count }: { review: PublicReview; count: number }) {
  if (count < REVIEW_FULL_LAYOUT_MIN) return null;
  const [t, locale] = await Promise.all([getServerT(), getServerLocale()]);
  const quote = truncateQuote(review.text, 120);

  return (
    <div className="mt-6 border-s-2 border-brass bg-[#faf7f2] px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] uppercase tracking-[0.18em] text-brass-dark">
          {t("product.reviewsTopLabel")}
        </p>
        <Stars
          rating={review.rating}
          size={13}
          ariaLabel={t("product.reviewsStarsAria").replace("{rating}", String(review.rating))}
        />
      </div>
      <p className="mt-3 font-heading text-lg leading-7 text-charcoal">{quote}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-xs text-charcoal">{review.customerName}</span>
        {review.city && <span className="text-xs text-muted-foreground">{review.city}</span>}
        {review.verifiedPurchase && <VerifiedChip label={t("product.verifiedPurchase")} />}
      </div>
      <Link
        href="#reviews"
        className="mt-2 inline-flex min-h-11 items-center text-xs text-brass-dark underline decoration-brass/50 underline-offset-4 transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
      >
        {t("product.reviewsReadAll").replace("{count}", formatNumber(count, locale))}
      </Link>
    </div>
  );
}
