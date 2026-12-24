import Link from "next/link";
import { getServerLocale, getServerT } from "@/i18n/server";
import { formatNumber, formatOneDecimal } from "@/lib/review-utils";
import { REVIEW_RATING_LINK_MIN } from "@/lib/store-config";
import { Stars } from "./Stars";

export async function RatingLink({ average, count }: { average: number; count: number }) {
  if (count < REVIEW_RATING_LINK_MIN || count <= 0) return null;
  const [t, locale] = await Promise.all([getServerT(), getServerLocale()]);
  const averageLabel = formatOneDecimal(average, locale);
  const countLabel = formatNumber(count, locale);
  const ariaLabel = t("product.reviewsRatingLinkAria")
    .replace("{rating}", averageLabel)
    .replace("{count}", countLabel);

  return (
    <Link
      href="#reviews"
      aria-label={ariaLabel}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 text-xs text-charcoal underline decoration-brass/50 underline-offset-4 transition-colors hover:text-brass-dark focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
    >
      <Stars rating={average} size={14} />
      <span className="font-medium">{averageLabel}</span>
      <span className="text-muted-foreground">
        ({countLabel} {t("product.reviewsCount")})
      </span>
    </Link>
  );
}
