import { Quote } from "lucide-react";
import { getServerLocale, getServerT } from "@/i18n/server";
import type { PublicReview } from "@/lib/review-utils";
import { Stars } from "./Stars";
import { VerifiedChip } from "./VerifiedChip";

export async function TopReview({ review }: { review: PublicReview }) {
  const [t] = await Promise.all([getServerT(), getServerLocale()]);
  const meta = [review.city, review.size ? `${t("review.sizeLabel")} ${review.size}` : ""].filter(
    Boolean
  );

  return (
    <article className="relative mt-8 overflow-hidden bg-charcoal p-6 text-cream md:p-8">
      <Quote
        className="pointer-events-none absolute end-6 top-6 h-12 w-12 text-cream/[0.07]"
        aria-hidden="true"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] uppercase tracking-[0.2em] text-brass">
          {t("product.reviewsTopLabel")}
        </p>
        <Stars
          rating={review.rating}
          size={16}
          ariaLabel={t("product.reviewsStarsAria").replace("{rating}", String(review.rating))}
        />
      </div>
      <blockquote className="mt-4 font-heading text-xl leading-8 text-cream md:text-2xl lg:text-3xl lg:leading-[1.4]">
        {review.text}
      </blockquote>
      <footer className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-sm text-cream">{review.customerName}</span>
        {meta.length > 0 && <span className="text-xs text-cream/75">{meta.join(" · ")}</span>}
        {review.verifiedPurchase && (
          <VerifiedChip label={t("product.verifiedPurchase")} variant="dark" />
        )}
      </footer>
    </article>
  );
}
